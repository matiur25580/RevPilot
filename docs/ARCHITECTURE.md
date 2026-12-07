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
No card data is stored and no outbound payment-provider API is called. Stripe invoice-paid webhook ingestion is available at `POST /api/webhooks/stripe`; it verifies the raw-body HMAC signature and timestamp before parsing. Signed metadata maps the event to a tenant and invoice, and the provider amount/currency must match the stored invoice before an open invoice can be marked paid. Event IDs are idempotent per tenant/provider, and mismatched events are retained for reconciliation. Configure `STRIPE_WEBHOOK_SECRET` from a managed secret store. This does not create checkout sessions, prove bank settlement, or replace independent provider-ledger and cash reconciliation.

## Collections and renewal operations — Milestone 3

- `GET /collections/cases?page=1&limit=20&status=open` — tenant-scoped collection queue with computed days overdue and aging bucket.
- `POST /collections/cases` — open a case for an open tenant invoice: `{invoiceId,priority?,nextActionAt?,note?}`. Duplicate cases for the same invoice are rejected.
- `PATCH /collections/cases/:id` — update status/priority/next action or append a contact note. Note additions increment contact attempts. Statuses: open, contacted, promise_to_pay, escalated, resolved, closed.
- `GET /renewals?windowDays=60` — active/trialing/past-due subscriptions with renewal dates inside the bounded 1–180 day window.
- `PATCH /subscriptions/:id/renewal` — update `renewalAt` and renewal status (pending, renewed, non_renewing).
- Writes are restricted to owner/admin/finance/sales and use the authenticated tenant, never a client organization ID. All mutations create audit events.
- Collection notes and renewal records are internal workflow data. The platform does not send reminders, initiate charges, or claim payment settlement.

## Revenue intelligence — Milestone 4

- `GET /revenue/intelligence` — return up to 500 tenant subscriptions (trialing, active, past due) with deterministic risk score, risk level and factor explanations. Model version: `deterministic-retention-v1`.
- `GET /revenue/forecast?months=6&retentionRate=0.95` — project current active subscription MRR for 1–12 months using a 0.50–1.00 constant monthly retention assumption. Yearly plan values are normalized to monthly minor units. Results are separated by currency.
- Risk factors: past-due status, trial status, overdue open invoices, active collection case state, and renewal date within 60 days. The score is capped at 100 and categorized as low/medium/high/critical.
- Forecast assumes no new sales or expansion and applies the selected retention factor each month. It is an operational scenario, not GAAP/IFRS recognized revenue, a guarantee, or financial advice.
- Both endpoints derive tenant scope from authenticated membership; no client organization identifier is accepted.


## Audit trail and financial governance — Milestone 5

- `GET /audit?page=1&limit=20` supports tenant-scoped filters: `action` (exact match), `entityType`, `entityId`, `actorId`, `from` and `to` (ISO date/time).
- Audit access remains restricted to owner, admin and finance roles. Tenant scope is always derived from the authenticated active membership.
- Pagination defaults to 1/20 and caps page size at 100. Invalid or inverted date ranges return `400 INVALID_DATE_RANGE`.
- Results sort by `createdAt DESC, _id DESC` and return `items,total,page,limit`.
- Compound indexes support tenant/time and tenant/entity/time queries. The UI exports only the current page to CSV.
- Existing audit writes remain append-only through the application API; this is not a database-level tamper-proof ledger or legal certification.


## Payment event reconciliation — Milestone 6

- `GET /reconciliation/events?page=1&limit=20&provider=stripe&state=matched` — finance/admin/owner-only, tenant-scoped read-only review of stored payment event references.
- Supported states: `matched`, `invoice_not_found`, and `invoice_not_paid`. Invoice lookups always include the authenticated organization ID.
- Results sort by `createdAt DESC, _id DESC`; page size is bounded at 100. Provider filtering is exact-match.
- Added compound indexes for tenant/time and tenant/invoice/time event review.
- This endpoint compares internal event references with current invoice records only. It does not validate webhook signatures, establish provider settlement, or reconcile against an external provider ledger. The current mark-paid workflow remains an internal operation.


## Signed payment webhooks — Milestone 7

- The Stripe webhook route is mounted before the JSON body parser so signature verification uses the exact raw bytes received by Express. Request bodies are capped at 256 KiB.
- `Stripe-Signature` parsing requires one timestamp and at least one `v1` signature. HMAC-SHA256 comparison is constant-time and signatures outside a five-minute window are rejected.
- Only `invoice.paid` is processed. Other valid signed event types are acknowledged and ignored.
- The signed invoice metadata must contain valid `revpilotOrganizationId` and `revpilotInvoiceId` values. The invoice is queried using both identifiers; no browser/client organization context is trusted.
- Payment events persist provider amount and currency. The invoice is updated only when both match the tenant invoice. Amount/currency mismatches are retained as payment events, audited and exposed as distinct reconciliation states.
- A unique tenant/provider/event index and raw-payload digest make identical retries idempotent; reuse of an event ID with different content is rejected.
- Configure `STRIPE_WEBHOOK_SECRET` through runtime secret injection. An unset secret disables processing with `503 WEBHOOK_NOT_CONFIGURED`.
- This implementation is limited to signed Stripe invoice-paid notifications. It does not create payment sessions, call provider APIs, or establish bank settlement.


## Webhook delivery operations — Milestone 8

- `WebhookDelivery` is a tenant-scoped inbox/operations record keyed by organization, provider and provider event ID. It stores a SHA-256 digest and normalized invoice/payment metadata only; raw provider payloads and customer details are not retained.
- Delivery lifecycle states are `processing`, `processed`, `mismatch`, `not_applied` and `failed`. Attempts and last-attempt/processed timestamps make retry behavior observable.
- A retry is accepted only when event ID, payload digest, invoice ID, amount and currency match the original delivery. Identical retries resume idempotent processing; conflicting reuse returns `409 WEBHOOK_IDEMPOTENCY_CONFLICT`.
- `GET /webhooks/deliveries?page=1&limit=20&status=failed` is restricted to owner/admin/finance and derives organization scope from the authenticated membership. Results are ordered by last attempt and ID, with a 100-row maximum page size.
- The dashboard exposes status, attempts and outcomes. It is not a replay engine; failed deliveries should be retried from Stripe after remediation. No outbound Stripe API calls are made.
