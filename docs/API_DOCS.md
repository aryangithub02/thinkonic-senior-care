# API Documentation — Thinkonic Ping Senior Care

Complete REST API specification for the **Old Age Home Management System** Express.js + Supabase backend (`backend/`).

---

## 1. Base URLs & Environments

| Environment | Base URL |
| --- | --- |
| **Local / Codespaces Terminal** | `http://localhost:3000/api` |
| **GitHub Codespaces Forwarded Port** | `https://<codespace-name>-3000.app.github.dev/api` |

The frontend REST client (`js/config/api.js` → `window.SCApi`) resolves the base URL automatically in this order:
1. `window.__SC_CONFIG__.API_BASE_URL`
2. `localStorage.getItem('sc_api_base_url')` (configurable in **Operations → Settings**)
3. Automatic GitHub Codespaces port mapping (`*-<port>.app.github.dev` → `*-3000.app.github.dev/api`)
4. Fallback: `http://localhost:3000/api`

---

## 2. Authentication & Authorization

Protected endpoints require a valid **Supabase Auth JWT** passed in the `Authorization` header:

```http
Authorization: Bearer <supabase_access_token>
```

### Roles & Permissions
- **`Owner`**: Full administrative and operational access across all routes (`read` and `write`).
- **`Admin`**: Module access controlled by `module_permissions`; defaults to read-only on `deletions`, `whatsapp-templates`, and `conversations`, and no access on `users` and `settings`.
- **`User`**: Access strictly governed by assigned `modulePermissions` (`none`, `read`, `write`) and `sensitivePermissions` (`contacts_sensitive`, `health_sensitive`, `medical_docs_sensitive`, `family_sensitive`, `incidents_sensitive`, `financial_sensitive`).

All authorization checks run **server-side** in `requireAuth`, `requireRole`, `requireModulePerm`, and `requireSensitivePerm`.

---

## 3. Standard Response Envelope

### Success Response
```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {}
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Clear error description",
    "details": []
  }
}
```

### Common Error Codes

| HTTP Status | `error.code` | Cause |
| --- | --- | --- |
| `400` | `INVALID_JSON` | Request body is malformed JSON |
| `400` | `VALIDATION_ERROR` | Missing or invalid path/query/body fields |
| `401` | `UNAUTHORIZED` | Missing `Authorization: Bearer <token>` header |
| `401` | `INVALID_TOKEN` | Expired or invalid Supabase Auth JWT |
| `403` | `ACCOUNT_INACTIVE` | Authenticated user status is not `Active` |
| `403` | `FORBIDDEN_ROLE` | User role cannot access endpoint (e.g., `Owner` required) |
| `403` | `FORBIDDEN_MODULE` | Missing `read` or `write` permission for requested module |
| `403` | `FORBIDDEN_SENSITIVE_DATA` | Missing permission for sensitive PII/PHI category |
| `403` | `CORS_FORBIDDEN` | Origin blocked by CORS policy |
| `404` | `NOT_FOUND` | Endpoint route does not exist |
| `404` | `USER_NOT_FOUND` | Requested `userId` does not exist in `app_users` |
| `503` | `SUPABASE_NOT_CONFIGURED` | Missing or placeholder Supabase env variables |
| `503` | `SCHEMA_NOT_MIGRATED` | Required database table (e.g., `app_users`) not yet created |

---

## 4. Phase 1 Implemented Endpoints

### 4.1 Root API Banner

**`GET /`**  
Public informational endpoint confirming the Express server is running.

