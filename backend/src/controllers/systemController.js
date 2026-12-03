const { sendSuccess } = require('../utils/response');
const { inspectSupabaseDatabase } = require('../services/dbInspectService');

async function inspectDatabase(req, res, next) {
  try {
    const report = await inspectSupabaseDatabase();
    return sendSuccess(res, {
      message: 'Read-only Supabase PostgreSQL database inspection completed.',
      data: report
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  inspectDatabase
};
