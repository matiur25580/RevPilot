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
