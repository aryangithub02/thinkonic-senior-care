-- ============================================================================
-- THINKONIC PING — OLD AGE HOME MANAGEMENT SYSTEM
-- PROPOSED DATABASE SCHEMA (REVIEW BEFORE EXECUTING)
--
-- IMPORTANT:
--   1. Run 000_inspect_schema.sql (or `npm run inspect-db` in Codespaces) FIRST.
--   2. Verify no conflicting tables already exist in `public`.
--   3. Do not execute blindly against a populated Thinkonic parent database;
--      reuse existing parent `contacts`, `consultations`, `expenses`, `leaves`,
--      `users`, and `deletions` tables if they already exist in your project.
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. CENTRALIZED CONTACTS (Single Source of Truth Across All Ping Modules)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.contacts (
  contact_id TEXT PRIMARY KEY, -- e.g. CNT-1001
  first_name TEXT NOT NULL,
  middle_name TEXT DEFAULT '',
  last_name TEXT DEFAULT '',
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  alt_mobile TEXT DEFAULT '',
  email TEXT DEFAULT '',
  age INTEGER,
  gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
  dob DATE,
  blood_group TEXT DEFAULT '',
  address TEXT DEFAULT '',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  country TEXT DEFAULT 'India',
  pin_code TEXT DEFAULT '',
  categories TEXT[] NOT NULL DEFAULT '{}', -- Senior Citizen, Family Member, Employee, Caregiver, Doctor, Visitor, Vendor, Lead
  department TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  services_used TEXT[] NOT NULL DEFAULT '{}',
  senior_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  employee_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  caregiver_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  doctor_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  visitor_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  vendor_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT DEFAULT '',
  internal_remarks TEXT DEFAULT '',
  created_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contacts_mobile ON public.contacts (mobile);
CREATE INDEX IF NOT EXISTS idx_contacts_name ON public.contacts (name);
CREATE INDEX IF NOT EXISTS idx_contacts_categories ON public.contacts USING GIN (categories);

CREATE TABLE IF NOT EXISTS public.contact_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id TEXT NOT NULL REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  related_contact_id TEXT REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  related_name TEXT NOT NULL,
  relation TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  is_emergency BOOLEAN NOT NULL DEFAULT false,
  consent_details TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. AUTHENTICATION & MODULE-LEVEL RBAC (Linked to Supabase auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.app_users (
  user_id TEXT PRIMARY KEY, -- e.g. USR-00
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  contact_id TEXT REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  mobile TEXT DEFAULT '',
  employee_id TEXT DEFAULT '',
  department TEXT DEFAULT '',
  designation TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'User' CHECK (role IN ('Owner', 'Admin', 'User')),
  system_role TEXT DEFAULT 'Staff',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Active', 'Inactive', 'Pending')),
  module_permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  sensitive_permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  audit_trail JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_app_users_auth_id ON public.app_users (auth_user_id);
CREATE INDEX IF NOT EXISTS idx_app_users_role ON public.app_users (role);

-- ============================================================================
-- 3. PHASE 2 TARGET TABLES (Sales & Members)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.leads (
  lead_id TEXT PRIMARY KEY,
  pipeline TEXT NOT NULL DEFAULT 'Sales',
  marketing_stage TEXT DEFAULT '',
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT DEFAULT '',
  address TEXT DEFAULT '',
  age INTEGER,
  enquiry_type TEXT DEFAULT 'Day Care',
  enquiry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  interested_plan TEXT DEFAULT '',
  lead_source TEXT DEFAULT '',
  assigned_staff TEXT DEFAULT '',
  follow_up_date DATE,
  lead_status TEXT NOT NULL DEFAULT 'New' CHECK (lead_status IN ('New', 'Contacted', 'Qualified', 'Follow-up', 'Converted', 'Lost')),
  existing_contact_id TEXT REFERENCES public.contacts(contact_id) ON DELETE SET NULL,
  remarks TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.membership_plans (
  plan_id TEXT PRIMARY KEY,
  plan_code TEXT NOT NULL UNIQUE,
  plan_name TEXT NOT NULL,
  membership_type TEXT NOT NULL CHECK (membership_type IN ('Day Care', 'Residential')),
  plan_type TEXT NOT NULL,
  duration_label TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  base_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  registration_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  security_deposit NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_type TEXT DEFAULT 'Fixed',
  discount_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  max_visits INTEGER,
  allowed_days TEXT DEFAULT '',
  accommodation_type TEXT DEFAULT 'Not Applicable',
  room_sharing_type TEXT DEFAULT 'None',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  included_services JSONB NOT NULL DEFAULT '[]'::jsonb,
  additional_benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  terms TEXT DEFAULT '',
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.memberships (
  membership_id TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  plan_id TEXT NOT NULL REFERENCES public.membership_plans(plan_id) ON DELETE RESTRICT,
  membership_type TEXT NOT NULL CHECK (membership_type IN ('Day Care', 'Residential')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  base_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  registration_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  security_deposit NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  net_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  outstanding_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  membership_status TEXT NOT NULL DEFAULT 'Active',
  assigned_by TEXT DEFAULT '',
  included_services_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  additional_services JSONB NOT NULL DEFAULT '[]'::jsonb,
  usage_limits TEXT DEFAULT '',
  terms_snapshot TEXT DEFAULT '',
  special_instructions TEXT DEFAULT '',
  remarks TEXT DEFAULT '',
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_memberships_contact ON public.memberships (contact_id);
CREATE INDEX IF NOT EXISTS idx_memberships_status ON public.memberships (membership_status);

CREATE TABLE IF NOT EXISTS public.invoices (
  invoice_no TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  membership_id TEXT REFERENCES public.memberships(membership_id) ON DELETE SET NULL,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  category TEXT NOT NULL,
  invoice_type TEXT NOT NULL DEFAULT 'Invoice',
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  outstanding_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  payment_method TEXT DEFAULT 'Pending',
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  tx_id TEXT PRIMARY KEY,
  invoice_no TEXT REFERENCES public.invoices(invoice_no) ON DELETE RESTRICT,
  contact_id TEXT NOT NULL REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  tx_date DATE NOT NULL DEFAULT CURRENT_DATE,
  tx_time TEXT DEFAULT '',
  amount NUMERIC(12,2) NOT NULL,
  tx_type TEXT NOT NULL DEFAULT 'Payment' CHECK (tx_type IN ('Payment', 'Refund')),
  status TEXT NOT NULL DEFAULT 'Success',
  method TEXT NOT NULL,
  service_category TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.members (
  member_id TEXT PRIMARY KEY, -- SCM-101
  contact_id TEXT NOT NULL UNIQUE REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  member_type TEXT NOT NULL CHECK (member_type IN ('Day Care', 'Residential')),
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  special_attention BOOLEAN NOT NULL DEFAULT false,
  allergies JSONB NOT NULL DEFAULT '[]'::jsonb,
  conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
  medications JSONB NOT NULL DEFAULT '[]'::jsonb,
  care_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  diet_plan TEXT DEFAULT 'Regular Senior Nutrition',
  doctor_name TEXT DEFAULT '',
  doctor_phone TEXT DEFAULT '',
  emergency_hospital TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.health_observations (
  id TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  observation_type TEXT NOT NULL,
  value TEXT NOT NULL,
  numeric_value NUMERIC(10,2),
  unit TEXT DEFAULT '',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  recorded_by TEXT NOT NULL,
  remarks TEXT DEFAULT ''
);

-- ============================================================================
-- 4. OPERATIONS, GOVERNANCE & ENGAGEMENT TABLES (Future Phases)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.attendance (
  id TEXT PRIMARY KEY,
  attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  contact_id TEXT NOT NULL REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  check_in TEXT DEFAULT '',
  check_out TEXT DEFAULT '',
  duration TEXT DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Present', 'Late', 'Checked Out', 'Absent')),
  whatsapp_sent BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.documents (
  id TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  category TEXT NOT NULL,
  doc_type TEXT NOT NULL,
  title TEXT NOT NULL,
  doc_number TEXT DEFAULT '',
  issue_date DATE,
  expiry_date DATE,
  verification_status TEXT NOT NULL DEFAULT 'Uploaded',
  reviewed_by TEXT DEFAULT '',
  reviewed_date DATE,
  rejection_reason TEXT DEFAULT '',
  file_name TEXT DEFAULT '',
  file_format TEXT DEFAULT '',
  file_size TEXT DEFAULT '',
  access_level TEXT NOT NULL DEFAULT 'Standard',
  versions JSONB NOT NULL DEFAULT '[]'::jsonb,
  access_logs JSONB NOT NULL DEFAULT '[]'::jsonb,
  uploaded_by TEXT DEFAULT '',
  upload_date DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS public.expenses (
  expense_id TEXT PRIMARY KEY,
  expense_name TEXT NOT NULL,
  description TEXT DEFAULT '',
  expense_date DATE NOT NULL,
  category TEXT NOT NULL,
  category_group TEXT DEFAULT '',
  department TEXT DEFAULT '',
  base_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method TEXT DEFAULT '',
  payment_ref TEXT DEFAULT '',
  contact_id TEXT REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  approval_status TEXT NOT NULL DEFAULT 'Pending Approval' CHECK (approval_status IN ('Pending Approval', 'Approved', 'Rejected')),
  approved_by TEXT DEFAULT '',
  approval_date DATE,
  rejection_reason TEXT DEFAULT '',
  audit_trail JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.deletions (
  id TEXT PRIMARY KEY,
  record_name TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  sub_info TEXT DEFAULT '',
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) > 0),
  deleted_by TEXT NOT NULL,
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.greetings (
  id TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL REFERENCES public.contacts(contact_id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('Birthday', 'Anniversary')),
  event_date DATE NOT NULL,
  anniversary_type TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  celebrated_years INTEGER[] NOT NULL DEFAULT '{}',
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.campaigns (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('News', 'Event', 'Notice', 'Service Update', 'General')),
  short_description TEXT DEFAULT '',
  content TEXT NOT NULL,
  audience_groups TEXT[] NOT NULL DEFAULT '{}',
  selected_contact_ids TEXT[] NOT NULL DEFAULT '{}',
  publish_mode TEXT NOT NULL DEFAULT 'draft',
  scheduled_date DATE,
  scheduled_time TEXT DEFAULT '',
  publish_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Scheduled', 'Published', 'Cancelled')),
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by TEXT DEFAULT '',
  published_by TEXT DEFAULT '',
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) BASELINE (Apply alongside app tables)
-- ============================================================================
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Example RLS policy: authenticated users can read their own app_users profile;
-- Owner manages all via backend service-role / admin checks.
DROP POLICY IF EXISTS "Users can view own app_users row" ON public.app_users;
CREATE POLICY "Users can view own app_users row"
  ON public.app_users FOR SELECT
  TO authenticated
  USING (auth.uid() = auth_user_id);
