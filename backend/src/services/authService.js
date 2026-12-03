const { getEnvConfig } = require('../config/env');
const { getSupabasePublicClient, getSupabaseAdminClient } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');
const { isMissingRelationError } = require('./healthService');
const {
  ROLES,
  buildDefaultModulePermissions,
  buildDefaultSensitivePermissions
} = require('../utils/permissions');

/**
 * Verifies a Supabase Auth access token (JWT) against Supabase Auth
 * and maps the authenticated user to their application role & RBAC permissions.
 */
async function verifyAndLoadUser(accessToken) {
  const publicClient = getSupabasePublicClient();
  if (!publicClient) {
    throw new AppError('Authentication service is unavailable: Supabase is not configured.', {
      statusCode: 503,
      code: 'SUPABASE_NOT_CONFIGURED'
    });
  }

  const { data, error } = await publicClient.auth.getUser(accessToken);
  if (error || !data || !data.user) {
    throw new AppError('Invalid or expired authentication token.', {
      statusCode: 401,
      code: 'INVALID_TOKEN'
    });
  }

  const authUser = data.user;
  const email = (authUser.email || '').trim().toLowerCase();
  const cfg = getEnvConfig();
  const adminClient = getSupabaseAdminClient() || publicClient;

  // Attempt to load application profile + module permissions from public.app_users
  const { data: appUser, error: dbErr } = await adminClient
    .from('app_users')
    .select('user_id, auth_user_id, contact_id, full_name, email, mobile, department, designation, role, status, module_permissions, sensitive_permissions')
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (dbErr && !isMissingRelationError(dbErr)) {
    throw new AppError(`Failed to load application user profile: ${dbErr.message}`, {
      statusCode: 500,
      code: 'PROFILE_LOOKUP_FAILED'
    });
  }

  if (appUser) {
    const role = ROLES.includes(appUser.role) ? appUser.role : 'User';
    return {
      authUserId: authUser.id,
      userId: appUser.user_id,
      contactId: appUser.contact_id || null,
      fullName: appUser.full_name || authUser.user_metadata?.full_name || email,
      email: appUser.email || email,
      mobile: appUser.mobile || '',
      department: appUser.department || '',
      designation: appUser.designation || '',
      role,
      status: appUser.status || 'Active',
      modulePermissions: appUser.module_permissions || buildDefaultModulePermissions(role),
      sensitivePermissions: appUser.sensitive_permissions || buildDefaultSensitivePermissions(role),
      profileSource: 'app_users_table'
    };
  }

  // Pending migration / bootstrap fallback:
  // Only map to Owner if email explicitly matches server-configured OWNER_EMAIL or Supabase signed app_metadata.role === 'Owner'.
  const appMetaRole = authUser.app_metadata && ROLES.includes(authUser.app_metadata.role)
    ? authUser.app_metadata.role
    : null;
  const isBootstrapOwner = Boolean(cfg.ownerEmail && email && email === cfg.ownerEmail);
  const resolvedRole = isBootstrapOwner ? 'Owner' : (appMetaRole || 'User');

  return {
    authUserId: authUser.id,
    userId: null,
    contactId: null,
    fullName: authUser.user_metadata?.full_name || email || 'Authenticated User',
    email,
    mobile: '',
    department: '',
    designation: resolvedRole,
    role: resolvedRole,
    status: 'Active',
    modulePermissions: buildDefaultModulePermissions(resolvedRole),
    sensitivePermissions: buildDefaultSensitivePermissions(resolvedRole),
    profileSource: isMissingRelationError(dbErr) ? 'pending_schema_migration' : 'auth_metadata_default'
  };
}

/**
 * Lists application users from app_users (if migrated) or Auth users safely.
 */
async function listApplicationUsers() {
  const adminClient = getSupabaseAdminClient();
  const publicClient = getSupabasePublicClient();
  const client = adminClient || publicClient;
  if (!client) {
    throw new AppError('Supabase client is not configured.', { statusCode: 503, code: 'SUPABASE_NOT_CONFIGURED' });
  }

  const { data, error } = await client
    .from('app_users')
    .select('user_id, contact_id, full_name, email, mobile, department, designation, role, status, module_permissions, sensitive_permissions, created_at')
    .order('created_at', { ascending: false });

  if (!error) {
    return { source: 'app_users', users: data || [] };
  }

  if (isMissingRelationError(error)) {
    return {
      source: 'pending_schema_migration',
      users: [],
      note: 'Table public.app_users is not created yet. Review and apply docs/sql/001_initial_schema.sql.'
    };
  }

  throw new AppError(`Unable to query users: ${error.message}`, { statusCode: 500, code: 'USERS_QUERY_FAILED' });
}

/**
 * Updates a user's role & module/sensitive permissions (Owner-only via route authorization).
 */
async function updateUserPermissions(userId, { role, modulePermissions, sensitivePermissions }) {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    throw new AppError('SUPABASE_SECRET_KEY is required on the server for user permission updates.', {
      statusCode: 503,
      code: 'ADMIN_KEY_REQUIRED'
    });
  }

  const updates = {};
  if (role) updates.role = role;
  if (modulePermissions) updates.module_permissions = modulePermissions;
  if (sensitivePermissions) updates.sensitive_permissions = sensitivePermissions;

  const { data, error } = await adminClient
    .from('app_users')
    .update(updates)
    .eq('user_id', userId)
    .select('user_id, full_name, email, role, status, module_permissions, sensitive_permissions')
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) {
      throw new AppError('Table public.app_users is not yet migrated. Review docs/sql/001_initial_schema.sql first.', {
        statusCode: 503,
        code: 'SCHEMA_NOT_MIGRATED'
      });
    }
    throw new AppError(`Failed to update permissions: ${error.message}`, { statusCode: 500, code: 'UPDATE_FAILED' });
  }

  if (!data) {
    throw new AppError(`User "${userId}" not found.`, { statusCode: 404, code: 'USER_NOT_FOUND' });
  }

  return data;
}

module.exports = {
  verifyAndLoadUser,
  listApplicationUsers,
  updateUserPermissions
};
