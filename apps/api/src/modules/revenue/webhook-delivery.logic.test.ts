import {describe,expect,it} from "vitest";
import {normalizeWebhookDeliveryQuery,sameWebhookDelivery} from "./webhook-delivery.logic.js";
describe("webhook delivery operations",()=>{
 it("bounds pagination and validates delivery status",()=>{expect(normalizeWebhookDeliveryQuery("3","500","failed")).toEqual({page:3,limit:100,skip:200,status:"failed"});expect(normalizeWebhookDeliveryQuery("-1","0","unknown")).toEqual({page:1,limit:20,skip:0,status:undefined});});
 it("treats a retry as identical only when digest, invoice, amount and currency all match",()=>{const base={payloadDigest:"abc",invoiceId:"507f1f77bcf86cd799439012",amountPaidMinor:1200,currency:"USD"};expect(sameWebhookDelivery(base,{...base,currency:"usd"})).toBe(true);expect(sameWebhookDelivery(base,{...base,amountPaidMinor:1201})).toBe(false);expect(sameWebhookDelivery(base,{...base,invoiceId:"507f1f77bcf86cd799439013"})).toBe(false);expect(sameWebhookDelivery(base,{...base,payloadDigest:"different"})).toBe(false);});
});
