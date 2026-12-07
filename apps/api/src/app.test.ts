import {describe,expect,it} from "vitest";
import request from "supertest";
import {createApp} from "./app.js";

const protectedPaths = [
  ["/api/auth/me", "current-user profile"],
  ["/api/plans", "plans"],
  ["/api/subscriptions", "subscriptions"],
  ["/api/invoices", "invoices"],
  ["/api/revenue/summary", "revenue summary"],
  ["/api/audit", "audit history"],
  ["/api/collections/cases", "collection cases"],
  ["/api/renewals", "renewal queue"],
  ["/api/revenue/intelligence", "retention intelligence"],
  ["/api/revenue/forecast", "revenue forecast"],
  ["/api/webhooks/deliveries", "webhook delivery operations"],
  ["/api/reconciliation/events", "payment reconciliation"],
] as const;

describe("RevPilot API foundation",()=>{
  it("reports liveness without external services",async()=>{
    const r=await request(createApp()).get("/api/health/live");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({status:"ok",service:"revpilot-api"});
  });

  it("reports readiness without exposing internal configuration",async()=>{
    const r=await request(createApp()).get("/api/health/ready");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({status:"ready"});
    expect(r.body).not.toHaveProperty("env");
    expect(r.body).not.toHaveProperty("secrets");
  });

  it.each(protectedPaths)("rejects missing bearer credentials for %s (%s)",async(path)=>{
    const r=await request(createApp()).get(path);
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns a structured 404",async()=>{
    const r=await request(createApp()).get("/api/unknown");
    expect(r.status).toBe(404);
    expect(r.body.error.code).toBe("NOT_FOUND");
  });
});
