# RevPilot

Revenue operations workspace for subscription businesses.

## Milestone 1 — foundation
React + TypeScript + Vite, Express + TypeScript, MongoDB/Mongoose, validated configuration, structured logs, security middleware, Docker and CI.

## Milestone 2 — revenue operations
- Organization registration, login and active membership-based tenant authorization.
- Owner, admin, finance, sales and viewer role boundaries.
- Tenant-scoped plans, subscriptions, invoices, payment event references and audit events.
- Subscription lifecycle transition validation and paginated lists.
- Integer minor-unit money values and currency-separated revenue summaries.
- No client-supplied organization identifier is used to select tenant records.

## API and security references
- [API reference](docs/API.md)
- [Security test matrix and prioritized coverage gaps](docs/security-test-matrix.md)

## Local setup
Copy .env.example to .env, configure a strong JWT_ACCESS_SECRET, run npm install, start MongoDB, then npm run dev.

## Validation
npm run typecheck, npm test, npm run build.

## Scope limitations
Provider checkout/session creation, provider API calls, accounting exports, tax calculations, automated dunning, and bank-settlement confirmation are not implemented. Stripe invoice-paid webhooks are accepted only when signed with the configured endpoint secret; they update matching tenant invoices after amount/currency checks. The internal mark-paid endpoint remains an operational action, not proof of settlement by a payment provider.

## Milestone 3 — collections and renewal operations

- Tenant-scoped collection cases linked to open invoices, with priority, next-action dates, contact notes and lifecycle states.
- Invoice aging buckets use UTC calendar days and are derived from due dates; cases retain invoice amount/currency snapshots.
- Collection activity and status changes are audit logged; case uniqueness is enforced per tenant and invoice.
- Schedule subscription renewal dates, review the next 90 days, and record renewed or non-renewing outcomes.
- No email/SMS delivery, automated payment retry, provider settlement or automatic renewal charge is claimed.

## Milestone 4 — revenue intelligence and retention signals

- Generate explainable tenant-scoped retention-risk scores from subscription status, overdue open invoices, collection case state and scheduled renewal proximity.
- Display factor-level score explanations and prioritize high-risk subscriptions.
- Model a six-month recurring-revenue scenario from current active subscription MRR, normalizing annual plans to monthly equivalents and keeping currencies separate.
- Allow a bounded monthly retention assumption (50%–100%) and disclose the model's assumptions and limitations.
- Scores are deterministic heuristics, not trained AI or guaranteed churn predictions. Scenarios are not recognized revenue, financial advice or a forecast guarantee.


## Milestone 5 — audit trail and financial governance

- Provide tenant-scoped, role-protected audit history with pagination and filters for action, entity type, entity ID, actor and UTC date range.
- Order records deterministically by newest timestamp and ID; cap page size at 100 and reject invalid or inverted date ranges.
- Add indexes for tenant/time and tenant/entity/time access patterns.
- Add an audit history workspace with filters, pagination and current-page CSV export.
- CSV export is limited to the visible page; audit history is operational evidence and is not represented as a legally certified or externally anchored immutable ledger.


## Milestone 6 — payment event reconciliation

- Add a finance/admin/owner-only, tenant-scoped review queue for recorded provider payment-event references.
- Paginate event history deterministically and filter by provider or reconciliation state.
- Match event invoice references only against invoices in the authenticated organization; classify missing invoices and invoices not marked paid for investigation.
- Add tenant/time and tenant/invoice/time indexes and a focused reconciliation workspace.
- This is an internal consistency review of stored references. It does not verify provider webhook signatures, prove settlement, fetch provider ledgers, or replace independent cash reconciliation.


---

## Milestone 7 — signed Stripe payment webhooks and idempotent reconciliation

- Accept Stripe `invoice.paid` events on `POST /api/webhooks/stripe` using the unmodified raw request body and the `stripe-signature` header.
- Verify HMAC-SHA256 signatures with the configured `STRIPE_WEBHOOK_SECRET`, constant-time comparison, and a five-minute timestamp tolerance. Invalid signatures are rejected before parsing or processing.
- Resolve tenant and invoice context from signed event metadata (`revpilotOrganizationId`, `revpilotInvoiceId`), then require the invoice to belong to that organization.
- Enforce event idempotency using the tenant/provider/event unique key and a payload digest. Replayed identical events do not create duplicate payment records; conflicting replays return a conflict.
- Record provider-reported amount and currency. Only mark an open invoice paid when both exactly match its stored amount and currency; mismatches remain visible in reconciliation for investigation.
- Ignore unrelated signed event types with a successful acknowledgement. Missing tenant invoice references are not recorded as successful payments.
- Audit successful webhook payment updates and amount/currency mismatches.
- Configure `STRIPE_WEBHOOK_SECRET` from Stripe's endpoint signing secret in the runtime secret manager. Leave it unset to disable webhook processing (the endpoint returns a configuration error).
- This integration does not create Stripe checkout sessions, call Stripe APIs, verify bank settlement, or replace independent cash reconciliation.

