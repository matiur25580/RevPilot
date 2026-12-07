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

## Local setup
Copy .env.example to .env, configure a strong JWT_ACCESS_SECRET, run npm install, start MongoDB, then npm run dev.

## Validation
npm run typecheck, npm test, npm run build.

## Scope limitations
Payment capture, provider webhooks/signature verification, accounting exports, tax calculations, dunning automation, refresh-token rotation and forecast models are not implemented. The mark-paid endpoint is an internal operational action, not proof of settlement by a payment provider.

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
