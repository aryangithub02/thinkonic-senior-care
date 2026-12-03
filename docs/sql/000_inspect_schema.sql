-- ============================================================================
-- PHASE 1: SAFE READ-ONLY SUPABASE POSTGRESQL SCHEMA INSPECTION
-- Run these queries in Supabase Dashboard -> SQL Editor BEFORE applying any
-- Phase 1 / Phase 2 migrations to confirm existing tables & avoid duplicates.
-- ============================================================================

-- 1. List all tables in public schema
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- 2. List all columns and data types in public schema
SELECT table_name, ordinal_position, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;

-- 3. Primary Keys and Foreign Keys
SELECT
  tc.table_name,
  tc.constraint_type,
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS referenced_table,
  ccu.column_name AS referenced_column
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
LEFT JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
WHERE tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_type;

-- 4. Indexes
SELECT tablename AS table_name, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- 5. Row Level Security (RLS) Status & Policies
SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY c.relname;

SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 6. Database Functions & Triggers in public schema
SELECT routine_name, routine_type, data_type AS return_type
FROM information_schema.routines
WHERE routine_schema = 'public'
ORDER BY routine_name;

SELECT event_object_table AS table_name, trigger_name, event_manipulation, action_timing
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- 7. Supabase Auth Users Count (read-only)
SELECT count(*) AS auth_users_count FROM auth.users;

-- 8. OPTIONAL: Read-only RPC helper so backend GET /api/system/db-inspect & `npm run inspect-db`
-- can retrieve pg_catalog indexes & RLS policies automatically.
-- Review before creating.
/*
CREATE OR REPLACE FUNCTION public.inspect_public_schema()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
  SELECT jsonb_build_object(
    'tables', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('table_name', table_name, 'table_type', table_type) ORDER BY table_name)
      FROM information_schema.tables WHERE table_schema = 'public'
    ), '[]'::jsonb),
    'rlsPolicies', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('table', tablename, 'policy', policyname, 'cmd', cmd) ORDER BY tablename, policyname)
      FROM pg_policies WHERE schemaname = 'public'
    ), '[]'::jsonb),
    'indexes', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('table', tablename, 'index', indexname) ORDER BY tablename, indexname)
      FROM pg_indexes WHERE schemaname = 'public'
    ), '[]'::jsonb)
  );
$$;
*/
