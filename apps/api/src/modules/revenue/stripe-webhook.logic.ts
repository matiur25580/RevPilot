import {createHmac,timingSafeEqual} from "node:crypto";

export function verifyStripeSignature(rawBody:Buffer,header:string|undefined,secret:string,nowSeconds=Math.floor(Date.now()/1000),toleranceSeconds=300):boolean {
 if(!header||!secret||!Buffer.isBuffer(rawBody))return false;
 const parts=header.split(",").map(v=>v.trim());
 const timestamps=parts.filter(v=>v.startsWith("t=")).map(v=>v.slice(2));
 const signatures=parts.filter(v=>v.startsWith("v1=")).map(v=>v.slice(3));
 if(timestamps.length!==1||signatures.length===0)return false;
 const timestamp=Number(timestamps[0]);
 if(!Number.isSafeInteger(timestamp)||Math.abs(nowSeconds-timestamp)>toleranceSeconds)return false;
 const expected=createHmac("sha256",secret).update(String(timestamp)+"."+rawBody.toString("utf8")).digest();
 return signatures.some(value=>{if(!/^[a-f0-9]{64}$/i.test(value))return false;const actual=Buffer.from(value,"hex");return actual.length===expected.length&&timingSafeEqual(actual,expected);});
}

export type StripeInvoicePaidEvent={id:string;type:"invoice.paid";data:{object:{metadata:Record<string,string|undefined>;amount_paid:number;currency:string}}};
export function parseStripeInvoicePaidEvent(value:unknown):StripeInvoicePaidEvent|null {
 if(!value||typeof value!=="object")throw new Error("Invalid Stripe event envelope");
 const event=value as Record<string,any>;
 if(typeof event.id!=="string"||event.id.length<4||typeof event.type!=="string")throw new Error("Invalid Stripe event envelope");
 if(event.type!=="invoice.paid")return null;
 const object=event.data?.object;
 const metadata=object?.metadata;
 if(!metadata||typeof metadata!=="object"||typeof metadata.revpilotOrganizationId!=="string"||typeof metadata.revpilotInvoiceId!=="string")throw new Error("Stripe invoice metadata must include revpilotOrganizationId and revpilotInvoiceId");
 if(!/^[a-f0-9]{24}$/i.test(metadata.revpilotOrganizationId)||!/^[a-f0-9]{24}$/i.test(metadata.revpilotInvoiceId))throw new Error("Stripe invoice metadata contains invalid RevPilot identifiers");
 if(!Number.isSafeInteger(object.amount_paid)||object.amount_paid<0||typeof object.currency!=="string"||!/^[a-z]{3}$/i.test(object.currency))throw new Error("Stripe invoice paid amount or currency is invalid");
 return {id:event.id,type:"invoice.paid",data:{object:{metadata,amount_paid:object.amount_paid,currency:object.currency}}};
}
