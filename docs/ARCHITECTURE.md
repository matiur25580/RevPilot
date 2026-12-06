# RevPilot architecture

## Tenant boundary
Authenticated access tokens identify user and organization. Every organization resource query includes the organization ID resolved from the verified token and an active membership lookup. Client-supplied organization IDs are not trusted for resource access.

## Identity and authorization
Passwords are scrypt-hashed with per-password random salts. Access tokens are short-lived HMAC-SHA256 signed tokens. Membership roles gate financial write operations. For production, replace the development JWT fallback with a managed secret and add refresh-token rotation, MFA and account recovery.

## Revenue domain
Plans define amount in integer minor units, ISO currency and monthly/yearly interval. Subscriptions carry lifecycle status and a plan reference. Invoices snapshot amount and currency. Payment event references have a tenant/provider/event unique index. Audit records capture operational changes.

## Financial integrity
Amounts remain integer minor units. Revenue summary groups by currency and does not mix currencies or annualize monthly amounts. It is a recorded-data snapshot, not GAAP/IFRS revenue recognition, a forecast, or externally reconciled cash.

## Integration boundary
No card data is stored and no external payment provider is called. Provider settlement requires verified webhooks, signature validation, idempotency, reconciliation and secret management before production use.

## Collections and renewal operations — Milestone 3

- `GET /collections/cases?page=1&limit=20&status=open` — tenant-scoped collection queue with computed days overdue and aging bucket.
- `POST /collections/cases` — open a case for an open tenant invoice: `{invoiceId,priority?,nextActionAt?,note?}`. Duplicate cases for the same invoice are rejected.
- `PATCH /collections/cases/:id` — update status/priority/next action or append a contact note. Note additions increment contact attempts. Statuses: open, contacted, promise_to_pay, escalated, resolved, closed.
- `GET /renewals?windowDays=60` — active/trialing/past-due subscriptions with renewal dates inside the bounded 1–180 day window.
- `PATCH /subscriptions/:id/renewal` — update `renewalAt` and renewal status (pending, renewed, non_renewing).
- Writes are restricted to owner/admin/finance/sales and use the authenticated tenant, never a client organization ID. All mutations create audit events.
- Collection notes and renewal records are internal workflow data. The platform does not send reminders, initiate charges, or claim payment settlement.
