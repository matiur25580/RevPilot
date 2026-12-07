# RevPilot security test matrix

This matrix reports repository evidence conservatively. Unit tests for business logic are not equivalent to HTTP authorization or tenant-isolation integration tests.

## Current automated evidence

| Area | Existing automated evidence | Remaining gap |
|---|---|---|
| HTTP authentication | `app.test.ts` covers public liveness and structured 404; this PR adds missing-token smoke tests across protected route groups | Invalid/expired/tampered token and active-membership HTTP tests |
| Tenant isolation | Route middleware resolves active membership and derives organization from the signed access token; query handlers include organization scope | Two-tenant integration tests proving no cross-tenant reads/writes for every resource |
| Role authorization | Route-level role middleware gates financial writes and audit/reconciliation/delivery access | Authenticated role-by-route matrix, including viewer denials |
| Password/session primitives | Security implementation uses scrypt, signed short-lived access tokens, digest-stored refresh tokens and session rotation | HTTP tests for refresh replay, expiry, logout revocation and token tampering |
| Stripe signature | Unit tests cover valid signature, modified payload, stale timestamp and multiple v1 signatures | HTTP raw-body middleware, missing secret, oversized body and malformed header cases |
| Stripe event parsing | Unit tests cover invoice event parsing, unrelated event types and missing tenant metadata | Full route tests for tenant mapping, amount/currency mismatch, replay and idempotent invoice mutation |
| Webhook delivery | Unit tests cover bounded pagination/status normalization and identical/conflicting retry comparison | Database-backed concurrent retry and unique-index race tests |
| Revenue logic | Dedicated unit suites exist for audit, collections, intelligence, reconciliation, webhook and revenue logic | Route-level validation, authorization and error contract tests |
| Operational middleware | Helmet, configured CORS, JSON body limit and request logging are configured | Explicit header/CORS/body-limit/rate-limit integration tests |

## Protected route groups covered by unauthenticated smoke tests

- `GET /api/auth/me`
- Plans, subscriptions and invoices
- Revenue summary, intelligence and forecast
- Audit history
- Collection cases and renewals
- Webhook delivery operations and payment-event reconciliation

These tests prove only that a request without a bearer access token is rejected before the protected handler. They do not prove cross-tenant isolation, valid-token membership checks or role authorization.

## Prioritized security work

### P0 — tenant and authorization boundaries
1. Seed two organizations with separate users and memberships; test list/detail/update paths across plans, subscriptions, invoices, collections, audit, reconciliation and webhook delivery.
2. Exercise owner/admin/finance/sales/viewer against every write and restricted-read route.
3. Verify revoked or inactive membership blocks an otherwise correctly signed token.

### P1 — session and payment integrity
1. Test access-token tampering/expiry and refresh rotation, replay, expiry and logout revocation over HTTP.
2. Test Stripe webhook raw-byte verification through Express, amount/currency mismatch, missing invoice mapping and concurrent identical/conflicting retries.
3. Verify payment-event unique-index behavior and audit attribution under concurrent delivery.

### P2 — platform hardening
1. Add CORS allow/deny, security-header, JSON size-limit and rate-limit HTTP tests.
2. Add validation/error response contracts for invalid IDs, pagination boundaries, date filters and lifecycle conflicts.
3. Verify audit records exclude secrets, raw webhook payloads and unnecessary customer/payment details.

## CI quality gates

```sh
npm run typecheck
npm test
npm audit --omit=dev --audit-level=high
npm run build
```

Coverage claims should be updated only when the corresponding automated tests are committed and passing in CI.
