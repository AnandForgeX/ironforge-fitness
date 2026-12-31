const db = require('../config/db');
const { validateCoupon } = require('../services/couponService');
const paymentGateway = require('../services/paymentGatewayService');
const { parseFacilities, todayISO, isValidEmail } = require('../utils/validators');

async function getSettingsMap() {
  const rows = await db.query('SELECT setting_key, setting_value FROM website_settings');
  const map = {};
  for (const r of rows) {
    map[r.setting_key] = r.setting_value;
  }
  return map;
}

async function getHomeData(req, res, next) {
  try {
    const today = todayISO();
    const [
      settings,
      plansRaw,
      trainers,
      programs,
      coupons,
      activeMemberRow,
      totalMemberRow,
      trainerCountRow,
      programCountRow
    ] = await Promise.all([
      getSettingsMap(),
      db.query('SELECT * FROM membership_plans WHERE is_active = 1 ORDER BY sort_order ASC, duration_days ASC, monthly_price ASC'),
      db.query('SELECT * FROM trainers WHERE is_active = 1 ORDER BY id ASC'),
      db.query(
        `SELECT wp.*, t.full_name AS trainer_name, t.specialization AS trainer_specialization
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
        [today]
      ),
      db.queryOne("SELECT COUNT(*) AS cnt FROM members WHERE status = 'active'"),
      db.queryOne('SELECT COUNT(*) AS cnt FROM members'),
      db.queryOne('SELECT COUNT(*) AS cnt FROM trainers WHERE is_active = 1'),
      db.queryOne('SELECT COUNT(*) AS cnt FROM workout_programs WHERE is_active = 1')
    ]);

    const plans = plansRaw.map(p => ({
      ...p,
      facilities: parseFacilities(p.facilities)
    }));

    const foundedYear = Number(settings.founded_year || 2016);
    const yearsOfExcellence = Math.max(1, new Date().getFullYear() - foundedYear);

    return res.json({
      settings,
      stats: {
        activeMembers: Number(activeMemberRow ? activeMemberRow.cnt : 0),
        totalMembers: Number(totalMemberRow ? totalMemberRow.cnt : 0),
        certifiedTrainers: Number(trainerCountRow ? trainerCountRow.cnt : 0),
        trainingPrograms: Number(programCountRow ? programCountRow.cnt : 0),
        yearsOfExcellence
      },
      paymentConfig: paymentGateway.getConfig(),
      plans,
      trainers,
      programs,
      coupons
    });
  } catch (err) {
    return next(err);
  }
}

async function getPlans(req, res, next) {
  try {
    const rows = await db.query(
      'SELECT * FROM membership_plans WHERE is_active = 1 ORDER BY sort_order ASC, duration_days ASC, monthly_price ASC'
    );
    const plans = rows.map(p => ({ ...p, facilities: parseFacilities(p.facilities) }));
    return res.json({ plans, paymentConfig: paymentGateway.getConfig() });
  } catch (err) {
    return next(err);
  }
}

async function getTrainers(req, res, next) {
  try {
    const trainers = await db.query('SELECT * FROM trainers WHERE is_active = 1 ORDER BY id ASC');
    return res.json({ trainers });
  } catch (err) {
    return next(err);
  }
}

async function getPrograms(req, res, next) {
  try {
    const programs = await db.query(
      `SELECT wp.*, t.full_name AS trainer_name, t.specialization AS trainer_specialization, t.photo_url AS trainer_photo
       FROM workout_programs wp
       LEFT JOIN trainers t ON wp.trainer_id = t.id
       WHERE wp.is_active = 1
       ORDER BY wp.id ASC`
    );
    return res.json({ programs });
  } catch (err) {
    return next(err);
  }
}

async function getPublicCoupons(req, res, next) {
  try {
    const today = todayISO();
    const coupons = await db.query(
      `SELECT id, code, description, discount_type, discount_value, min_purchase_amount, expiry_date
       FROM coupons
       WHERE is_active = 1 AND is_public = 1 AND expiry_date >= ?
       ORDER BY id ASC`,
      [today]
    );
    return res.json({ coupons });
  } catch (err) {
    return next(err);
  }
}

async function checkCoupon(req, res, next) {
  try {
    const { code, plan_id, amount } = req.body;
    let purchaseAmount = Number(amount || 0);

    if (plan_id) {
      const plan = await db.queryOne('SELECT monthly_price FROM membership_plans WHERE id = ? AND is_active = 1', [plan_id]);
      if (!plan) {
        return res.status(404).json({ valid: false, message: 'Selected plan not found.' });
      }
      purchaseAmount = Number(plan.monthly_price);
    }

    const result = await validateCoupon({ code, purchaseAmount });
    if (!result.valid) {
      return res.status(400).json(result);
    }

    return res.json({
      valid: true,
      code: result.coupon.code,
      discount_type: result.coupon.discount_type,
      discount_value: result.coupon.discount_value,
      original_amount: purchaseAmount,
      discount_amount: result.discountAmount,
      final_amount: result.finalAmount,
      message: result.message
    });
  } catch (err) {
    return next(err);
  }
}

async function submitEnquiry(req, res, next) {
  try {
    const { full_name, email, phone, subject, message } = req.body;
    if (!full_name || String(full_name).trim().length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!subject || !message || String(message).trim().length < 8) {
      return res.status(400).json({ error: 'Please enter a subject and a message (at least 8 characters).' });
    }

    const resDb = await db.query(
      `INSERT INTO enquiries (full_name, email, phone, subject, message, status)
       VALUES (?, ?, ?, ?, ?, 'new')`,
      [
        String(full_name).trim(),
        String(email).trim().toLowerCase(),
        phone ? String(phone).trim() : null,
        String(subject).trim(),
        String(message).trim()
      ]
    );

    return res.status(201).json({
      id: resDb.insertId,
      message: 'Enquiry received. Our IronForge team will contact you shortly.'
    });
  } catch (err) {
    return next(err);
  }
}

async function getSettings(req, res, next) {
  try {
    const settings = await getSettingsMap();
    return res.json({ settings, paymentConfig: paymentGateway.getConfig() });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHomeData,
  getPlans,
  getTrainers,
  getPrograms,
  getPublicCoupons,
  checkCoupon,
  submitEnquiry,
  getSettings
};
