const createApp = require('./src/app');
const { getEnvConfig, validateEnvConfig } = require('./src/config/env');
const { checkDatabaseConnectivity } = require('./src/services/healthService');

async function startServer() {
  const cfg = getEnvConfig();
  const envCheck = validateEnvConfig(cfg);

  if (!envCheck.isValid) {
    console.warn('[STARTUP WARNING] Supabase configuration incomplete:', envCheck.errors.join(' | '));
    console.warn('[STARTUP WARNING] GET /api/health will report database.connected = false until valid environment variables are configured.');
  }
  if (envCheck.warnings.length) {
    console.warn('[STARTUP NOTICE]', envCheck.warnings.join(' | '));
  }

  const app = createApp();

  const server = app.listen(cfg.port, cfg.host, async () => {
    console.log(`[SERVER] Ping Senior Care Backend listening on http://${cfg.host}:${cfg.port} (${cfg.nodeEnv})`);
    const dbCheck = await checkDatabaseConnectivity();
    console.log(
      `[SUPABASE] connected=${dbCheck.connected} status=${dbCheck.status} tables=${dbCheck.tablesDiscovered} latency=${dbCheck.latencyMs ?? 'n/a'}ms — ${dbCheck.detail}`
    );
  });

  const shutdown = (signal) => {
    console.log(`[SERVER] Received ${signal}, shutting down gracefully...`);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
