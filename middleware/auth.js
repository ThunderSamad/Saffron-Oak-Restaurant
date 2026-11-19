const jwt = require('jsonwebtoken');
exports.auth = (req, res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  try { req.user = jwt.verify(t, process.env.JWT_SECRET); next(); } catch { res.status(401).json({ error: 'Please log in' }); }
};
exports.optionalAuth = (req, res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (t) { try { req.user = jwt.verify(t, process.env.JWT_SECRET); } catch { /* continue as guest */ } }
  next();
};
exports.admin = (req, res, next) => req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Admin only' });
