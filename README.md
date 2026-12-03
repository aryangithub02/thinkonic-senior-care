# Old Age Home Management System — Thinkonic Ping

Senior Care extension built on the **Thinkonic powered by ping** platform, featuring the complete static web frontend and a **Phase 1 Node.js + Express.js + Supabase PostgreSQL backend foundation**.

## Directory Layout

- `index.html`, `css/`, `js/`, `assets/` — Preserved Senior Care & Ping frontend modules (`js/config/api.js` provides centralized REST API configuration).
- `backend/` — Modular Node.js + Express.js REST backend connected to Supabase PostgreSQL & Auth.
- `docs/` — Phase 1 architecture, database inspection, SQL schema drafts, and Codespaces execution guide.
- `.devcontainer/` — Ready-to-run GitHub Codespaces configuration (Node 20 + Port `3000` auto-forward).

## Quick Start in GitHub Codespaces

Node.js is not required on your local Windows machine. Push to GitHub and open in Codespaces:

```bash
cd backend
npm install
npm run inspect-db
npm run test:smoke
npm run dev
```

See:
- [docs/CODESPACES_SETUP.md](docs/CODESPACES_SETUP.md) — Secrets, port `3000` forwarding, and live frontend-to-backend health testing.
- [docs/PHASE1_ARCHITECTURE.md](docs/PHASE1_ARCHITECTURE.md) — Backend modules, API routes, RBAC, and verification status.
- [docs/DATABASE_INSPECTION.md](docs/DATABASE_INSPECTION.md) & [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) — Schema audit & proposed tables (`docs/sql/001_initial_schema.sql`).
