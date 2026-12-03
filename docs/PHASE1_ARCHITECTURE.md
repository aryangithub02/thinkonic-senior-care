# Phase 1 — Backend Foundation & Supabase Integration Architecture

## 1. Folder Structure Overview

```text
Old Age home/
├── .devcontainer/
│   └── devcontainer.json          # GitHub Codespaces Node 20 + Port 3000 config
├── .gitignore                     # Excludes .env, backend/.env, node_modules
├── README.md
├── index.html                     # Existing frontend intact (loads js/config/api.js)
├── css/
├── assets/
├── js/
│   ├── config/
│   │   └── api.js                 # Centralized environment-aware REST API client
│   └── ...                        # Existing frontend modules preserved intact
├── docs/
│   ├── CODESPACES_SETUP.md
│   ├── DATABASE_INSPECTION.md
│   ├── DATABASE_SCHEMA.md
│   ├── PHASE1_ARCHITECTURE.md
│   └── sql/
│       ├── 000_inspect_schema.sql # Read-only inspection SQL
│       └── 001_initial_schema.sql # Documented schema proposal (review first)
└── backend/
    ├── .env.example
    ├── .gitignore
    ├── package.json
    ├── server.js                  # Entry point listening on 0.0.0.0:PORT
    └── src/
        ├── app.js                 # Express app, CORS, JSON parser, logger, routes, error handler
        ├── config/
        │   ├── env.js             # Env loading + startup validation (no secret leaks)
        │   └── supabase.js        # Public, Admin, and User-scoped Supabase JS clients
        ├── controllers/
        │   ├── authController.js
        │   ├── healthController.js
        │   ├── systemController.js
        │   └── userController.js
        ├── middleware/
        │   ├── auth.js            # Bearer JWT verification via Supabase Auth
        │   ├── authorize.js       # requireRole, requireModulePerm, requireSensitivePerm
        │   ├── errorHandler.js    # AppError, 404 handler, centralized JSON error formatter
        │   ├── requestLogger.js   # Safe method/route/status/timing logger
        │   └── validate.js        # Declarative request schema validation
        ├── routes/
        │   ├── index.js
        │   ├── authRoutes.js
        │   ├── healthRoutes.js
        │   ├── systemRoutes.js
        │   └── userRoutes.js
        ├── services/
        │   ├── authService.js
        │   ├── dbInspectService.js
        │   └── healthService.js
        ├── scripts/
        │   ├── inspectDb.js       # `npm run inspect-db`
        │   └── smokeTest.js       # `npm run test:smoke`
        └── utils/
            ├── permissions.js     # Unified module & sensitive permissions matching frontend
            └── response.js        # Standardized JSON response helpers
```

---

## 2. Standard JSON Response Format

**Success:**
```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "...",
    "details": []
  }
}
```

---

## 3. Implemented Phase 1 Endpoints

| Method | Endpoint | Auth / Permission | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns server uptime & live Supabase connectivity check (`200` if connected, `503` if misconfigured/unreachable). Never exposes credentials. |
| `GET` | `/api/health/detailed` | `Bearer JWT` + `Owner` | Detailed sanitized environment flags + DB/Auth check. |
| `GET` | `/api/auth/me` | `Bearer JWT` | Verifies Supabase Auth token and returns mapped role & permissions. |
| `GET` | `/api/auth/permissions` | `Bearer JWT` | Returns effective module (`none`/`read`/`write`) & sensitive permissions matrix. |
| `POST` | `/api/auth/verify-token` | Public (validated JSON body) | Verifies a Supabase JWT and returns user context. |
| `GET` | `/api/users` | `Bearer JWT` + `users:read` | Lists application users (`public.app_users` when migrated). |
| `PATCH` | `/api/users/:userId/permissions` | `Bearer JWT` + `Owner` | Updates user role (`Owner`/`Admin`/`User`), `modulePermissions`, and `sensitivePermissions`. |
| `GET` | `/api/system/db-inspect` | `Bearer JWT` + `Owner` | Performs safe read-only schema & Auth inspection against Supabase. |

---

## 4. Authentication & RBAC Flow

1. Frontend signs user in via Supabase Auth (receiving a short-lived JWT access token).
2. Frontend attaches `Authorization: Bearer <access_token>` (`js/config/api.js`) to backend REST requests.
3. Backend middleware `requireAuth` (`src/middleware/auth.js`) verifies the token directly with Supabase (`supabase.auth.getUser(token)`).
4. `authService.js` maps the authenticated user to `public.app_users` (falling back safely to least-privilege `User` with `'none'` module access until `app_users` is migrated, unless `OWNER_EMAIL` matches).
5. Route middleware (`requireRole`, `requireModulePerm`, `requireSensitivePerm`) enforces permissions strictly on the server.

---

## 5. Testing Checklist & Honest Status

| Check | Status |
| --- | --- |
| Express server startup (`server.js`) | Code implemented; **pending live run in Codespaces** |
| `GET /api/health` & live Supabase connection check | Code implemented (`healthService.js` + `smokeTest.js`); **pending live run in Codespaces** |
| Invalid Supabase credentials handled safely (`503` + zero secret leaks) | Covered in `smokeTest.js`; **pending live run in Codespaces** |
| Auth token verification & unauthenticated rejection (`401`) | Covered in `auth.js` + `smokeTest.js`; **pending live run in Codespaces** |
| RBAC role/module rejection (`403`) | Implemented in `authorize.js`; **requires authenticated Admin/User JWT test in Codespaces** |
| Request validation (`400 VALIDATION_ERROR`) | Covered in `validate.js` + `smokeTest.js`; **pending live run in Codespaces** |
| CORS (`localhost`, `file://` dev, `*.app.github.dev`) | Implemented in `app.js` + `smokeTest.js`; **pending live run in Codespaces** |
| Live DB schema inspection (`npm run inspect-db`) | Implemented in `inspectDb.js`; **pending execution in Codespaces** |
| SQL migration (`001_initial_schema.sql`) | Documented for review; **not executed on live DB** |

---

## 6. Pending / Unresolved Dependencies Before Phase 2

1. Execute `npm run inspect-db` (or `docs/sql/000_inspect_schema.sql`) in GitHub Codespaces to verify existing Supabase tables vs empty DB.
2. Review and approve `docs/sql/001_initial_schema.sql` before running migrations in Supabase SQL Editor.
3. Configure at least one Owner account in Supabase Auth (matching `OWNER_EMAIL` or seeded in `public.app_users`) to test authenticated RBAC endpoints end-to-end.
4. Confirm Codespaces port `3000` forwarding URL in `Operations → Settings` to verify cross-origin frontend → backend `/api/health` communication.
