# Supabase Database Inspection Report — Phase 1

## 1. Local Environment Finding (Pre-Codespaces)

During Phase 1 setup on the local machine:

- **Node.js and npm are not installed locally** (and shell execution is unavailable here).
- Therefore, **no automated queries or schema modifications have been run against the live Supabase PostgreSQL instance yet**, and no tables have been assumed to exist.
- All Phase 1 database inspection tooling is prepared so you can run a safe, read-only inspection inside **GitHub Codespaces** (or **Supabase SQL Editor**) before executing any SQL migration.

---

## 2. How to Inspect Your Live Supabase Database in Codespaces

### Option A — Automated CLI Inspection (Recommended)

Inside GitHub Codespaces:

```bash
cd backend
npm install
npm run inspect-db
```

This executes `backend/src/scripts/inspectDb.js`, which connects safely using `SUPABASE_URL` + `SUPABASE_SECRET_KEY` (or `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_ANON_KEY`) and inspects:

1. Exposed `public` tables and views via PostgREST OpenAPI metadata.
2. Column names, PostgreSQL/OpenAPI types, and `required` flags.
3. Exposed RPC functions.
4. Supabase Auth availability and user count (`auth.admin.listUsers`).
5. Optional full catalog metadata (`indexes`, `rlsPolicies`, `tables`) if you enable the read-only `inspect_public_schema()` helper in `docs/sql/000_inspect_schema.sql`.

### Option B — Supabase SQL Editor (Full `pg_catalog` & `information_schema` Audit)

Open Supabase Dashboard → **SQL Editor**, paste queries 1–7 from `docs/sql/000_inspect_schema.sql`, and record the findings in the checklist below:

| Check | Status / Finding |
| --- | --- |
| Existing `public` tables | *Pending run in Codespaces / Supabase SQL Editor* |
| Existing columns & types | *Pending* |
| Primary keys & foreign keys | *Pending* |
| Indexes | *Pending* |
| Row Level Security (RLS) policies | *Pending* |
| Functions & triggers | *Pending* |
| `auth.users` configuration | *Pending* |

### Option C — Owner-Only Live Inspection Endpoint

Once logged in as an `Owner` via Supabase Auth:

```bash
GET /api/system/db-inspect
Authorization: Bearer <owner_supabase_jwt>
```

Returns the same read-only schema inspection JSON without exposing any environment keys.

---

## 3. Guardrails Followed

- **No tables assumed:** `healthService.js` detects whether `public.app_users` exists (`PGRST205` / `42P01`) and explicitly distinguishes `"Connected, schema not yet migrated"` from connection/credential failures.
- **No duplicate tables created:** Review your existing parent Thinkonic tables (`contacts`, `users`, `consultations`, `expenses`, `leaves`, `deletions`) first before applying any portion of `docs/sql/001_initial_schema.sql`.
- **Non-destructive only:** `000_inspect_schema.sql` contains strictly read-only `SELECT` diagnostics.
