# Complete Backend Working, Architecture, Data Flow & APIs Guide

**Project:** Old Age Home Management System — Thinkonic Ping (Phase 1)  
**Stack:** Node.js · Express.js (JavaScript) · Supabase JavaScript Client (`@supabase/supabase-js`) · Supabase Auth · Supabase PostgreSQL · GitHub Codespaces

---

## 1. High-Level System Architecture

The system cleanly separates the preserved browser frontend (`index.html`, `js/`, `css/`) from the Express.js REST backend (`backend/`), communicating exclusively over HTTP/JSON via `js/config/api.js` (`window.SCApi`).

```mermaid
flowchart LR
  subgraph Client["Browser Frontend (Existing UI Intact)"]
    UI["Pages & Settings UI\n(index.html, js/pages/*)"]
    APIClient["Centralized API Client\n(js/config/api.js -> window.SCApi)"]
    UI --> APIClient
  end

  subgraph Codespaces["GitHub Codespaces / Express Backend (0.0.0.0:3000)"]
    CORS["CORS & Security Headers\n(src/app.js)"]
    LOG["Request Logger\n(requestLogger.js)"]
    ROUTER["API Router (/api)\n(src/routes/index.js)"]
    AUTH["Auth & RBAC Middleware\n(auth.js, authorize.js, validate.js)"]
    CTRL["Controllers\n(health, auth, user, system)"]
    SVC["Services\n(healthService, authService, dbInspectService)"]
    CFG["Supabase Clients & Env\n(config/env.js, config/supabase.js)"]
    ERR["404 & Error Handler\n(errorHandler.js)"]

    CORS --> LOG --> ROUTER --> AUTH --> CTRL --> SVC --> CFG
    ROUTER -. "Errors" .-> ERR
  end

  subgraph Supabase["Supabase Cloud Project"]
    SBAUTH["Supabase Auth\n(JWT Verification & Users)"]
    REST["PostgREST API\n(/rest/v1/)"]
    PG["PostgreSQL Database\n(Tables, RLS, Indexes, Triggers)"]

    REST --> PG
  end

  APIClient -- "HTTPS / HTTP REST\n(+ Bearer JWT)" --> CORS
  CFG -- "Public / Anon Client\n(JWT verify & RLS queries)" --> SBAUTH
  CFG -- "Public / User-Scoped Client" --> REST
  CFG -- "Server-Only Secret Client\n(Admin & Schema Inspection)" --> REST
  CFG -- "Admin Auth Check" --> SBAUTH
```

---

## 2. How the Backend Works Internally (Lifecycle & Layers)

### 2.1 Server Boot & Configuration Loading (`backend/server.js` & `src/config/env.js`)

1. **Environment Resolution (`src/config/env.js`):**
   - Loads `backend/.env` first, then falls back to workspace root `.env` via `dotenv.config({ path, override: false })`. Existing process environment variables (such as **GitHub Codespaces Secrets**) always take precedence and are never overwritten.
   - Supports both modern and legacy Supabase keys seamlessly:
     - Public/Anon key: `SUPABASE_PUBLISHABLE_KEY || SUPABASE_ANON_KEY`
     - Server-only Secret key: `SUPABASE_SECRET_KEY || SUPABASE_SERVICE_ROLE_KEY`
   - Validates `SUPABASE_URL` (must be a valid HTTP/HTTPS URL, not a placeholder) and `supabaseAnonKey`.
2. **Startup Safety (`server.js`):**
   - Calls `createApp()` to initialize Express middleware and routes.
   - Binds HTTP server to `0.0.0.0:PORT` (default `3000`), required for **GitHub Codespaces** port forwarding.
   - Runs an initial `checkDatabaseConnectivity()` probe and logs a sanitized status line (`connected`, `status`, `tables`, `latency`) without printing any secret keys.
   - Registers `SIGINT` and `SIGTERM` handlers for graceful HTTP server shutdown.

### 2.2 Three Scoped Supabase Clients (`src/config/supabase.js`)

