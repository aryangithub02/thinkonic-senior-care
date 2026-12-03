const { createClient } = require('@supabase/supabase-js');
const ws = require('ws');
const { getEnvConfig, validateEnvConfig } = require('./env');

// Provide WebSocket transport for @supabase/realtime-js on Node.js < 22 (e.g., Codespaces Node 20)
if (typeof globalThis.WebSocket === 'undefined') {
  globalThis.WebSocket = ws;
}

let cachedPublicClient = null;
let cachedAdminClient = null;

function buildClientOptions() {
  return {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    },
    realtime: {
      transport: ws
    }
  };
}

/**
 * Returns the public/publishable Supabase client (used for user JWT verification and anon-scoped ops).
 * Returns null if required Supabase configuration is missing/invalid.
 */
function getSupabasePublicClient() {
  const cfg = getEnvConfig();
  const check = validateEnvConfig(cfg);
  if (!check.isValid) return null;
  if (!cachedPublicClient) {
    cachedPublicClient = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, buildClientOptions());
  }
  return cachedPublicClient;
}

/**
 * Returns the elevated server-only Supabase client using SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY.
 * Never expose this client or its key to the frontend.
 */
function getSupabaseAdminClient() {
  const cfg = getEnvConfig();
  const check = validateEnvConfig(cfg);
  if (!check.isValid || !cfg.supabaseSecretKey || cfg.supabaseSecretKey.includes('your_supabase')) {
    return null;
  }
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(cfg.supabaseUrl, cfg.supabaseSecretKey, buildClientOptions());
  }
  return cachedAdminClient;
}

/**
 * Creates a request-scoped Supabase client carrying the verified user's Bearer token
 * so PostgreSQL Row Level Security (RLS) policies apply directly per user.
 */
function createUserScopedClient(accessToken) {
  const cfg = getEnvConfig();
  const check = validateEnvConfig(cfg);
  if (!check.isValid || !accessToken) return null;
  return createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    ...buildClientOptions(),
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  });
}

function resetSupabaseClients() {
  cachedPublicClient = null;
  cachedAdminClient = null;
}

module.exports = {
  getSupabasePublicClient,
  getSupabaseAdminClient,
  createUserScopedClient,
  resetSupabaseClients
};
