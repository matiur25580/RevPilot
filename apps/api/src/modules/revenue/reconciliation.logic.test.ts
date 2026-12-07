import {describe,expect,it} from "vitest";
import {classifyPaymentEvent,normalizeReconciliationPagination} from "./reconciliation.logic.js";
describe("payment reconciliation logic",()=>{
 it("matches only invoices recorded as paid",()=>expect(classifyPaymentEvent({status:"paid"})).toBe("matched"));
 it("flags unpaid invoice references for review",()=>expect(classifyPaymentEvent({status:"open"})).toBe("invoice_not_paid"));
 it("flags missing invoice references",()=>expect(classifyPaymentEvent(null)).toBe("invoice_not_found"));
 it("detects amount and currency mismatches before invoice state",()=>{
  expect(classifyPaymentEvent({status:"paid",amountMinor:5000,currency:"USD"},{amountPaidMinor:4900,currency:"USD"})).toBe("amount_mismatch");
  expect(classifyPaymentEvent({status:"paid",amountMinor:4900,currency:"USD"},{amountPaidMinor:4900,currency:"EUR"})).toBe("currency_mismatch");
 });
 it("bounds pagination and normalizes invalid values",()=>{
  expect(normalizeReconciliationPagination("2","500")).toEqual({page:2,limit:100,skip:100});
  expect(normalizeReconciliationPagination("-1","0")).toEqual({page:1,limit:20,skip:0});
 });
});
