const db = require('../config/db');

async function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    return res.redirect('/login?redirect=' + encodeURIComponent(req.originalUrl));
  }

  try {
    const user = await db.queryOne(
      'SELECT id, full_name, email, role, is_active FROM users WHERE id = ?',
      [req.session.user.id]
    );
    if (!user || !user.is_active) {
      req.session.destroy(() => {});
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({ error: 'Account inactive or no longer exists.' });
      }
      return res.redirect('/login');
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      return res.redirect('/login');
    }
    if (req.user.role !== role) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(403).json({
          error: `Access denied. ${role.toUpperCase()} privileges required.`
        });
      }
      return res.redirect(req.user.role === 'admin' ? '/admin' : '/member');
    }
    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole
};
