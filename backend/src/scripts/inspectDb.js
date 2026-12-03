/**
 * Phase 1 Safe Read-Only Supabase Database Inspection Script
 * Run inside GitHub Codespaces:
 *   cd backend && npm run inspect-db
 */
const { inspectSupabaseDatabase } = require('../services/dbInspectService');
const { getSafeEnvStatus } = require('../config/env');

async function main() {
  console.log('=== Thinkonic Ping Senior Care — Supabase DB Inspection ===');
  console.log('Environment Status:', JSON.stringify(getSafeEnvStatus(), null, 2));

  try {
    const report = await inspectSupabaseDatabase();
    console.log('\nInspection Result:');
    console.log(JSON.stringify(report, null, 2));
  } catch (err) {
    console.error('\n[INSPECTION FAILED]', err.message);
    process.exitCode = 1;
  }
}

main();