| Client Factory | Credential Used | Purpose & Security Boundary |
| --- | --- | --- |
| `getSupabasePublicClient()` | `SUPABASE_URL` + `supabaseAnonKey` | Verifies incoming user JWTs via `supabase.auth.getUser(token)` and runs non-elevated checks. |
| `createUserScopedClient(token)` | `SUPABASE_URL` + `supabaseAnonKey` + `Authorization: Bearer <token>` | Attached to `req.supabase` per authenticated request so Supabase PostgreSQL **Row Level Security (RLS)** executes strictly under that caller's identity. |
| `getSupabaseAdminClient()` | `SUPABASE_URL` + `supabaseSecretKey` | Server-only elevated client used for reading `app_users`, updating RBAC permissions, Auth admin checks, and schema inspection. **Never exposed to the browser.** |

### 2.3 Request Processing Middleware Chain (`src/app.js`)

Every incoming request passes through middleware in strict order:

1. **Security Headers:** Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.
2. **Environment-Aware CORS + Preflight (`OPTIONS *`):**
   - Allows server-to-server calls (no `Origin` header).
   - Allows `null` origin in non-production (so local `file://` opening of `index.html` works for development testing).
   - Automatically allows `localhost` / `127.0.0.1` and GitHub Codespaces forwarded URLs (`https://*-<port>.app.github.dev`) in non-production, plus any origins listed in `ALLOWED_ORIGINS`.
   - Rejects unauthorized origins with `403 CORS_FORBIDDEN`.
3. **JSON Body Parser:** `express.json({ limit: '1mb' })` (malformed JSON triggers `400 INVALID_JSON` in `errorHandler.js`).
4. **Safe Request Logger (`requestLogger.js`):** Logs `[ISO timestamp] METHOD /path -> STATUS (durationMs) [actor]` on response finish. Never logs `Authorization` headers, tokens, or secrets.
5. **Route Dispatch (`/api/*`):** Routes to `healthRoutes`, `authRoutes`, `userRoutes`, or `systemRoutes`.
6. **Auth & Validation & RBAC (`auth.js`, `validate.js`, `authorize.js`):** Enforces JWT verification, request payload validation, role checks, and module/sensitive permission checks before any controller executes.
7. **404 & Centralized Error Handler (`errorHandler.js`):** Normalizes all uncaught errors and `AppError` instances into the standard JSON error envelope.

---

## 3. Core End-to-End Data Flows

### 3.1 Health Check & Database Connectivity Flow (`GET /api/health`)

Unlike superficial health routes that only instantiate a client object, `healthService.checkDatabaseConnectivity()` performs an actual round-trip verification against Supabase:

```mermaid
sequenceDiagram
  autonumber
  participant Client as Frontend / curl
  participant Ctrl as healthController.getHealth
  participant Svc as healthService.checkDatabaseConnectivity
  participant REST as Supabase PostgREST (/rest/v1/)
  participant PG as Supabase Query + Auth

  Client->>Ctrl: GET /api/health
  Ctrl->>Svc: checkDatabaseConnectivity()
  Svc->>Svc: validateEnvConfig()
  alt Missing or placeholder credentials
    Svc-->>Ctrl: connected=false, status="misconfigured"
    Ctrl-->>Client: HTTP 503 (safe diagnostic, no keys)
  else Credentials structurally valid
    Svc->>REST: GET /rest/v1/ (Accept: openapi+json)
    alt HTTP 401/403
      Svc-->>Ctrl: connected=false, status="invalid_credentials"
      Ctrl-->>Client: HTTP 503
    else HTTP 200 OK
      Svc->>PG: select('*', head=true) on discovered table or app_users
      Note over Svc,PG: PGRST205 / 42P01 ("table missing") = DB connected,<br/>schemaInitialized=false (empty DB safe handling!)
      opt SUPABASE_SECRET_KEY configured
        Svc->>PG: auth.admin.listUsers({ page: 1, perPage: 1 })
      end
      Svc-->>Ctrl: connected=true, latencyMs, tablesDiscovered, schemaInitialized
      Ctrl-->>Client: HTTP 200 OK
    end
  end
```

