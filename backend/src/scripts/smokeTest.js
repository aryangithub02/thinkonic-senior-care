/**
 * Phase 1 Automated Verification Smoke Suite (Runs inside GitHub Codespaces)
 * Usage:
 *   cd backend && npm run test:smoke
 */
const assert = require('assert');
const http = require('http');
const createApp = require('../app');
const { getEnvConfig } = require('../config/env');
const { resetSupabaseClients } = require('../config/supabase');

function request(server, method, path, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers
        }
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let json = null;
          try { json = JSON.parse(raw); } catch { /* non-json */ }
          resolve({ status: res.statusCode, headers: res.headers, json, raw });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  const results = [];
  const record = (name, ok, note = '') => {
    results.push({ name, ok, note });
    console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${note ? ` (${note})` : ''}`);
  };

  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const savedUrl = process.env.SUPABASE_URL;
  const savedKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const savedAnon = process.env.SUPABASE_ANON_KEY;

  try {
    // 1. Root endpoint
    const rootRes = await request(server, 'GET', '/');
    assert.strictEqual(rootRes.status, 200);
    record('Root endpoint responds 200', true);

    // 2. Health endpoint with configured env
    const healthRes = await request(server, 'GET', '/api/health');
    const cfg = getEnvConfig();
    if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
      record('GET /api/health with env credentials', healthRes.status === 200 && healthRes.json?.data?.database?.connected === true, `status=${healthRes.status}, dbStatus=${healthRes.json?.data?.database?.status}`);
    } else {
      record('GET /api/health reports missing env safely', healthRes.status === 503 && healthRes.json?.data?.database?.status === 'misconfigured');
    }

    // 3. Unauthenticated request rejected cleanly (401)
    const unauthMe = await request(server, 'GET', '/api/auth/me');
    assert.strictEqual(unauthMe.status, 401);
    assert.strictEqual(unauthMe.json?.error?.code, 'UNAUTHORIZED');
    record('Unauthenticated GET /api/auth/me rejected with 401', true);

    // 4. Unauthenticated RBAC route rejected cleanly (401)
    const unauthUsers = await request(server, 'GET', '/api/users');
    assert.strictEqual(unauthUsers.status, 401);
    record('Unauthenticated GET /api/users rejected with 401', true);

    // 5. Invalid Bearer token rejected cleanly (401 or 503 if unconfigured)
    const badTokenRes = await request(server, 'GET', '/api/auth/me', {
      headers: { Authorization: 'Bearer invalid.jwt.token.sample' }
    });
    assert.ok([401, 503].includes(badTokenRes.status));
    record('Invalid Bearer token rejected', true, `status=${badTokenRes.status}`);

    // 6. Request validation rejects malformed verify-token payload (400)
    const invalidBodyRes = await request(server, 'POST', '/api/auth/verify-token', {
      body: { token: 'bad' }
    });
    assert.strictEqual(invalidBodyRes.status, 400);
    assert.strictEqual(invalidBodyRes.json?.error?.code, 'VALIDATION_ERROR');
    record('Invalid JSON input rejected with 400 VALIDATION_ERROR', true);

    // 7. 404 Not Found handling
    const notFoundRes = await request(server, 'GET', '/api/non-existent-route');
    assert.strictEqual(notFoundRes.status, 404);
    assert.strictEqual(notFoundRes.json?.error?.code, 'NOT_FOUND');
    record('Unknown route returns structured 404 JSON', true);

    // 8. CORS preflight for Codespaces origin
    const corsRes = await request(server, 'OPTIONS', '/api/health', {
      headers: {
        Origin: 'https://demo-codespace-3000.app.github.dev',
        'Access-Control-Request-Method': 'GET'
      }
    });
    assert.ok(corsRes.status === 204 || corsRes.status === 200);
    assert.strictEqual(corsRes.headers['access-control-allow-origin'], 'https://demo-codespace-3000.app.github.dev');
    record('CORS allows Codespaces *.app.github.dev origin', true);

    // 9. Invalid Supabase credentials handled safely without crashing or leaking secrets
    process.env.SUPABASE_URL = 'https://invalid-project-placeholder.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_invalid_key_test';
    process.env.SUPABASE_ANON_KEY = 'sb_publishable_invalid_key_test';
    resetSupabaseClients();
    const badCredRes = await request(server, 'GET', '/api/health');
    assert.strictEqual(badCredRes.status, 503);
    assert.strictEqual(badCredRes.json?.data?.database?.connected, false);
    assert.ok(!badCredRes.raw.includes('sb_publishable_invalid_key_test'));
    record('Invalid Supabase credentials return safe 503 without leaking keys', true);
  } finally {
    process.env.SUPABASE_URL = savedUrl;
    process.env.SUPABASE_PUBLISHABLE_KEY = savedKey;
    process.env.SUPABASE_ANON_KEY = savedAnon;
    resetSupabaseClients();
    server.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} smoke checks passed.`);
  if (failed.length) process.exitCode = 1;
}

runTests().catch((err) => {
  console.error('Smoke test crashed:', err);
  process.exit(1);
});
