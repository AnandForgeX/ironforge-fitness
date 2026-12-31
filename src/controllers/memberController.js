const bcrypt = require('bcryptjs');
const db = require('../config/db');
const paymentGateway = require('../services/paymentGatewayService');
const {
  calculateDaysRemaining,
  parseFacilities,
  todayISO,
  validatePasswordStrength
} = require('../utils/validators');
const { enrollOrRenewMembership, syncExpiredMemberships } = require('../services/membershipService');
const { getMemberMissedCounts } = require('../services/missedGymService');

async function getDashboard(req, res, next) {
  try {
    await syncExpiredMemberships();

    const user = await db.queryOne(
      'SELECT id, full_name, email, role, phone, avatar_url, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    const member = await db.queryOne('SELECT * FROM members WHERE user_id = ?', [req.user.id]);
    if (!member) {
      return res.status(404).json({ error: 'Member profile not found.' });
    }

    const latestMembership = await db.queryOne(
      `SELECT m.*, p.name AS plan_name, p.monthly_price, p.duration_days, p.duration_label, p.facilities, p.personal_training, p.gym_access
       FROM memberships m
       JOIN membership_plans p ON m.plan_id = p.id
       WHERE m.member_id = ?
       ORDER BY CASE WHEN m.status = 'active' THEN 0 WHEN m.status = 'pending' THEN 1 ELSE 2 END, m.id DESC
       LIMIT 1`,
      [member.id]
    );

    let membershipInfo = null;
    if (latestMembership) {
      const daysRemaining = calculateDaysRemaining(latestMembership.expiry_date);
      membershipInfo = {
        ...latestMembership,
        facilities: parseFacilities(latestMembership.facilities),
        days_remaining: Math.max(0, daysRemaining),
        is_expired: daysRemaining < 0 || latestMembership.status === 'expired'
      };
    }

    let trainer = null;
    if (member.assigned_trainer_id) {
      trainer = await db.queryOne('SELECT * FROM trainers WHERE id = ?', [member.assigned_trainer_id]);
    }

    const [payments, programs, coupons, plansRaw, attendance, missedStats] = await Promise.all([
      db.query(
        `SELECT pay.*, p.name AS plan_name, p.duration_label, c.code AS coupon_code
         FROM payments pay
         JOIN membership_plans p ON pay.plan_id = p.id
         LEFT JOIN coupons c ON pay.coupon_id = c.id
         WHERE pay.member_id = ?
         ORDER BY pay.paid_at DESC`,
        [member.id]
      ),
      db.query(
        `SELECT wp.*, t.full_name AS trainer_name
         FROM workout_programs wp
         LEFT JOIN trainers t ON wp.trainer_id = t.id
         WHERE wp.is_active = 1
         ORDER BY wp.id ASC`
      ),
      db.query(
        `SELECT id, code, description, discount_type, discount_value, min_purchase_amount, expiry_date
         FROM coupons
         WHERE is_active = 1 AND is_public = 1 AND expiry_date >= ?
         ORDER BY discount_value DESC`,
        [todayISO()]
      ),
      db.query('SELECT * FROM membership_plans WHERE is_active = 1 ORDER BY sort_order ASC, duration_days ASC, monthly_price ASC'),
      db.query(
        'SELECT * FROM attendance WHERE member_id = ? ORDER BY check_in_time DESC LIMIT 50',
        [member.id]
      ),
      getMemberMissedCounts(member.id)
    ]);

    const plans = plansRaw.map(p => ({ ...p, facilities: parseFacilities(p.facilities) }));

    return res.json({
      user,
      member,
      membership: membershipInfo,
      trainer,
      payments,
      programs,
      coupons,
      plans,
      attendance,
      missedStats,
      paymentConfig: paymentGateway.getConfig()
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { full_name, phone, gender, date_of_birth, address, emergency_contact, fitness_goal } = req.body;
    if (!full_name || String(full_name).trim().length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }

    await db.transaction(async tx => {
      await tx.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [
        String(full_name).trim(),
        phone ? String(phone).trim() : null,
        req.user.id
      ]);

      await tx.query(
        `UPDATE members
         SET phone = ?, gender = ?, date_of_birth = ?, address = ?, emergency_contact = ?, fitness_goal = ?
         WHERE user_id = ?`,
        [
          phone ? String(phone).trim() : null,
          gender || null,
          date_of_birth || null,
          address ? String(address).trim() : null,
          emergency_contact ? String(emergency_contact).trim() : null,
          fitness_goal ? String(fitness_goal).trim() : null,
          req.user.id
        ]
      );
    });

    req.session.user.full_name = String(full_name).trim();
    return res.json({ message: 'Profile updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file to upload.' });
    }
    const avatarUrl = `/uploads/${req.file.filename}`;
    await db.query('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, req.user.id]);
    return res.json({ avatar_url: avatarUrl, message: 'Profile photo updated.' });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Current and new passwords are required.' });
    }

    const pwdCheck = validatePasswordStrength(new_password);
    if (!pwdCheck.valid) {
      return res.status(400).json({ error: pwdCheck.message });
    }

    const user = await db.queryOne('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    const valid = await bcrypt.compare(current_password, user.password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function checkoutMembership(req, res, next) {
  try {
    const { plan_id, coupon_code, payment_method } = req.body;
    if (!plan_id) {
      return res.status(400).json({ error: 'Please select a membership plan.' });
    }

    const member = await db.queryOne('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
    if (!member) {
      return res.status(404).json({ error: 'Member profile not found.' });
    }

    const result = await enrollOrRenewMembership({
      memberId: member.id,
      planId: Number(plan_id),
      couponCode: coupon_code || '',
      paymentMethod: payment_method || 'card',
      verifiedByAdmin: false,
      notes: 'Member portal membership request'
    });

    return res.status(201).json({
      message: result.message,
      result
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return next(err);
  }
}

module.exports = {
  getDashboard,
  updateProfile,
  uploadAvatar,
  changePassword,
  checkoutMembership
};
