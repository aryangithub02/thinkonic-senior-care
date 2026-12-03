const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load backend/.env first, then workspace root ../.env without overriding Codespaces/system env vars
const candidatePaths = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../.env')
];

candidatePaths.forEach((envPath) => {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
});

function isValidHttpUrl(val) {
  if (!val || typeof val !== 'string') return false;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getEnvConfig() {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const nodeEnv = process.env.NODE_ENV || 'development';

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const supabaseSecretKey = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();

  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const ownerEmail = (process.env.OWNER_EMAIL || '').trim().toLowerCase();

  return {
    port: Number.isFinite(port) && port > 0 ? port : 3000,
    host,
    nodeEnv,
    isProduction: nodeEnv === 'production',
    supabaseUrl,
    supabaseAnonKey,
    supabaseSecretKey,
    allowedOrigins,
    ownerEmail
  };
}

function validateEnvConfig(cfg = getEnvConfig()) {
  const errors = [];
  const warnings = [];

  if (!cfg.supabaseUrl) {
    errors.push('SUPABASE_URL is missing.');
  } else if (!isValidHttpUrl(cfg.supabaseUrl) || cfg.supabaseUrl.includes('your_supabase')) {
    errors.push('SUPABASE_URL is not a valid Supabase project URL.');
  }

  if (!cfg.supabaseAnonKey || cfg.supabaseAnonKey.includes('your_supabase')) {
    errors.push('SUPABASE_PUBLISHABLE_KEY (or SUPABASE_ANON_KEY) is missing or uses a placeholder.');
  }

  if (!cfg.supabaseSecretKey || cfg.supabaseSecretKey.includes('your_supabase')) {
    warnings.push('SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) is not set; admin DB inspection endpoints will be limited.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

function getSafeEnvStatus() {
  const cfg = getEnvConfig();
  const check = validateEnvConfig(cfg);
  return {
    nodeEnv: cfg.nodeEnv,
    port: cfg.port,
    host: cfg.host,
    supabaseConfigured: check.isValid,
    hasSecretKey: Boolean(cfg.supabaseSecretKey && !cfg.supabaseSecretKey.includes('your_supabase')),
    validationErrors: check.errors,
    validationWarnings: check.warnings
  };
}

module.exports = {
  getEnvConfig,
  validateEnvConfig,
  getSafeEnvStatus
};
