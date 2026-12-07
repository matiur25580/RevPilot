import {createHmac} from "node:crypto";
import {describe,expect,it} from "vitest";
import {parseStripeInvoicePaidEvent,verifyStripeSignature} from "./stripe-webhook.logic.js";
const secret="whsec_test_secret_for_unit_tests";
const payload=JSON.stringify({id:"evt_12345",type:"invoice.paid",data:{object:{metadata:{revpilotOrganizationId:"507f1f77bcf86cd799439011",revpilotInvoiceId:"507f1f77bcf86cd799439012"},amount_paid:4900,currency:"usd"}}});
function signature(body:string,timestamp:number){const v=createHmac("sha256",secret).update(timestamp+"."+body).digest("hex");return "t="+timestamp+",v1="+v;}
describe("Stripe webhook verification",()=>{
 it("accepts a valid signed raw payload inside the timestamp tolerance",()=>{const now=1_800_000_000;expect(verifyStripeSignature(Buffer.from(payload),signature(payload,now-60),secret,now)).toBe(true);});
 it("rejects modified payloads and stale signatures",()=>{const now=1_800_000_000;expect(verifyStripeSignature(Buffer.from(payload+" "),signature(payload,now),secret,now)).toBe(false);expect(verifyStripeSignature(Buffer.from(payload),signature(payload,now-301),secret,now)).toBe(false);});
 it("accepts multiple v1 signatures when one matches",()=>{const now=1_800_000_000;expect(verifyStripeSignature(Buffer.from(payload),"t="+now+",v1="+"0".repeat(64)+",v1="+signature(payload,now).split("v1=")[1],secret,now)).toBe(true);});
});
describe("Stripe invoice event parsing",()=>{
 it("extracts signed tenant and invoice metadata with integer minor units",()=>{const event=parseStripeInvoicePaidEvent(JSON.parse(payload));expect(event?.data.object).toMatchObject({amount_paid:4900,currency:"usd",metadata:{revpilotInvoiceId:"507f1f77bcf86cd799439012"}});});
 it("ignores unrelated event types",()=>{expect(parseStripeInvoicePaidEvent({id:"evt_1234",type:"customer.updated"})).toBeNull();});
 it("rejects invoice events without tenant mapping metadata",()=>{expect(()=>parseStripeInvoicePaidEvent({id:"evt_1234",type:"invoice.paid",data:{object:{metadata:{},amount_paid:10,currency:"usd"}}})).toThrow();});
});
