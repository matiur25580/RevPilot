# RevPilot API reference

Base path: `/api`. JSON endpoints use JSON request/response bodies. Protected endpoints require `Authorization: Bearer <accessToken>`. The access token is short-lived (15 minutes); refresh tokens are opaque, stored as digests, and expire after 30 days.

## Health

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/health/live` | Public | Process liveness |
| GET | `/health/ready` | Public | Readiness response; reports that database connection lifecycle is managed by the service |

## Identity and sessions

| Method | Path | Access | Contract |
|---|---|---|---|
| POST | `/auth/register` | Public | `{name,email,password,organizationName}`; creates user, organization, owner membership and session; password length 12–128 |
| POST | `/auth/login` | Public | `{email,password,organizationId?}`; selects an active membership, returns access and refresh tokens |
| POST | `/auth/refresh` | Public, refresh token required | `{refreshToken}`; revokes/rotates the presented session and issues a new pair |
| POST | `/auth/logout` | Public, refresh token required | `{refreshToken}`; revokes the matching active session; returns 204 |
| GET | `/auth/me` | Bearer token | Current user, resolved organization and current membership role |

Passwords are scrypt-hashed with per-password random salts. Access tokens are HMAC-SHA256 signed and expire after 15 minutes. Refresh tokens are random opaque values stored as SHA-256 digests, with a 30-day expiry. Refresh replay/expired tokens return 401.

## Revenue operations

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/plans` | Authenticated member | List tenant plans |
| POST | `/plans` | owner, admin, finance | Create plan with amount in integer minor units, ISO currency and month/year interval |
| GET | `/subscriptions` | Authenticated member | Paginated list; optional status filter |
| POST | `/subscriptions` | owner, admin, finance, sales | Create subscription from an active tenant plan |
| PATCH | `/subscriptions/:id/status` | owner, admin, finance | Apply validated lifecycle transition |
| GET | `/invoices` | Authenticated member | Paginated list; optional status filter |
| POST | `/invoices` | owner, admin, finance | Issue invoice from a non-canceled tenant subscription |
| POST | `/invoices/:id/mark-paid` | owner, admin, finance | Internal operational mark-paid action; records a payment-event reference, not provider settlement proof |
| GET | `/revenue/summary` | Authenticated member | Recorded active subscription and paid-invoice totals grouped by currency; not annualized or externally reconciled |

List pagination defaults to page 1 / limit 20 and caps limit at 100. Monetary values are integer minor units; currency totals are never combined. Subscription status transitions are validated by the API.

## Collections and renewals

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/collections/cases` | Authenticated member | Paginated tenant case queue; optional status; derives UTC days-overdue and aging bucket |
| POST | `/collections/cases` | owner, admin, finance, sales | Open a case for an open tenant invoice; optional priority, next action date and note; duplicate invoice cases rejected |
| PATCH | `/collections/cases/:id` | owner, admin, finance, sales | Update status/priority/next action or append contact note |
| GET | `/renewals?windowDays=60` | Authenticated member | Active/trialing/past-due subscriptions renewing within 1–180 days (default 60) |
| PATCH | `/subscriptions/:id/renewal` | owner, admin, finance, sales | Update renewal date and pending/renewed/non_renewing status |

Collections and renewal workflows are internal operations. They do not send email/SMS, initiate payment retries or automatically charge renewals.

## Revenue intelligence

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/revenue/intelligence` | Authenticated member | Up to 500 tenant subscriptions with deterministic risk score, level and factor explanations |
| GET | `/revenue/forecast?months=6&retentionRate=0.95` | Authenticated member | 1–12 month MRR scenario using 0.50–1.00 constant monthly retention assumption; output separated by currency |

Risk model version: `deterministic-retention-v1`. Factors include past-due/trial status, overdue invoices, open collection cases and renewal proximity. The scenario assumes no new sales or expansion. These are explainable heuristics and operating scenarios, not trained AI, recognized revenue, financial advice or guaranteed forecasts.

## Audit, reconciliation and webhook operations

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/audit?page=1&limit=20` | owner, admin, finance | Tenant audit history; optional action, entityType, entityId, actorId, from and to filters |
| GET | `/reconciliation/events?page=1&limit=20&provider=stripe&state=matched` | owner, admin, finance | Tenant-scoped review of stored payment event references and invoice consistency |
| GET | `/webhooks/deliveries?page=1&limit=20&status=failed` | owner, admin, finance | Tenant delivery inbox with status, attempts and normalized payment metadata |
| POST | `/webhooks/stripe` | Public provider endpoint; valid Stripe signature required | Verify raw-body signature and timestamp, then process supported signed invoice.paid events |

Audit pagination defaults to 1/20 and caps page size at 100; records sort by createdAt descending then ID descending. Invalid or inverted date ranges return 400. Audit history is application-level operational evidence, not a database-level tamper-proof or legally certified ledger.

Stripe webhook verification uses the raw request bytes, HMAC-SHA256, constant-time comparison and a five-minute timestamp tolerance. The endpoint accepts a signed event only when `STRIPE_WEBHOOK_SECRET` is configured. Only `invoice.paid` is applied; unrelated valid event types are acknowledged and ignored. Signed tenant/invoice metadata must resolve to the same tenant invoice, and provider amount/currency must match before an open invoice is marked paid. Event idempotency is tenant/provider/event scoped. Delivery records retain normalized metadata and payload digests, not raw payloads. Failed deliveries are observable but not replayed by this application.

## Tenant boundary, roles and errors

The bearer token identifies user and organization. Each protected request rechecks active membership and resolves role server-side. Resource queries include the token-derived organization ID; clients cannot select a tenant by sending a request-body organization ID. Roles: owner, admin, finance, sales and viewer. Writes are role-gated per route as listed above.

Common responses: 401 `UNAUTHORIZED` for missing/invalid access token; 403 `MEMBERSHIP_REQUIRED` for no active membership and 403 `FORBIDDEN` for insufficient role; 400 for Zod validation errors or invalid audit filters; 404 for missing routes/resources; 409 for duplicate/conflicting workflow state; 500 `INTERNAL_ERROR` for unexpected failures. Stripe webhook errors include configuration/signature/processing-specific responses.

## Integration boundaries

No outbound Stripe API, checkout/session creation, payment retry, bank-settlement verification, accounting export, tax calculation, automated dunning, or automatic renewal charge is implemented. The internal invoice mark-paid endpoint is not proof of payment-provider settlement. Production deployments must use HTTPS and managed high-entropy JWT/webhook secrets; the development JWT fallback must not be used in production.
