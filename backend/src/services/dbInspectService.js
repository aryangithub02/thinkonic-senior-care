const { getEnvConfig, validateEnvConfig } = require('../config/env');
const { getSupabaseAdminClient, getSupabasePublicClient } = require('../config/supabase');

/**
 * Inspects the live Supabase PostgreSQL schema safely (read-only).
 * - Discovers exposed tables/views and column definitions from PostgREST OpenAPI metadata.
 * - Checks Supabase Auth user count via Admin API when SUPABASE_SECRET_KEY is configured.
 * - Checks optional inspect_public_schema() RPC (from docs/sql/000_inspect_schema.sql) for FK/index/RLS metadata.
 */
async function inspectSupabaseDatabase() {
  const cfg = getEnvConfig();
  const check = validateEnvConfig(cfg);
  if (!check.isValid) {
    const err = new Error(check.errors.join(' '));
    err.statusCode = 503;
    err.code = 'SUPABASE_NOT_CONFIGURED';
    throw err;
  }

  const hasSecret = Boolean(cfg.supabaseSecretKey && !cfg.supabaseSecretKey.includes('your_supabase'));
  const apiKey = hasSecret ? cfg.supabaseSecretKey : cfg.supabaseAnonKey;

  const restRes = await fetch(`${cfg.supabaseUrl}/rest/v1/`, {
    method: 'GET',
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/openapi+json'
    }
  });

  if (!restRes.ok) {
    const err = new Error(`Supabase OpenAPI inspection failed with HTTP ${restRes.status}.`);
    err.statusCode = 502;
    err.code = 'SUPABASE_INSPECT_FAILED';
    throw err;
  }

  const openApi = await restRes.json().catch(() => ({}));
  const definitions = (openApi && openApi.definitions) || {};
  const paths = (openApi && openApi.paths) || {};

  const rpcNames = Object.keys(paths)
    .filter((p) => p.startsWith('/rpc/'))
    .map((p) => p.replace('/rpc/', ''));

  const tables = Object.keys(definitions).map((tableName) => {
    const def = definitions[tableName] || {};
    const requiredCols = Array.isArray(def.required) ? def.required : [];
    const props = def.properties || {};
    const columns = Object.entries(props).map(([colName, meta]) => ({
      name: colName,
      type: meta.format || meta.type || 'unknown',
      required: requiredCols.includes(colName),
      description: meta.description || ''
    }));
    return {
      name: tableName,
      columnCount: columns.length,
      columns
    };
  });

  // Check Supabase Auth summary safely
  const adminClient = getSupabaseAdminClient();
  const publicClient = getSupabasePublicClient();
  let authSummary = { available: false, userCount: null, note: 'Provide SUPABASE_SECRET_KEY to inspect Auth users.' };

  if (adminClient) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 20 });
    if (!error && data) {
      authSummary = {
        available: true,
        userCount: Array.isArray(data.users) ? data.users.length : 0
      };
    } else {
      authSummary = {
        available: false,
        userCount: null,
        note: error ? error.message : 'Unable to query Auth users.'
      };
    }
  }

  // Optional rich PostgreSQL catalog RPC if user ran docs/sql/000_inspect_schema.sql
  let pgCatalogReport = null;
  const client = adminClient || publicClient;
  if (client && rpcNames.includes('inspect_public_schema')) {
    const { data: rpcData, error: rpcErr } = await client.rpc('inspect_public_schema');
    if (!rpcErr && rpcData) {
      pgCatalogReport = rpcData;
    }
  }

  return {
    inspectedAt: new Date().toISOString(),
    databaseEmpty: tables.length === 0,
    tableCount: tables.length,
    tables,
    rpcFunctionsExposed: rpcNames,
    auth: authSummary,
    pgCatalogDetails: pgCatalogReport,
    notes: tables.length === 0
      ? [
          'Database currently exposes 0 public tables (empty project or RLS-unexposed).',
          'Run docs/sql/000_inspect_schema.sql in Supabase SQL Editor for full pg_catalog RLS/FK/index details.',
          'Review docs/sql/001_initial_schema.sql before applying Phase 1 tables.'
        ]
      : ['Review existing tables above carefully to prevent duplicate schema creation.']
  };
}

module.exports = {
  inspectSupabaseDatabase
};
