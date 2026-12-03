# Proposed Database Schema Documentation — Ping Senior Care

Reference SQL file: `docs/sql/001_initial_schema.sql`  
**Important:** Review the output of `npm run inspect-db` (`docs/DATABASE_INSPECTION.md`) before executing any SQL migration so existing parent Thinkonic Ping tables are reused rather than duplicated.

---

## 1. Architectural Principles

1. **Centralized `contacts` Table (Single Source of Truth):**
   Every Senior Citizen, Family Member/Guardian, Employee, Caregiver, Doctor, Visitor, Vendor, and Lead shares one canonical `contact_id` (`CNT-xxxx`).
2. **Unified Auth + RBAC (`auth.users` ↔ `public.app_users`):**
   Supabase Auth manages credentials, password resets, and JWT issuance. `public.app_users` links via `auth_user_id` (`UNIQUE REFERENCES auth.users(id)`) and optional `contact_id`, storing:
   - `role`: `'Owner' | 'Admin' | 'User'`
   - `status`: `'Active' | 'Inactive' | 'Pending'`
   - `module_permissions`: JSONB mapping module route keys (`leads`, `contacts`, `memberships`, `billing-payments`, `health-records`, etc.) to `'none' | 'read' | 'write'`
   - `sensitive_permissions`: JSONB protecting PII/PHI (`contacts_sensitive`, `health_sensitive`, `medical_docs_sensitive`, `family_sensitive`, `incidents_sensitive`, `financial_sensitive`)
3. **Referential Integrity (`ON DELETE RESTRICT`):**
   Records with linked clinical, financial, or member history cannot be hard-deleted at the SQL layer; permanent deletions record a mandatory `reason` in `public.deletions`.

---

## 2. Core Table Groups

| Phase | Tables | Relationships |
| --- | --- | --- |
| **Phase 1 (Auth & Contacts)** | `contacts`, `contact_relationships`, `app_users` | `app_users.auth_user_id -> auth.users(id)`, `app_users.contact_id -> contacts(contact_id)` |
| **Phase 2 (Sales & Members)** | `leads`, `membership_plans`, `memberships`, `invoices`, `payment_transactions`, `members`, `health_observations` | All resident/financial rows link to `contacts(contact_id)`; `memberships.plan_id -> membership_plans(plan_id)`; `payment_transactions.invoice_no -> invoices(invoice_no)` |
| **Phase 3+ (Operations, Governance & Engagement)** | `attendance`, `documents`, `expenses`, `deletions`, `greetings`, `campaigns` (+ existing parent `consultations`, `sessions`, `leaves`) | Operational & engagement tables link cleanly to `contacts(contact_id)` without duplicating person data |

---

## 3. Row Level Security (RLS) Design

- `app_users`, `contacts`, `members`, `health_observations`, and `documents` enable `ROW LEVEL SECURITY`.
- Server-side Express middleware verifies Supabase JWTs and checks module + sensitive permissions before serving sensitive clinical/family/financial data.
- Secret/service-role key (`SUPABASE_SECRET_KEY`) is restricted strictly to server-side Express services and never sent to the browser.