---

### 3.2 Authentication & Backend RBAC Authorization Flow

Protected routes never trust role headers or frontend visibility. Every call verifies the live Supabase Auth JWT and maps permissions server-side:

```mermaid
sequenceDiagram
  autonumber
  participant Browser as Frontend (SCApi)
  participant AuthMW as requireAuth (auth.js)
  participant AuthSvc as authService.verifyAndLoadUser
  participant SBAuth as Supabase Auth
  participant DB as public.app_users (Postgres)
  participant RBAC as authorize.js (requireRole / requireModulePerm)
  participant Handler as Controller

  Browser->>AuthMW: Request + Authorization: Bearer <jwt>
  alt Missing header
    AuthMW-->>Browser: 401 UNAUTHORIZED
  end
  AuthMW->>AuthSvc: verifyAndLoadUser(token)
  AuthSvc->>SBAuth: supabasePublic.auth.getUser(token)
  alt Invalid / expired token
    SBAuth-->>AuthSvc: error
    AuthSvc-->>Browser: 401 INVALID_TOKEN
  end
  AuthSvc->>DB: SELECT role, status, module_permissions, sensitive_permissions WHERE auth_user_id = uid
  alt Row exists in public.app_users
    DB-->>AuthSvc: App user profile & JSONB permissions
  else Table not migrated yet (PGRST205) or no row
    AuthSvc->>AuthSvc: Match OWNER_EMAIL -> "Owner", else least-privilege "User" (none access)
  end
  AuthSvc-->>AuthMW: userContext
  alt userContext.status !== 'Active'
    AuthMW-->>Browser: 403 ACCOUNT_INACTIVE
  end
  AuthMW->>RBAC: Attach req.user & req.supabase (RLS-scoped client)
  RBAC->>RBAC: Check role / modulePermissions[route] / sensitivePermissions[key]
  alt Permission denied
    RBAC-->>Browser: 403 FORBIDDEN_ROLE / FORBIDDEN_MODULE
  else Authorized
    RBAC->>Handler: Execute controller
    Handler-->>Browser: 200 OK { success: true, message, data }
  end
```

**Permission Mapping Alignment:**  
`backend/src/utils/permissions.js` mirrors `js/data.js` (`PERMISSION_GROUPS` & `SENSITIVE_PERMISSIONS`):
- **Owner:** Unconditional `read` & `write` across all modules and user management.
- **Admin:** Assigned module permissions (`read` / `write`); defaults to `none` on `users` and `settings`, `read` on `deletions`, `whatsapp-templates`, `conversations`.
- **User:** Restricted strictly to modules explicitly granted by Owner (`none` by default).

---

### 3.3 Owner Permission Management Data Flow (`PATCH /api/users/:userId/permissions`)

1. `requireAuth` validates the caller's Bearer JWT via Supabase Auth.
2. `requireRole('Owner')` blocks non-Owners (`403 FORBIDDEN_ROLE`).
3. `validateRequest` verifies `:userId` (`string`, `>= 2` chars) and body types (`role` in `['Owner','Admin','User']`, `modulePermissions` object, `sensitivePermissions` object) or throws `400 VALIDATION_ERROR`.
4. `userController.patchUserPermissions` calls `authService.updateUserPermissions(...)`, which uses server-only `supabaseAdmin` to update `public.app_users` and returns the sanitized updated user record. If `public.app_users` is not migrated yet, returns `503 SCHEMA_NOT_MIGRATED`.

---

### 3.4 Database Inspection Data Flow (`npm run inspect-db` & `GET /api/system/db-inspect`)

