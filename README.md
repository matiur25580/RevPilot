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
