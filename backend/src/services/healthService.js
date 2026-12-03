const { getEnvConfig, validateEnvConfig, getSafeEnvStatus } = require('../config/env');
const { getSupabasePublicClient, getSupabaseAdminClient } = require('../config/supabase');

function isMissingRelationError(err) {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

/**
 * Performs an actual safe database & API connectivity check against Supabase PostgreSQL.
 * Handles empty databases (0 tables), missing credentials, and invalid credentials safely.
 */
async function checkDatabaseConnectivity() {
  const cfg = getEnvConfig();
  const check = validateEnvConfig(cfg);

  if (!check.isValid) {
    return {
      connected: false,
      status: 'misconfigured',
      latencyMs: null,
      tablesDiscovered: 0,
      schemaInitialized: false,
      authReachable: false,
      detail: check.errors[0] || 'Supabase credentials are missing or invalid.'
    };
  }

  const publicClient = getSupabasePublicClient();
  const adminClient = getSupabaseAdminClient();
  if (!publicClient) {
    return {
      connected: false,
      status: 'error',
      latencyMs: null,
      tablesDiscovered: 0,
      schemaInitialized: false,
      authReachable: false,
      detail: 'Failed to initialize Supabase client.'
    };
  }

  const start = Date.now();
  try {
    // 1. Live PostgREST / PostgreSQL REST schema ping (works even on an empty database)
    const activeKey = cfg.supabaseSecretKey && !cfg.supabaseSecretKey.includes('your_supabase')
      ? cfg.supabaseSecretKey
      : cfg.supabaseAnonKey;

    const restRes = await fetch(`${cfg.supabaseUrl}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: activeKey,
        Authorization: `Bearer ${activeKey}`,
        Accept: 'application/openapi+json'
      }
    });

    if (!restRes.ok) {
      return {
        connected: false,
        status: restRes.status === 401 || restRes.status === 403 ? 'invalid_credentials' : 'error',
        latencyMs: Date.now() - start,
        tablesDiscovered: 0,
        schemaInitialized: false,
        authReachable: false,
        detail: `Supabase REST responded with HTTP ${restRes.status}. Verify SUPABASE_URL and API keys.`
      };
    }

    const openApi = await restRes.json().catch(() => ({}));
    const paths = openApi && typeof openApi.paths === 'object' ? Object.keys(openApi.paths) : [];
    const tableNames = paths
      .map((p) => p.replace(/^\//, '').trim())
      .filter((name) => name && !name.startsWith('rpc/'));

    // 2. Actual safe query via @supabase/supabase-js client
    const probeClient = adminClient || publicClient;
    const targetTable = tableNames.includes('app_users') ? 'app_users' : (tableNames[0] || 'app_users');
    const { error: queryErr } = await probeClient
      .from(targetTable)
      .select('*', { count: 'exact', head: true });

    let schemaInitialized = false;
    let queryDetail = 'Connected to Supabase PostgreSQL.';

    if (!queryErr) {
      schemaInitialized = true;
      queryDetail = `Connected cleanly; verified query against table "${targetTable}".`;
    } else if (isMissingRelationError(queryErr)) {
      schemaInitialized = false;
      queryDetail = tableNames.length === 0
        ? 'Connected cleanly to Supabase PostgreSQL. Database has 0 public tables (awaiting schema migration).'
        : `Connected cleanly (${tableNames.length} public tables found; Phase 1 app_users table not yet created).`;
    } else {
      return {
        connected: false,
        status: 'error',
        latencyMs: Date.now() - start,
        tablesDiscovered: tableNames.length,
        schemaInitialized: false,
        authReachable: false,
        detail: `Database query failed safely: ${queryErr.message}`
      };
    }

    // 3. Optional Supabase Auth verification when admin key is configured
    let authReachable = null;
    if (adminClient) {
      const { error: authErr } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1 });
      authReachable = !authErr;
    }

    return {
      connected: true,
      status: 'connected',
      latencyMs: Date.now() - start,
      tablesDiscovered: tableNames.length,
      schemaInitialized,
      authReachable,
      detail: queryDetail
    };
  } catch (err) {
    return {
      connected: false,
      status: 'unreachable',
      latencyMs: Date.now() - start,
      tablesDiscovered: 0,
      schemaInitialized: false,
      authReachable: false,
      detail: `Network or client error reaching Supabase: ${err.message}`
    };
  }
}

async function getHealthReport({ includeEnvDetails = false } = {}) {
  const db = await checkDatabaseConnectivity();
  const base = {
    service: 'thinkonic-senior-care-backend',
    phase: 'Phase 1 — Foundation & Supabase Integration',
    serverTime: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database: db
  };

  if (includeEnvDetails) {
    base.environment = getSafeEnvStatus();
  }

  return base;
}

module.exports = {
  checkDatabaseConnectivity,
  getHealthReport,
  isMissingRelationError
};
