import type {NextFunction,Request,Response} from "express";
import {AuditEvent,Invoice,PaymentEvent,WebhookDelivery} from "./models.js";
import {digest} from "./security.js";
import {env} from "../../config/env.js";
import {parseStripeInvoicePaidEvent,verifyStripeSignature} from "./stripe-webhook.logic.js";
import {sameWebhookDelivery} from "./webhook-delivery.logic.js";

export async function stripeWebhookHandler(req:Request,res:Response,next:NextFunction){
 let deliveryId:string|undefined;
 try{
  const rawBody=req.body;
  if(!Buffer.isBuffer(rawBody))return res.status(400).json({error:{code:"RAW_BODY_REQUIRED",message:"Stripe webhook must be sent as application/json"}});
  if(!env.STRIPE_WEBHOOK_SECRET)return res.status(503).json({error:{code:"WEBHOOK_NOT_CONFIGURED",message:"Stripe webhook secret is not configured"}});
  if(!verifyStripeSignature(rawBody,req.header("stripe-signature"),env.STRIPE_WEBHOOK_SECRET))return res.status(400).json({error:{code:"INVALID_WEBHOOK_SIGNATURE",message:"Stripe signature is invalid or outside the allowed timestamp window"}});
  let payload:unknown;
  try{payload=JSON.parse(rawBody.toString("utf8"));}catch{return res.status(400).json({error:{code:"INVALID_WEBHOOK_JSON",message:"Webhook body must contain valid JSON"}});}
  let event;
  try{event=parseStripeInvoicePaidEvent(payload);}catch(error){return res.status(400).json({error:{code:"INVALID_STRIPE_EVENT",message:error instanceof Error?error.message:"Invalid Stripe event"}});}
  if(!event)return res.status(200).json({received:true,ignored:true,reason:"Unsupported event type"});
  const {metadata,amount_paid,currency}=event.data.object;
  const organizationId=metadata.revpilotOrganizationId!;
  const invoiceId=metadata.revpilotInvoiceId!;
  const amountPaidMinor=amount_paid;
  const receivedCurrency=currency.toUpperCase();
  const payloadDigest=digest(rawBody.toString("utf8"));
  const identity={organizationId,provider:"stripe",providerEventId:event.id};
  const incoming={payloadDigest,invoiceId,amountPaidMinor,currency:receivedCurrency};
  let delivery=await WebhookDelivery.findOne(identity);
  if(delivery){
   if(!sameWebhookDelivery(delivery,incoming))return res.status(409).json({error:{code:"WEBHOOK_IDEMPOTENCY_CONFLICT",message:"The event identifier was previously recorded with different contents"}});
   delivery=await WebhookDelivery.findOneAndUpdate(identity,{$set:{status:"processing",lastAttemptAt:new Date(),lastErrorCode:undefined,processedAt:undefined,reconciliationState:undefined},$inc:{attempts:1}},{new:true});
  }else{
   try{delivery=await WebhookDelivery.create({...identity,eventType:event.type,invoiceId,payloadDigest,amountPaidMinor,currency:receivedCurrency,status:"processing",attempts:1,lastAttemptAt:new Date()});}
   catch(error){
    if((error as {code?:number})?.code!==11000)throw error;
    delivery=await WebhookDelivery.findOne(identity);
    if(!delivery||!sameWebhookDelivery(delivery,incoming))return res.status(409).json({error:{code:"WEBHOOK_IDEMPOTENCY_CONFLICT",message:"The event identifier was previously recorded with different contents"}});
    delivery=await WebhookDelivery.findOneAndUpdate(identity,{$set:{status:"processing",lastAttemptAt:new Date(),lastErrorCode:undefined,processedAt:undefined,reconciliationState:undefined},$inc:{attempts:1}},{new:true});
   }
  }
  if(!delivery)throw new Error("Unable to establish webhook delivery record");
  deliveryId=String(delivery._id);
  const invoice=await Invoice.findOne({_id:invoiceId,organizationId});
  if(!invoice){
   await WebhookDelivery.updateOne({_id:delivery._id},{$set:{status:"failed",lastErrorCode:"TENANT_INVOICE_NOT_FOUND",processedAt:new Date()}});
   return res.status(404).json({error:{code:"TENANT_INVOICE_NOT_FOUND",message:"The signed event does not reference an invoice in the declared organization"}});
  }
  let inserted=false;
  try{
   await PaymentEvent.create({organizationId,invoiceId:invoice._id,provider:"stripe",providerEventId:event.id,eventType:event.type,payloadDigest,amountPaidMinor,currency:receivedCurrency});
   inserted=true;
  }catch(error){
   if((error as {code?:number})?.code!==11000)throw error;
   const existing=await PaymentEvent.findOne({organizationId,provider:"stripe",providerEventId:event.id});
   if(!existing||String(existing.invoiceId)!==invoiceId||existing.payloadDigest!==payloadDigest||existing.amountPaidMinor!==amountPaidMinor||existing.currency!==receivedCurrency)return res.status(409).json({error:{code:"WEBHOOK_IDEMPOTENCY_CONFLICT",message:"The payment event identifier was previously recorded with different contents"}});
  }
  const mismatch=amountPaidMinor!==invoice.amountMinor?"amount_mismatch":receivedCurrency!==invoice.currency.toUpperCase()?"currency_mismatch":null;
  if(mismatch){
   if(inserted)await AuditEvent.create({organizationId,action:"payment.webhook_mismatch",entityType:"Invoice",entityId:invoiceId,metadata:{providerEventId:event.id,reconciliationState:mismatch,receivedAmountMinor:amountPaidMinor,receivedCurrency,expectedAmountMinor:invoice.amountMinor,expectedCurrency:invoice.currency}});
   await WebhookDelivery.updateOne({_id:delivery._id},{$set:{status:"mismatch",reconciliationState:mismatch,processedAt:new Date(),lastErrorCode:undefined}});
   return res.status(200).json({received:true,applied:false,reconciliationRequired:true,reconciliationState:mismatch,eventId:event.id});
  }
  let applied=invoice.status==="paid";
  if(invoice.status==="open"){
   const updated=await Invoice.findOneAndUpdate({_id:invoiceId,organizationId,status:"open"},{$set:{status:"paid",paidAt:new Date()}},{new:true});
   if(updated){applied=true;await AuditEvent.create({organizationId,action:"invoice.paid_by_webhook",entityType:"Invoice",entityId:invoiceId,metadata:{provider:"stripe",providerEventId:event.id}});}
   else {const current=await Invoice.findOne({_id:invoiceId,organizationId}).select("status").lean();applied=current?.status==="paid";}
  }
  if(!applied&&inserted)await AuditEvent.create({organizationId,action:"payment.webhook_not_applied",entityType:"Invoice",entityId:invoiceId,metadata:{providerEventId:event.id,invoiceStatus:invoice.status}});
  await WebhookDelivery.updateOne({_id:delivery._id},{$set:{status:applied?"processed":"not_applied",processedAt:new Date(),lastErrorCode:applied?undefined:"INVOICE_STATE_NOT_APPLIED"}});
  return res.status(200).json({received:true,applied,duplicate:!inserted,eventId:event.id,deliveryId});
 }catch(error){
  if(deliveryId)await WebhookDelivery.updateOne({_id:deliveryId},{$set:{status:"failed",lastErrorCode:"PROCESSING_ERROR",processedAt:new Date()}}).catch(()=>undefined);
  next(error);
 }
}
