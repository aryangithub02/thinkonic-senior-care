function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const actor = req.user ? `${req.user.role}:${req.user.email || req.user.authUserId}` : 'public';
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms) [${actor}]`
    );
  });
  next();
}

module.exports = requestLogger;
