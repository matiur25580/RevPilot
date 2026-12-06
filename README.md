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
