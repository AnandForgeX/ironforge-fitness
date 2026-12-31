const session = require('express-session');
const db = require('../config/db');

class DatabaseSessionStore extends session.Store {
  constructor(options = {}) {
    super();
    this.ttlMs = options.ttlMs || 1000 * 60 * 60 * 24 * 7; // 7 days
    this.cleanupTimer = setInterval(() => {
      this.cleanup().catch(() => {});
    }, 1000 * 60 * 30);
    if (this.cleanupTimer.unref) this.cleanupTimer.unref();
  }

  async cleanup() {
    await db.query('DELETE FROM sessions WHERE expires_at < ?', [Date.now()]);
  }

  get(sid, callback) {
    db.queryOne('SELECT data, expires_at FROM sessions WHERE sid = ?', [sid])
      .then(row => {
        if (!row) return callback(null, null);
        if (Number(row.expires_at) < Date.now()) {
          return this.destroy(sid, () => callback(null, null));
        }
        try {
          const parsed = JSON.parse(row.data);
          return callback(null, parsed);
        } catch (err) {
          return callback(err);
        }
      })
      .catch(err => callback(err));
  }

  set(sid, sess, callback) {
    const expiresAt = sess.cookie && sess.cookie.expires
      ? new Date(sess.cookie.expires).getTime()
      : Date.now() + this.ttlMs;
    const payload = JSON.stringify(sess);

    db.queryOne('SELECT sid FROM sessions WHERE sid = ?', [sid])
      .then(existing => {
        if (existing) {
          return db.query('UPDATE sessions SET data = ?, expires_at = ? WHERE sid = ?', [payload, expiresAt, sid]);
        }
        return db.query('INSERT INTO sessions (sid, data, expires_at) VALUES (?, ?, ?)', [sid, payload, expiresAt]);
      })
      .then(() => callback && callback(null))
      .catch(err => callback && callback(err));
  }

  destroy(sid, callback) {
    db.query('DELETE FROM sessions WHERE sid = ?', [sid])
      .then(() => callback && callback(null))
      .catch(err => callback && callback(err));
  }

  touch(sid, sess, callback) {
    const expiresAt = sess.cookie && sess.cookie.expires
      ? new Date(sess.cookie.expires).getTime()
      : Date.now() + this.ttlMs;
    db.query('UPDATE sessions SET expires_at = ? WHERE sid = ?', [expiresAt, sid])
      .then(() => callback && callback(null))
      .catch(err => callback && callback(err));
  }
}

module.exports = DatabaseSessionStore;