## Milestone 8 — webhook delivery operations and retry observability

- Persist a tenant-scoped delivery record for every verified Stripe `invoice.paid` event before invoice processing. Store only normalized event metadata, amount/currency, payload digest, status, attempt count and timestamps; raw webhook payloads are never retained.
- Track `processing`, `processed`, `mismatch`, `not_applied` and `failed` outcomes, including a bounded machine-readable error code and reconciliation state.
- Identical Stripe retries increment the attempt counter and resume safe idempotent processing. Reuse of an event ID with a different payload digest, invoice, amount or currency is rejected as a conflict.
- Expose `GET /webhooks/deliveries?page=1&limit=20&status=failed` to owner/admin/finance roles with tenant scope derived from active membership, deterministic ordering and a 100-record page cap.
- Add a delivery operations dashboard with status filtering, attempts, payment amount, last-attempt time and processing outcome.
- The dashboard is observability-only. It does not replay stored payloads or call Stripe APIs; operators retry failed deliveries through Stripe after resolving the underlying issue.

## Enterprise project guide

### Product positioning
Subscription businesses coordinate account and subscription operations, invoicing references, collections, renewals, explainable retention signals and revenue scenarios.

### Capability map
- Revenue operations overview
- Customer and account portfolio
- Subscription lifecycle workspace
- Invoice and receivables register
- Collections case queue
- Renewal pipeline planner
- Retention risk explanation
- Revenue scenario modeling
- Expansion opportunity tracker
- Customer health review
- Forecast assumptions workspace
- Revenue audit and reporting

### Architecture and engineering approach
Build on the repository's existing React, TypeScript, Express and MongoDB/Mongoose foundation. Keep domain rules and authorization in the API, validate untrusted input at boundaries, and preserve tenant scope and auditable workflow decisions where implemented.

### Security and operational guidance
- Keep production secrets outside source control; use managed secret injection and HTTPS.
- Apply least privilege, bounded pagination, validated lifecycle transitions and server-side authorization.
- Treat the frontend as a user-experience layer, not a security boundary.
- The feature and integration boundaries documented in the milestone notes remain authoritative.

### Quality gates
Run the repository's documented typecheck, test, lint/format and build commands before release. Verify CI against the exact commit being reviewed.

### Industry-aligned roadmap candidates
Potential future investments include SSO/MFA, lifecycle-based provisioning, event-driven integrations with retry/idempotency contracts, richer observability and service objectives, accessibility verification, retention controls, recovery exercises and threat-model review. These are candidates, not claims of delivered functionality.

## Illustrative dashboard gallery
The 12 dashboard concepts below are arranged in a **single vertical column**. All records, counts and chart values are fictional sample data. These are illustrative mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![RevPilot — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Revenue operations overview** — A concept view showing the workflow context, operational signals and review priorities for revenue operations overview.
2. **Customer and account portfolio** — A concept view showing the workflow context, operational signals and review priorities for customer and account portfolio.
3. **Subscription lifecycle workspace** — A concept view showing the workflow context, operational signals and review priorities for subscription lifecycle workspace.
4. **Invoice and receivables register** — A concept view showing the workflow context, operational signals and review priorities for invoice and receivables register.
5. **Collections case queue** — A concept view showing the workflow context, operational signals and review priorities for collections case queue.
6. **Renewal pipeline planner** — A concept view showing the workflow context, operational signals and review priorities for renewal pipeline planner.
7. **Retention risk explanation** — A concept view showing the workflow context, operational signals and review priorities for retention risk explanation.
8. **Revenue scenario modeling** — A concept view showing the workflow context, operational signals and review priorities for revenue scenario modeling.
9. **Expansion opportunity tracker** — A concept view showing the workflow context, operational signals and review priorities for expansion opportunity tracker.
10. **Customer health review** — A concept view showing the workflow context, operational signals and review priorities for customer health review.
11. **Forecast assumptions workspace** — A concept view showing the workflow context, operational signals and review priorities for forecast assumptions workspace.
12. **Revenue audit and reporting** — A concept view showing the workflow context, operational signals and review priorities for revenue audit and reporting.
