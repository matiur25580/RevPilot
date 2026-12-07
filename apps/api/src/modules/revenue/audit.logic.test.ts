import {describe,it,expect} from "vitest";
import {normalizeAuditPagination,validAuditDateRange} from "./audit.logic.js";
describe("audit query boundaries",()=>{
 it("defaults invalid pagination and caps page size",()=>{expect(normalizeAuditPagination("-2","500")).toEqual({page:1,limit:100,skip:0});expect(normalizeAuditPagination(undefined,undefined)).toEqual({page:1,limit:20,skip:0});});
 it("calculates stable offsets",()=>{expect(normalizeAuditPagination("3","25")).toEqual({page:3,limit:25,skip:50});});
 it("rejects inverted date ranges",()=>{expect(validAuditDateRange(new Date("2026-12-02"),new Date("2026-12-01"))).toBe(false);expect(validAuditDateRange(new Date("2026-12-01"),new Date("2026-12-02"))).toBe(true);});
});
