export const webhookDeliveryStatuses=["processing","processed","mismatch","not_applied","failed"] as const;
export type WebhookDeliveryStatus=typeof webhookDeliveryStatuses[number];
export function normalizeWebhookDeliveryQuery(pageValue:unknown,limitValue:unknown,statusValue:unknown){
 const page=Math.max(1,Number(pageValue)||1);
 const limit=Math.min(100,Math.max(1,Number(limitValue)||20));
 const status=typeof statusValue==="string"&&webhookDeliveryStatuses.includes(statusValue as WebhookDeliveryStatus)?statusValue as WebhookDeliveryStatus:undefined;
 return {page,limit,skip:(page-1)*limit,status};
}
export function sameWebhookDelivery(existing:{payloadDigest?:string;invoiceId?:unknown;amountPaidMinor?:number;currency?:string},incoming:{payloadDigest:string;invoiceId:string;amountPaidMinor:number;currency:string}){
 return existing.payloadDigest===incoming.payloadDigest&&String(existing.invoiceId)===incoming.invoiceId&&existing.amountPaidMinor===incoming.amountPaidMinor&&existing.currency?.toUpperCase()===incoming.currency.toUpperCase();
}
