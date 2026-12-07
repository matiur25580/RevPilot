import {describe,expect,it} from "vitest";
import {classifyPaymentEvent,normalizeReconciliationPagination} from "./reconciliation.logic.js";
describe("payment reconciliation",()=>{
 it("classifies a paid invoice as matched",()=>expect(classifyPaymentEvent({status:"paid"})).toBe("matched"));
 it("flags an open invoice for review",()=>expect(classifyPaymentEvent({status:"open"})).toBe("invoice_not_paid"));
 it("flags missing invoice references",()=>expect(classifyPaymentEvent(null)).toBe("invoice_not_found"));
 it("bounds page size and normalizes pagination",()=>expect(normalizeReconciliationPagination("2","500")).toEqual({page:2,limit:100,skip:100}));
});
