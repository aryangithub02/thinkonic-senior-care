const express = require('express');
const cors = require('cors');
const { getEnvConfig } = require('./config/env');
const requestLogger = require('./middleware/requestLogger');
const apiRoutes = require('./routes');
const { AppError, notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();
  const cfg = getEnvConfig();

  // Basic security headers without introducing unnecessary dependencies
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Environment-aware CORS (supports localhost, file:// null origin in dev, GitHub Codespaces *.app.github.dev, and ALLOWED_ORIGINS)
  const corsOptions = {
    origin(origin, callback) {
      if (!origin) return callback(null, true); // curl / server-to-server
      if (origin === 'null' && !cfg.isProduction) return callback(null, true); // local file:// testing

      const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
      const isCodespaces = /^https:\/\/[a-z0-9-]+-\d+\.app\.github\.dev$/i.test(origin);
      const isExplicitlyAllowed = cfg.allowedOrigins.includes(origin);

      if ((!cfg.isProduction && (isLocal || isCodespaces)) || isExplicitlyAllowed) {
        return callback(null, true);
      }

      return callback(new AppError(`CORS policy blocked origin: ${origin}`, {
        statusCode: 403,
        code: 'CORS_FORBIDDEN'
      }));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);

  app.get('/', (req, res) => {
    res.json({
      success: true,
      message: 'Thinkonic Ping Senior Care Backend API — Phase 1',
      healthEndpoint: '/api/health'
    });
  });

  app.use('/api', apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
