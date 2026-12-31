const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../config/db');
const { isValidEmail, validatePasswordStrength, todayISO, nowDateTimeISO } = require('../utils/validators');
const { enrollOrRenewMembership } = require('../services/membershipService');

async function register(req, res, next) {
  try {
    const {
      full_name,
      email,
      password,
      phone,
      gender,
      fitness_goal,
      plan_id,
      coupon_code,
      payment_method
    } = req.body;

    if (!full_name || String(full_name).trim().length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      return res.status(400).json({ error: pwdCheck.message });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await db.queryOne('SELECT id FROM users WHERE LOWER(email) = ?', [cleanEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await db.transaction(async tx => {
      const userRes = await tx.query(
        `INSERT INTO users (full_name, email, password_hash, role, phone, is_active)
         VALUES (?, ?, ?, 'member', ?, 1)`,
        [String(full_name).trim(), cleanEmail, passwordHash, phone ? String(phone).trim() : null]
      );

      const userId = userRes.insertId;
      const memberCode = `IF-2026-${String(1000 + userId)}`;
      const memRes = await tx.query(
        `INSERT INTO members (user_id, member_code, phone, gender, fitness_goal, joined_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          memberCode,
          phone ? String(phone).trim() : null,
          gender || null,
          fitness_goal || 'General Strength & Conditioning',
          todayISO(),
          plan_id ? 'inactive' : 'inactive'
        ]
      );

      return {
        userId,
        memberId: memRes.insertId,
        memberCode,
        full_name: String(full_name).trim(),
        email: cleanEmail,
        role: 'member'
      };
    });

    let enrollment = null;
    if (plan_id) {
      try {
        enrollment = await enrollOrRenewMembership({
          memberId: created.memberId,
          planId: Number(plan_id),
          couponCode: coupon_code || '',
          paymentMethod: payment_method || 'card',
          verifiedByAdmin: false,
          notes: 'New member registration checkout'
        });
      } catch (enrollErr) {
        req.session.user = {
          id: created.userId,
          full_name: created.full_name,
          email: created.email,
          role: 'member'
        };
        return res.status(201).json({
          message: 'Account created, but membership order could not be logged: ' + enrollErr.message,
          user: req.session.user,
          checkoutError: enrollErr.message
        });
      }
    }

    req.session.user = {
      id: created.userId,
      full_name: created.full_name,
      email: created.email,
      role: 'member'
    };

    return res.status(201).json({
      message: enrollment && enrollment.requiresVerification
        ? 'Account created. Your membership request is logged as PENDING payment verification.'
        : 'Welcome to IRONFORGE FITNESS. Your account is ready.',
      user: req.session.user,
      enrollment
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await db.queryOne('SELECT * FROM users WHERE LOWER(email) = ?', [cleanEmail]);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Your account has been deactivated. Contact gym support.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    req.session.user = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role
    };

    return res.json({
      message: 'Login successful.',
      user: req.session.user,
      redirectTo: user.role === 'admin' ? '/admin' : '/member'
    });
  } catch (err) {
    return next(err);
  }
}

function logout(req, res) {
  if (!req.session) {
    return res.json({ message: 'Logged out.' });
  }
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ error: 'Could not destroy session.' });
    }
    res.clearCookie('ironforge.sid');
    return res.json({ message: 'Logged out successfully.' });
  });
}

async function me(req, res, next) {
  try {
    if (!req.session || !req.session.user) {
      return res.json({ authenticated: false, user: null });
    }

    const user = await db.queryOne(
      'SELECT id, full_name, email, role, phone, avatar_url, is_active, created_at FROM users WHERE id = ?',
      [req.session.user.id]
    );

    if (!user || !user.is_active) {
      return res.json({ authenticated: false, user: null });
    }

    let member = null;
    if (user.role === 'member') {
      member = await db.queryOne('SELECT * FROM members WHERE user_id = ?', [user.id]);
    }

    return res.json({
      authenticated: true,
      user,
      member
    });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await db.queryOne('SELECT id, email, full_name FROM users WHERE LOWER(email) = ?', [cleanEmail]);

    if (!user) {
      // Do not leak email existence in production messaging, still return clean response
      return res.json({
        message: 'If an account matches that email, password reset instructions have been issued.'
      });
    }

    const token = crypto.randomBytes(24).toString('hex');
    const expires = new Date(Date.now() + 1000 * 60 * 30)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');

    await db.query(
      'INSERT INTO password_resets (user_id, token, expires_at, used) VALUES (?, ?, ?, 0)',
      [user.id, token, expires]
    );

    return res.json({
      message: 'Password reset token generated. Use the token below within 30 minutes to set a new password.',
      demoResetToken: token
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, new_password } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'Reset token is required.' });
    }

    const pwdCheck = validatePasswordStrength(new_password);
    if (!pwdCheck.valid) {
      return res.status(400).json({ error: pwdCheck.message });
    }

    const record = await db.queryOne(
      'SELECT * FROM password_resets WHERE token = ? AND used = 0',
      [String(token).trim()]
    );

    if (!record) {
      return res.status(400).json({ error: 'Invalid or already used reset token.' });
    }

    if (String(record.expires_at) < nowDateTimeISO()) {
      return res.status(400).json({ error: 'Reset token has expired. Please request a new one.' });
    }

    const hash = await bcrypt.hash(new_password, 10);
    await db.transaction(async tx => {
      await tx.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, record.user_id]);
      await tx.query('UPDATE password_resets SET used = 1 WHERE id = ?', [record.id]);
    });

    return res.json({ message: 'Password reset successfully. You may now sign in.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  me,
  forgotPassword,
  resetPassword
};