1. Runs in read-only mode via `dbInspectService.inspectSupabaseDatabase()`.
2. Queries PostgREST OpenAPI metadata (`/rest/v1/`) to discover existing `public` tables, column names, types, required flags, and exposed RPC functions.
3. Queries `auth.admin.listUsers` (when `SUPABASE_SECRET_KEY` is configured) to inspect Supabase Auth user count.
4. Checks for optional `inspect_public_schema()` RPC (from `docs/sql/000_inspect_schema.sql`) to retrieve `pg_indexes` and `pg_policies` (RLS).
5. Reports `databaseEmpty: true/false`, preventing duplicate table creation before applying `docs/sql/001_initial_schema.sql`.

---

### 3.5 Frontend-to-Backend Integration Data Flow (`js/config/api.js`)

1. `window.SCApi.getBaseUrl()` detects whether the frontend is running inside GitHub Codespaces (`*-<port>.app.github.dev` → automatically targets `*-3000.app.github.dev/api`), local browser (`http://localhost:3000/api`), or a user-saved URL (`localStorage.sc_api_base_url`).
2. `window.SCApi.request(path, options)` injects `Content-Type: application/json` and any stored Bearer token (`localStorage.sc_auth_token`), parses JSON responses, and throws structured errors matching `error.message`.
3. In **Operations → Settings**, clicking **Test `/api/health`** calls `window.SCApi.checkHealth()` and renders live database connectivity, HTTP status, discovered table count, and latency directly in the UI.

---

## 4. Complete Phase 1 API Summary

For full request/response JSON payloads and `curl` examples, see [docs/API_DOCS.md](API_DOCS.md).

| Method | Path | Middleware Chain | Response Statuses | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/` | CORS → Logger | `200` | Server identity banner |
| `GET` | `/api/health` | CORS → Logger | `200`, `503` | Live Supabase PostgreSQL & Auth connectivity check |
| `GET` | `/api/health/detailed` | CORS → Logger → `requireAuth` → `requireRole('Owner')` | `200`, `401`, `403`, `503` | Health report + sanitized env diagnostics |
| `GET` | `/api/auth/me` | CORS → Logger → `requireAuth` | `200`, `401`, `403` | Current verified user profile & role |
| `GET` | `/api/auth/permissions` | CORS → Logger → `requireAuth` | `200`, `401`, `403` | Effective RBAC matrix + full module registry |
| `POST` | `/api/auth/verify-token` | CORS → Logger → `validateRequest` | `200`, `400`, `401`, `503` | Verifies supplied JWT token |
| `GET` | `/api/users` | CORS → Logger → `requireAuth` → `requireModulePerm('users', 'read')` | `200`, `401`, `403`, `503` | Lists `public.app_users` records |
| `PATCH` | `/api/users/:userId/permissions` | CORS → Logger → `requireAuth` → `requireRole('Owner')` → `validateRequest` | `200`, `400`, `401`, `403`, `404`, `503` | Updates user role & module/sensitive permissions |
| `GET` | `/api/system/db-inspect` | CORS → Logger → `requireAuth` → `requireRole('Owner')` | `200`, `401`, `403`, `502`, `503` | Read-only live PostgreSQL & Auth schema report |

---

## 5. Security & Error Behavior Matrix

| Scenario | Backend Behavior |
| --- | --- |
| **Missing or placeholder Supabase keys** | Logs startup warning without printing secrets; `/api/health` returns `503` (`status: "misconfigured"`). |
| **Wrong Supabase URL or invalid API key** | `/api/health` returns `503` (`status: "invalid_credentials"` or `"unreachable"`), never echoing key strings. |
| **Empty Supabase database (0 tables)** | `/api/health` returns `200` (`connected: true`, `schemaInitialized: false`, `tablesDiscovered: 0`). |
| **Missing/expired Bearer JWT** | `requireAuth` immediately returns `401 UNAUTHORIZED` or `401 INVALID_TOKEN`. |
| **User missing module/role permission** | `authorize.js` returns `403 FORBIDDEN_ROLE` or `403 FORBIDDEN_MODULE`. |
| **Invalid request body or malformed JSON** | `validateRequest` / `errorHandler` returns `400 VALIDATION_ERROR` or `400 INVALID_JSON`. |
| **Unknown route** | `notFoundHandler` returns `404 NOT_FOUND`. |