- **Auth:** None
- **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Thinkonic Ping Senior Care Backend API — Phase 1",
  "healthEndpoint": "/api/health"
}
```

---

### 4.2 Health & Connectivity

#### `GET /api/health`
Performs a live, safe connectivity check against Supabase PostgreSQL (REST OpenAPI ping + `@supabase/supabase-js` query + optional Auth check) without exposing secrets.

- **Auth:** None
- **Responses:**
  - `200 OK` when `database.connected === true`
  - `503 Service Unavailable` when Supabase is misconfigured, unreachable, or has invalid credentials

```bash
curl -s http://localhost:3000/api/health
```

**Example `200 OK`:**
```json
{
  "success": true,
  "message": "Backend server and Supabase PostgreSQL connection are healthy.",
  "data": {
    "service": "thinkonic-senior-care-backend",
    "phase": "Phase 1 — Foundation & Supabase Integration",
    "serverTime": "2026-12-03T06:15:00.000Z",
    "uptimeSeconds": 18,
    "database": {
      "connected": true,
      "status": "connected",
      "latencyMs": 142,
      "tablesDiscovered": 0,
      "schemaInitialized": false,
      "authReachable": true,
      "detail": "Connected cleanly to Supabase PostgreSQL. Database has 0 public tables (awaiting schema migration)."
    }
  }
}
```

#### `GET /api/health/detailed`
Returns health check output plus sanitized startup environment diagnostics (`nodeEnv`, `port`, `host`, `supabaseConfigured`, `hasSecretKey`, `validationErrors`, `validationWarnings`).

- **Auth:** `Bearer JWT` + Role `Owner`
- **Response:** `200 OK` (or `503` if DB disconnected, `401`/`403` if unauthorized)

---

### 4.3 Authentication & Permissions

#### `GET /api/auth/me`
Verifies the Bearer token via Supabase Auth and returns the authenticated user's resolved application profile, role, and permissions.

- **Auth:** `Bearer JWT`

```bash
curl -s http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <SUPABASE_JWT>"
```

**Example `200 OK`:**
```json
{
  "success": true,
  "message": "Authenticated user context.",
  "data": {
    "user": {
      "authUserId": "uuid",
      "userId": "USR-00",
      "contactId": null,
      "fullName": "Demo Owner",
      "email": "owner@thinkonic.in",
      "mobile": "",
      "department": "",
      "designation": "Owner",
      "role": "Owner",
      "status": "Active",
      "modulePermissions": { "dashboard": "write", "contacts": "write" },
      "sensitivePermissions": { "contacts_sensitive": "write", "health_sensitive": "write" },
      "profileSource": "app_users_table"
    }
  }
}
```

#### `GET /api/auth/permissions`
Returns the effective module/sensitive permissions for the authenticated user alongside the full `PERMISSION_GROUPS` and `SENSITIVE_PERMISSIONS` registry.

- **Auth:** `Bearer JWT`

#### `POST /api/auth/verify-token`
Explicitly verifies a supplied Supabase Auth JWT string.

- **Auth:** None (validates the token passed in body)
- **Request Body:**
```json
{
  "token": "<supabase_jwt_min_10_chars>"
}
```
- **Validation Rules:** `token` required (`string`, `minLength: 10`). Returns `400 VALIDATION_ERROR` on invalid input, `401 INVALID_TOKEN` on invalid JWT.

---

### 4.4 Users & Access Management

#### `GET /api/users`
Lists application user records from `public.app_users` (or reports `pending_schema_migration` cleanly before SQL migration).

- **Auth:** `Bearer JWT`
- **Permission:** Module `'users'` at level `'read'` (or `'Owner'`)

```bash
curl -s http://localhost:3000/api/users \
  -H "Authorization: Bearer <SUPABASE_JWT>"
```

**Example `200 OK`:**
```json
{
  "success": true,
  "message": "Application users fetched.",
  "data": {
    "source": "app_users",
    "users": []
  }
}
```

#### `PATCH /api/users/:userId/permissions`
Updates a user's role, module permissions, and/or sensitive data permissions in `public.app_users`. Requires `SUPABASE_SECRET_KEY` configured on the backend.

- **Auth:** `Bearer JWT` + Role `Owner`
- **Path Parameters:** `userId` (`string`, `minLength: 2`, e.g. `USR-08`)
- **Request Body (all optional JSON properties):**
```json
{
  "role": "Admin",
  "modulePermissions": {
    "contacts": "write",
    "memberships": "write",
    "health-records": "read"
  },
  "sensitivePermissions": {
    "contacts_sensitive": "write",
    "health_sensitive": "read"
  }
}
```
- **Validation Rules:** `role` must be one of `Owner`, `Admin`, `User`; `modulePermissions` and `sensitivePermissions` must be JSON objects.

---

### 4.5 System Inspection

#### `GET /api/system/db-inspect`
Runs a safe, read-only Supabase schema & Auth audit (`public` tables, columns, exposed RPCs, `auth.users` count, and optional `pg_catalog` policy/index details if `docs/sql/000_inspect_schema.sql` helper is installed).

- **Auth:** `Bearer JWT` + Role `Owner`

```bash
curl -s http://localhost:3000/api/system/db-inspect \
  -H "Authorization: Bearer <OWNER_SUPABASE_JWT>"
```

---

## 5. Planned Endpoints (Future Phases — Not Implemented in Phase 1)

The following REST resources correspond to `docs/sql/001_initial_schema.sql` and are scheduled for upcoming implementation phases:

- **Phase 2 — Sales & Members**
  - `/api/contacts`, `/api/contacts/:contactId` (`contacts:read` / `contacts:write`)
  - `/api/leads`, `/api/leads/:leadId/convert` (`leads:read` / `leads:write`)
  - `/api/membership-plans`, `/api/memberships` (`membership-plans`, `memberships`)
  - `/api/invoices`, `/api/payments` (`billing-payments`, `financial_sensitive`)
  - `/api/members`, `/api/health-records`, `/api/family-contacts` (`member-directory`, `health-records`, `family-contacts`, `health_sensitive`, `family_sensitive`)
- **Phase 3+ — Operations, Governance & Engagement**
  - `/api/attendance`, `/api/activities`, `/api/care-tasks`, `/api/diet`, `/api/rooms`, `/api/visitors`, `/api/incidents`
  - `/api/consultations`, `/api/sessions`, `/api/documents`, `/api/expenses`, `/api/leaves`, `/api/deletions`
  - `/api/greetings`, `/api/campaigns`, `/api/reports`
