const { getHealthReport } = require('../services/healthService');
const { sendSuccess } = require('../utils/response');

async function getHealth(req, res, next) {
  try {
    const report = await getHealthReport({ includeEnvDetails: false });
    const statusCode = report.database.connected ? 200 : 503;
    return res.status(statusCode).json({
      success: report.database.connected,
      message: report.database.connected
        ? 'Backend server and Supabase PostgreSQL connection are healthy.'
        : 'Backend server is running, but Supabase database connection check failed.',
      data: report
    });
  } catch (err) {
    return next(err);
  }
}

async function getDetailedHealth(req, res, next) {
  try {
    const report = await getHealthReport({ includeEnvDetails: true });
    return sendSuccess(res, {
      statusCode: report.database.connected ? 200 : 503,
      message: 'Detailed system and database health report.',
      data: report
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHealth,
  getDetailedHealth
};
