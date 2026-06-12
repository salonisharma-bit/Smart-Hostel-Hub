# Smart Hostel Management System

A full-stack web application for hostel administrators to manage students, rooms, fees, attendance, visitors, complaints, and mess services.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/hostel run dev` — run the frontend (proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, Wouter routing, Recharts, React Query
- API: Express 5, pino logging
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle table definitions (students, rooms, fees, attendance, visitors, complaints, mess, activity)
- `artifacts/api-server/src/routes/` — Express route handlers per domain
- `artifacts/hostel/src/` — React frontend

## Architecture decisions

- OpenAPI-first: all API contracts defined in YAML, hooks and Zod schemas generated via Orval
- Activity log table tracks all significant events (student registration, room allocation, fee payments, etc.) for the dashboard activity feed
- Dashboard stats are computed at query time from live data (not cached) — acceptable for typical hostel scale
- Room occupancy is maintained via explicit counter on the rooms table, incremented/decremented on allocation/transfer/de-allocation

## Product

- **Dashboard** — hostel-wide stats (students, rooms, fees, complaints, visitors, attendance) with charts and activity feed
- **Students** — register, search, profile management with room/fee/attendance history
- **Rooms** — room grid, allocation, transfers, vacancy tracking
- **Fees** — fee generation, payment recording, receipt numbers, overdue tracking
- **Attendance** — daily attendance marking, leave request submission and approval
- **Visitors** — visitor registration, check-in/check-out, approval workflow
- **Complaints** — complaint filing by category, status tracking, resolution notes
- **Mess** — monthly mess charges, meal counts, special requests
- **Reports** — aggregated views for occupancy, fees, complaints, attendance

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any OpenAPI spec change, run `pnpm --filter @workspace/api-spec run codegen` before touching route files
- `req.params.id` is `string | string[]` in Express 5 — always parse with the generated Zod schema
- Numeric DB columns (amount, monthlyRent, etc.) come back as strings from pg driver — convert with `Number()` before returning in API responses
- Optional string fields in the OpenAPI spec should be omitted (not sent as `null`) in API requests to pass Zod validation

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
