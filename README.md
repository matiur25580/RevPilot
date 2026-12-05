# RevPilot

Revenue operations platform for subscription businesses, connecting subscription lifecycle, billing operations, renewals, retention signals and revenue intelligence.

## Milestone 1: Enterprise foundation
- React + TypeScript + Vite web application
- Node.js + Express + TypeScript API
- MongoDB/Mongoose connection lifecycle
- Zod environment validation and redacted Pino logging
- Helmet, CORS, bounded JSON requests and centralized errors
- Liveness/readiness endpoint foundation and API tests
- Dockerfiles, Docker Compose and GitHub Actions CI

## Quick start
1. Copy `.env.example` to `.env`.
2. Run `npm install`.
3. Start MongoDB locally or use `docker compose up -d mongo`.
4. Run `npm run dev`.

API liveness: `GET /api/health/live`.

## Validation
Run `npm run typecheck`, `npm test`, and `npm run build`.

## Product integrity
The UI is a foundation preview and does not contain live billing, subscription or financial metrics. Authentication, tenant isolation and revenue domain workflows are reserved for Milestone 2. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
