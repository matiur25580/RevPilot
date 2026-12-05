# RevPilot architecture

## Milestone 1 boundary
This milestone establishes a TypeScript monorepo, Express API, React workspace shell, configuration validation, structured logging, database connection lifecycle, container definitions and CI validation.

## Planned domain boundaries
- Identity and organizations: users, tenant membership, role grants and sessions.
- Subscription operations: products/plans, subscriptions, lifecycle events and renewals.
- Billing operations: invoices, payment status and reconciliation references.
- Revenue intelligence: recurring revenue snapshots, churn signals and forecast assumptions.

## Data integrity principles
- Tenant ownership must be resolved from authenticated membership, never trusted from a client-supplied organization identifier.
- Money values should use integer minor units with an explicit ISO currency code.
- Financial events should be append-only or versioned; derived metrics must retain calculation windows and source provenance.
- Integrations and payment processing require explicit provider boundaries and idempotency controls.

No subscription, invoice, payment, ARR or churn data is fabricated in this foundation.
