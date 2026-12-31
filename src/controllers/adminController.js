const bcrypt = require('bcryptjs');
const db = require('../config/db');
const {
  isValidEmail,
  validatePasswordStrength,
  todayISO,
  nowDateTimeISO,
  addDaysToDate,
  calculateDaysRemaining,
  parseFacilities
} = require('../utils/validators');
const { enrollOrRenewMembership, syncExpiredMemberships } = require('../services/membershipService');
const paymentGateway = require('../services/paymentGatewayService');
const {
  getMissedGymOverview,
  runMissedGymAlerts,
  triggerMissedAlertForMember
} = require('../services/missedGymService');

function buildLast6MonthsBuckets() {
  const buckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7); // YYYY-MM
    const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    buckets.push({ key, label, value: 0 });
  }
  return buckets;
}

// ============================================================================
// 1. DASHBOARD OVERVIEW & REPORTS
// ============================================================================
async function getOverview(req, res, next) {
  try {
    await syncExpiredMemberships();

    const today = todayISO();
    const currentMonthPrefix = today.slice(0, 7);
    const thirtyDaysAgo = addDaysToDate(today, -30);

    const [
      totalMembersRow,
      activeMembersRow,
      expiredMembershipsRow,
      pendingPaymentsRow,
      newRegRow,
      completedPayments,
      allMembers,
      planPopularity,
      couponStats,
      recentPayments,
      recentEnquiries
    ] = await Promise.all([
      db.queryOne('SELECT COUNT(*) AS cnt FROM members'),
      db.queryOne("SELECT COUNT(*) AS cnt FROM members WHERE status = 'active'"),
      db.queryOne("SELECT COUNT(*) AS cnt FROM members WHERE status = 'expired'"),
      db.queryOne("SELECT COUNT(*) AS cnt, COALESCE(SUM(final_amount), 0) AS total FROM payments WHERE status = 'pending'"),
      db.queryOne('SELECT COUNT(*) AS cnt FROM members WHERE joined_at >= ?', [thirtyDaysAgo]),
      db.query("SELECT final_amount, paid_at FROM payments WHERE status = 'completed'"),
      db.query('SELECT joined_at, status FROM members'),
      db.query(
        `SELECT p.name, COUNT(ms.id) AS total_count, COALESCE(SUM(pay.final_amount), 0) AS revenue
         FROM membership_plans p
         LEFT JOIN memberships ms ON ms.plan_id = p.id
         LEFT JOIN payments pay ON pay.membership_id = ms.id AND pay.status = 'completed'
         GROUP BY p.id, p.name
         ORDER BY total_count DESC`
      ),
      db.query(
        `SELECT c.code, c.discount_type, c.discount_value, c.usage_count, c.is_active,
                COALESCE(SUM(cu.discount_applied), 0) AS total_discounted
         FROM coupons c
         LEFT JOIN coupon_usage cu ON cu.coupon_id = c.id
         GROUP BY c.id, c.code, c.discount_type, c.discount_value, c.usage_count, c.is_active
         ORDER BY c.usage_count DESC`
      ),
      db.query(
        `SELECT pay.*, u.full_name AS member_name, m.member_code, p.name AS plan_name
         FROM payments pay
         JOIN members m ON pay.member_id = m.id
         JOIN users u ON m.user_id = u.id
         JOIN membership_plans p ON pay.plan_id = p.id
         ORDER BY pay.paid_at DESC LIMIT 6`
      ),
      db.query('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 5')
    ]);

    let monthlyRevenue = 0;
    let totalRevenue = 0;
    const revBuckets = buildLast6MonthsBuckets();
    const revMap = Object.fromEntries(revBuckets.map(b => [b.key, b]));

    for (const pay of completedPayments) {
      const amt = Number(pay.final_amount || 0);
      totalRevenue += amt;
      const monthKey = String(pay.paid_at || '').slice(0, 7);
      if (monthKey === currentMonthPrefix) {
        monthlyRevenue += amt;
      }
      if (revMap[monthKey]) {
        revMap[monthKey].value = Number((revMap[monthKey].value + amt).toFixed(2));
      }
    }

    const growthBuckets = buildLast6MonthsBuckets();
    const growthMap = Object.fromEntries(growthBuckets.map(b => [b.key, b]));
    let inactiveCount = 0;
    for (const m of allMembers) {
      const mKey = String(m.joined_at || '').slice(0, 7);
      if (growthMap[mKey]) growthMap[mKey].value += 1;
      if (m.status === 'inactive' || m.status === 'suspended') inactiveCount += 1;
    }

    return res.json({
      kpis: {
        totalMembers: Number(totalMembersRow.cnt || 0),
        activeMembers: Number(activeMembersRow.cnt || 0),
        expiredMemberships: Number(expiredMembershipsRow.cnt || 0),
        inactiveMembers: inactiveCount,
        monthlyRevenue: Number(monthlyRevenue.toFixed(2)),
        totalRevenue: Number(totalRevenue.toFixed(2)),
        pendingPaymentsCount: Number(pendingPaymentsRow.cnt || 0),
        pendingPaymentsAmount: Number(Number(pendingPaymentsRow.total || 0).toFixed(2)),
        newRegistrations: Number(newRegRow.cnt || 0)
      },
      charts: {
        monthlyRevenue: revBuckets,
        membershipGrowth: growthBuckets,
        statusBreakdown: {
          active: Number(activeMembersRow.cnt || 0),
          expired: Number(expiredMembershipsRow.cnt || 0),
          inactive: inactiveCount
        },
        popularPlans: planPopularity,
        couponStats
      },
      recentPayments,
      recentEnquiries
    });
  } catch (err) {
    return next(err);
  }
}

async function getReports(req, res, next) {
  return getOverview(req, res, next);
}

// ============================================================================
// 2. MEMBER MANAGEMENT
// ============================================================================
async function listMembers(req, res, next) {
  try {
    await syncExpiredMemberships();

    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const planId = req.query.plan_id ? Number(req.query.plan_id) : null;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));

    const rows = await db.query(
      `SELECT m.*, u.full_name, u.email, u.is_active AS user_active,
              t.full_name AS trainer_name
       FROM members m
       JOIN users u ON m.user_id = u.id
       LEFT JOIN trainers t ON m.assigned_trainer_id = t.id
       ORDER BY m.id DESC`
    );

    const memberships = await db.query(
      `SELECT ms.*, p.name AS plan_name, p.monthly_price
       FROM memberships ms
       JOIN membership_plans p ON ms.plan_id = p.id
       ORDER BY ms.id DESC`
    );

    const latestMsByMember = {};
    for (const ms of memberships) {
      if (!latestMsByMember[ms.member_id]) {
        latestMsByMember[ms.member_id] = ms;
      }
    }

    let enriched = rows.map(m => {
      const ms = latestMsByMember[m.id] || null;
      return {
        ...m,
        current_plan_id: ms ? ms.plan_id : null,
        current_plan_name: ms ? ms.plan_name : 'No Plan',
        membership_id: ms ? ms.id : null,
        membership_status: ms ? ms.status : 'none',
        start_date: ms ? ms.start_date : null,
        expiry_date: ms ? ms.expiry_date : null,
        days_remaining: ms ? Math.max(0, calculateDaysRemaining(ms.expiry_date)) : 0
      };
    });

    if (search) {
      enriched = enriched.filter(m =>
        m.full_name.toLowerCase().includes(search) ||
        m.email.toLowerCase().includes(search) ||
        m.member_code.toLowerCase().includes(search) ||
        (m.phone || '').toLowerCase().includes(search)
      );
    }

    if (status && status !== 'all') {
      enriched = enriched.filter(m => m.status === status);
    }

    if (planId) {
      enriched = enriched.filter(m => Number(m.current_plan_id) === planId);
    }

    const total = enriched.length;
    const offset = (page - 1) * limit;
    const paginated = enriched.slice(offset, offset + limit);

    return res.json({
      members: paginated,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function getMemberDetail(req, res, next) {
  try {
    const memberId = Number(req.params.id);
    const member = await db.queryOne(
      `SELECT m.*, u.full_name, u.email, u.is_active AS user_active,
              t.full_name AS trainer_name, t.specialization AS trainer_specialization
       FROM members m
       JOIN users u ON m.user_id = u.id
       LEFT JOIN trainers t ON m.assigned_trainer_id = t.id
       WHERE m.id = ?`,
      [memberId]
    );

    if (!member) {
      return res.status(404).json({ error: 'Member not found.' });
    }

    const [memberships, payments, attendance] = await Promise.all([
      db.query(
        `SELECT ms.*, p.name AS plan_name, p.monthly_price, p.duration_label
         FROM memberships ms
         JOIN membership_plans p ON ms.plan_id = p.id
         WHERE ms.member_id = ?
         ORDER BY ms.id DESC`,
        [memberId]
      ),
      db.query(
        `SELECT pay.*, p.name AS plan_name, c.code AS coupon_code
         FROM payments pay
         JOIN membership_plans p ON pay.plan_id = p.id
         LEFT JOIN coupons c ON pay.coupon_id = c.id
         WHERE pay.member_id = ?
         ORDER BY pay.paid_at DESC`,
        [memberId]
      ),
      db.query(
        'SELECT * FROM attendance WHERE member_id = ? ORDER BY check_in_time DESC LIMIT 15',
        [memberId]
      )
    ]);

    return res.json({ member, memberships, payments, attendance });
  } catch (err) {
    return next(err);
  }
}

async function createMember(req, res, next) {
  try {
    const {
      full_name,
      email,
      password,
      phone,
      gender,
      date_of_birth,
      address,
      emergency_contact,
      fitness_goal,
      assigned_trainer_id,
      plan_id,
      coupon_code,
      payment_method,
      status
    } = req.body;

    if (!full_name || String(full_name).trim().length < 2) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email is required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await db.queryOne('SELECT id FROM users WHERE LOWER(email) = ?', [cleanEmail]);
    if (existing) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const rawPwd = password || 'Member@1234';
    const pwdCheck = validatePasswordStrength(rawPwd);
    if (!pwdCheck.valid) {
      return res.status(400).json({ error: pwdCheck.message });
    }

    const hash = await bcrypt.hash(rawPwd, 10);

    const created = await db.transaction(async tx => {
      const userRes = await tx.query(
        `INSERT INTO users (full_name, email, password_hash, role, phone, is_active)
         VALUES (?, ?, ?, 'member', ?, 1)`,
        [String(full_name).trim(), cleanEmail, hash, phone || null]
      );
      const userId = userRes.insertId;
      const memberCode = `IF-2026-${String(1000 + userId)}`;

      const memRes = await tx.query(
        `INSERT INTO members (user_id, member_code, phone, gender, date_of_birth, address, emergency_contact, fitness_goal, assigned_trainer_id, joined_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          memberCode,
          phone || null,
          gender || null,
          date_of_birth || null,
          address || null,
          emergency_contact || null,
          fitness_goal || null,
          assigned_trainer_id ? Number(assigned_trainer_id) : null,
          todayISO(),
          status || (plan_id ? 'active' : 'inactive')
        ]
      );
      return { userId, memberId: memRes.insertId, memberCode };
    });

    if (plan_id) {
      await enrollOrRenewMembership({
        memberId: created.memberId,
        planId: Number(plan_id),
        couponCode: coupon_code || '',
        paymentMethod: payment_method || 'cash',
        verifiedByAdmin: true,
        notes: 'Created by Admin'
      });
    }

    return res.status(201).json({
      message: 'Member created successfully.',
      memberId: created.memberId,
      memberCode: created.memberCode
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    return next(err);
  }
}

async function updateMember(req, res, next) {
  try {
    const memberId = Number(req.params.id);
    const member = await db.queryOne('SELECT * FROM members WHERE id = ?', [memberId]);
    if (!member) return res.status(404).json({ error: 'Member not found.' });

    const {
      full_name,
      email,
      phone,
      gender,
      date_of_birth,
      address,
      emergency_contact,
      fitness_goal,
      assigned_trainer_id,
      status
    } = req.body;

    if (email) {
      const cleanEmail = String(email).trim().toLowerCase();
      const dup = await db.queryOne('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?', [cleanEmail, member.user_id]);
      if (dup) return res.status(409).json({ error: 'Email already used by another account.' });
    }

    await db.transaction(async tx => {
      await tx.query(
        'UPDATE users SET full_name = COALESCE(?, full_name), email = COALESCE(?, email), phone = ? WHERE id = ?',
        [
          full_name ? String(full_name).trim() : null,
          email ? String(email).trim().toLowerCase() : null,
          phone !== undefined ? phone : member.phone,
          member.user_id
        ]
      );
      await tx.query(
        `UPDATE members
         SET phone = ?, gender = ?, date_of_birth = ?, address = ?, emergency_contact = ?, fitness_goal = ?, assigned_trainer_id = ?, status = ?
         WHERE id = ?`,
        [
          phone !== undefined ? phone : member.phone,
          gender !== undefined ? gender : member.gender,
          date_of_birth !== undefined ? (date_of_birth || null) : member.date_of_birth,
          address !== undefined ? address : member.address,
          emergency_contact !== undefined ? emergency_contact : member.emergency_contact,
          fitness_goal !== undefined ? fitness_goal : member.fitness_goal,
          assigned_trainer_id !== undefined ? (assigned_trainer_id ? Number(assigned_trainer_id) : null) : member.assigned_trainer_id,
          status || member.status,
          memberId
        ]
      );
    });

    return res.json({ message: 'Member updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function deleteMember(req, res, next) {
  try {
    const memberId = Number(req.params.id);
    const member = await db.queryOne('SELECT user_id FROM members WHERE id = ?', [memberId]);
    if (!member) return res.status(404).json({ error: 'Member not found.' });

    await db.query('DELETE FROM users WHERE id = ?', [member.user_id]);
    return res.json({ message: 'Member deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function toggleMemberStatus(req, res, next) {
  try {
    const memberId = Number(req.params.id);
    const { status } = req.body;
    const validStatuses = ['active', 'inactive', 'expired', 'suspended'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const member = await db.queryOne('SELECT id FROM members WHERE id = ?', [memberId]);
    if (!member) return res.status(404).json({ error: 'Member not found.' });

    await db.transaction(async tx => {
      await tx.query('UPDATE members SET status = ? WHERE id = ?', [status, memberId]);
      const latestMs = await tx.queryOne('SELECT id FROM memberships WHERE member_id = ? ORDER BY id DESC LIMIT 1', [memberId]);
      if (latestMs) {
        const msStatus = status === 'active' ? 'active' : status === 'expired' ? 'expired' : 'cancelled';
        await tx.query('UPDATE memberships SET status = ? WHERE id = ?', [msStatus, latestMs.id]);
      }
    });

    return res.json({ message: `Member status set to ${status}.` });
  } catch (err) {
    return next(err);
  }
}

async function extendMembership(req, res, next) {
  try {
    const memberId = Number(req.params.id);
    const { extend_days, new_expiry_date, plan_id } = req.body;

    const member = await db.queryOne('SELECT id FROM members WHERE id = ?', [memberId]);
    if (!member) return res.status(404).json({ error: 'Member not found.' });

    const latestMs = await db.queryOne(
      'SELECT * FROM memberships WHERE member_id = ? ORDER BY id DESC LIMIT 1',
      [memberId]
    );

    if (!latestMs && !plan_id) {
      return res.status(400).json({ error: 'Member has no existing membership. Select a plan to assign first.' });
    }

    if (!latestMs && plan_id) {
      const result = await enrollOrRenewMembership({
        memberId,
        planId: Number(plan_id),
        paymentMethod: 'cash',
        verifiedByAdmin: true,
        notes: 'Admin membership activation'
      });
      return res.json({ message: 'Membership assigned & activated.', result });
    }

    let computedExpiry = latestMs.expiry_date;
    if (new_expiry_date) {
      computedExpiry = String(new_expiry_date).slice(0, 10);
    } else {
      const days = Number(extend_days || 30);
      const base = latestMs.expiry_date >= todayISO() ? latestMs.expiry_date : todayISO();
      computedExpiry = addDaysToDate(base, days);
    }

    await db.transaction(async tx => {
      await tx.query(
        "UPDATE memberships SET expiry_date = ?, status = 'active' WHERE id = ?",
        [computedExpiry, latestMs.id]
      );
      await tx.query("UPDATE members SET status = 'active' WHERE id = ?", [memberId]);
    });

    return res.json({
      message: `Membership extended through ${computedExpiry}.`,
      expiry_date: computedExpiry
    });
  } catch (err) {
    return next(err);
  }
}

async function assignTrainer(req, res, next) {
  try {
    const memberId = Number(req.params.id);
    const { trainer_id } = req.body;
    await db.query('UPDATE members SET assigned_trainer_id = ? WHERE id = ?', [
      trainer_id ? Number(trainer_id) : null,
      memberId
    ]);
    return res.json({ message: 'Trainer assignment updated.' });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// 3. MEMBERSHIP PLANS MANAGEMENT
// ============================================================================
async function listPlans(req, res, next) {
  try {
    const rows = await db.query('SELECT * FROM membership_plans ORDER BY sort_order ASC, id ASC');
    const plans = rows.map(p => ({ ...p, facilities: parseFacilities(p.facilities) }));
    return res.json({ plans });
  } catch (err) {
    return next(err);
  }
}

async function createPlan(req, res, next) {
  try {
    const { name, tagline, monthly_price, duration_days, duration_label, facilities, personal_training, gym_access, is_featured, is_active } = req.body;
    if (!name || monthly_price === undefined) {
      return res.status(400).json({ error: 'Plan name and monthly price are required.' });
    }

    const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString().slice(-4);
    const facilitiesJson = JSON.stringify(parseFacilities(facilities));

    const resDb = await db.query(
      `INSERT INTO membership_plans (name, slug, tagline, monthly_price, duration_days, duration_label, facilities, personal_training, gym_access, is_featured, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 10)`,
      [
        String(name).trim(),
        slug,
        tagline || '',
        Number(monthly_price),
        Number(duration_days || 30),
        duration_label || `${duration_days || 30} Days`,
        facilitiesJson,
        personal_training || 'Pay-per-session',
        gym_access || 'Standard Hours',
        is_featured ? 1 : 0,
        is_active !== undefined ? (is_active ? 1 : 0) : 1
      ]
    );

    return res.status(201).json({ id: resDb.insertId, message: 'Membership plan created.' });
  } catch (err) {
    return next(err);
  }
}

async function updatePlan(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM membership_plans WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Plan not found.' });

    const { name, tagline, monthly_price, duration_days, duration_label, facilities, personal_training, gym_access, is_featured, is_active } = req.body;
    const facilitiesJson = facilities !== undefined ? JSON.stringify(parseFacilities(facilities)) : existing.facilities;

    await db.query(
      `UPDATE membership_plans
       SET name = ?, tagline = ?, monthly_price = ?, duration_days = ?, duration_label = ?,
           facilities = ?, personal_training = ?, gym_access = ?, is_featured = ?, is_active = ?
       WHERE id = ?`,
      [
        name ? String(name).trim() : existing.name,
        tagline !== undefined ? tagline : existing.tagline,
        monthly_price !== undefined ? Number(monthly_price) : existing.monthly_price,
        duration_days !== undefined ? Number(duration_days) : existing.duration_days,
        duration_label !== undefined ? duration_label : existing.duration_label,
        facilitiesJson,
        personal_training !== undefined ? personal_training : existing.personal_training,
        gym_access !== undefined ? gym_access : existing.gym_access,
        is_featured !== undefined ? (is_featured ? 1 : 0) : existing.is_featured,
        is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
        id
      ]
    );

    return res.json({ message: 'Membership plan updated.' });
  } catch (err) {
    return next(err);
  }
}

async function deletePlan(req, res, next) {
  try {
    const id = Number(req.params.id);
    const inUse = await db.queryOne('SELECT COUNT(*) AS cnt FROM memberships WHERE plan_id = ?', [id]);
    if (inUse && Number(inUse.cnt) > 0) {
      return res.status(400).json({ error: 'Cannot delete a plan linked to existing memberships. Deactivate it instead.' });
    }
    await db.query('DELETE FROM membership_plans WHERE id = ?', [id]);
    return res.json({ message: 'Membership plan deleted.' });
  } catch (err) {
    return next(err);
  }
}

async function togglePlan(req, res, next) {
  try {
    const id = Number(req.params.id);
    const plan = await db.queryOne('SELECT is_active FROM membership_plans WHERE id = ?', [id]);
    if (!plan) return res.status(404).json({ error: 'Plan not found.' });
    const nextVal = plan.is_active ? 0 : 1;
    await db.query('UPDATE membership_plans SET is_active = ? WHERE id = ?', [nextVal, id]);
    return res.json({ message: `Plan ${nextVal ? 'activated' : 'deactivated'}.`, is_active: nextVal });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// 4. PAYMENTS MANAGEMENT
// ============================================================================
async function listPayments(req, res, next) {
  try {
    const status = String(req.query.status || '').trim().toLowerCase();
    const search = String(req.query.search || '').trim().toLowerCase();

    let rows = await db.query(
      `SELECT pay.*, u.full_name AS member_name, u.email AS member_email, m.member_code,
              p.name AS plan_name, c.code AS coupon_code
       FROM payments pay
       JOIN members m ON pay.member_id = m.id
       JOIN users u ON m.user_id = u.id
       JOIN membership_plans p ON pay.plan_id = p.id
       LEFT JOIN coupons c ON pay.coupon_id = c.id
       ORDER BY pay.paid_at DESC`
    );

    if (status && status !== 'all') {
      rows = rows.filter(r => r.status === status);
    }
    if (search) {
      rows = rows.filter(r =>
        r.transaction_id.toLowerCase().includes(search) ||
        r.member_name.toLowerCase().includes(search) ||
        r.member_code.toLowerCase().includes(search) ||
        r.plan_name.toLowerCase().includes(search)
      );
    }

    return res.json({ payments: rows, gatewayConfig: paymentGateway.getConfig() });
  } catch (err) {
    return next(err);
  }
}

async function createPayment(req, res, next) {
  try {
    const { member_id, plan_id, coupon_code, payment_method, mark_pending, notes } = req.body;
    if (!member_id || !plan_id) {
      return res.status(400).json({ error: 'Member and Plan are required.' });
    }
    const result = await enrollOrRenewMembership({
      memberId: Number(member_id),
      planId: Number(plan_id),
      couponCode: coupon_code || '',
      paymentMethod: payment_method || 'card',
      markPending: Boolean(mark_pending),
      verifiedByAdmin: !mark_pending,
      notes: notes || 'Recorded via Admin Panel'
    });
    return res.status(201).json({ message: 'Payment & membership recorded.', result });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    return next(err);
  }
}

async function updatePaymentStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;
    if (!['completed', 'pending', 'failed', 'refunded'].includes(status)) {
      return res.status(400).json({ error: 'Invalid payment status.' });
    }

    const pay = await db.queryOne('SELECT * FROM payments WHERE id = ?', [id]);
    if (!pay) return res.status(404).json({ error: 'Payment not found.' });

    await db.transaction(async tx => {
      await tx.query('UPDATE payments SET status = ? WHERE id = ?', [status, id]);
      if (status === 'completed' && pay.membership_id) {
        await tx.query("UPDATE memberships SET status = 'active' WHERE id = ?", [pay.membership_id]);
        await tx.query("UPDATE members SET status = 'active' WHERE id = ?", [pay.member_id]);
      } else if ((status === 'failed' || status === 'refunded') && pay.membership_id) {
        await tx.query("UPDATE memberships SET status = 'cancelled' WHERE id = ?", [pay.membership_id]);
      } else if (status === 'pending' && pay.membership_id) {
        await tx.query("UPDATE memberships SET status = 'pending' WHERE id = ?", [pay.membership_id]);
      }
    });

    return res.json({ message: `Payment marked as ${status}.` });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// 5. COUPONS MANAGEMENT
// ============================================================================
async function listCoupons(req, res, next) {
  try {
    const coupons = await db.query('SELECT * FROM coupons ORDER BY id DESC');
    return res.json({ coupons });
  } catch (err) {
    return next(err);
  }
}

async function createCoupon(req, res, next) {
  try {
    const {
      code,
      description,
      discount_type,
      discount_value,
      min_purchase_amount,
      max_usage_limit,
      expiry_date,
      is_active,
      is_public
    } = req.body;

    if (!code || !discount_value || !expiry_date) {
      return res.status(400).json({ error: 'Coupon code, discount value, and expiry date are required.' });
    }

    const cleanCode = String(code).trim().toUpperCase();
    const dup = await db.queryOne('SELECT id FROM coupons WHERE UPPER(code) = ?', [cleanCode]);
    if (dup) return res.status(409).json({ error: 'Coupon code already exists.' });

    const resDb = await db.query(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_purchase_amount, max_usage_limit, usage_count, expiry_date, is_active, is_public)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      [
        cleanCode,
        description || '',
        discount_type === 'fixed' ? 'fixed' : 'percentage',
        Number(discount_value),
        Number(min_purchase_amount || 0),
        max_usage_limit ? Number(max_usage_limit) : null,
        String(expiry_date).slice(0, 10),
        is_active !== undefined ? (is_active ? 1 : 0) : 1,
        is_public !== undefined ? (is_public ? 1 : 0) : 1
      ]
    );

    return res.status(201).json({ id: resDb.insertId, message: 'Coupon created successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function updateCoupon(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM coupons WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Coupon not found.' });

    const { code, description, discount_type, discount_value, min_purchase_amount, max_usage_limit, expiry_date, is_active, is_public } = req.body;
    const cleanCode = code ? String(code).trim().toUpperCase() : existing.code;

    await db.query(
      `UPDATE coupons
       SET code = ?, description = ?, discount_type = ?, discount_value = ?,
           min_purchase_amount = ?, max_usage_limit = ?, expiry_date = ?, is_active = ?, is_public = ?
       WHERE id = ?`,
      [
        cleanCode,
        description !== undefined ? description : existing.description,
        discount_type || existing.discount_type,
        discount_value !== undefined ? Number(discount_value) : existing.discount_value,
        min_purchase_amount !== undefined ? Number(min_purchase_amount) : existing.min_purchase_amount,
        max_usage_limit !== undefined ? (max_usage_limit ? Number(max_usage_limit) : null) : existing.max_usage_limit,
        expiry_date ? String(expiry_date).slice(0, 10) : existing.expiry_date,
        is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
        is_public !== undefined ? (is_public ? 1 : 0) : existing.is_public,
        id
      ]
    );

    return res.json({ message: 'Coupon updated.' });
  } catch (err) {
    return next(err);
  }
}

async function deleteCoupon(req, res, next) {
  try {
    await db.query('DELETE FROM coupons WHERE id = ?', [Number(req.params.id)]);
    return res.json({ message: 'Coupon deleted.' });
  } catch (err) {
    return next(err);
  }
}

async function toggleCoupon(req, res, next) {
  try {
    const id = Number(req.params.id);
    const c = await db.queryOne('SELECT is_active FROM coupons WHERE id = ?', [id]);
    if (!c) return res.status(404).json({ error: 'Coupon not found.' });
    const nextVal = c.is_active ? 0 : 1;
    await db.query('UPDATE coupons SET is_active = ? WHERE id = ?', [nextVal, id]);
    return res.json({ message: `Coupon ${nextVal ? 'enabled' : 'disabled'}.`, is_active: nextVal });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// 6. TRAINERS MANAGEMENT
// ============================================================================
async function listTrainers(req, res, next) {
  try {
    const trainers = await db.query(
      `SELECT t.*, COUNT(m.id) AS assigned_members_count
       FROM trainers t
       LEFT JOIN members m ON m.assigned_trainer_id = t.id
       GROUP BY t.id
       ORDER BY t.id DESC`
    );
    return res.json({ trainers });
  } catch (err) {
    return next(err);
  }
}

async function createTrainer(req, res, next) {
  try {
    const { full_name, email, phone, specialization, experience_years, certifications, bio, photo_url, instagram_handle, availability } = req.body;
    if (!full_name || !email || !specialization) {
      return res.status(400).json({ error: 'Trainer name, email, and specialization are required.' });
    }
    const dup = await db.queryOne('SELECT id FROM trainers WHERE LOWER(email) = ?', [String(email).trim().toLowerCase()]);
    if (dup) return res.status(409).json({ error: 'A trainer with this email already exists.' });

    const resDb = await db.query(
      `INSERT INTO trainers (full_name, email, phone, specialization, experience_years, certifications, bio, photo_url, instagram_handle, availability, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        String(full_name).trim(),
        String(email).trim().toLowerCase(),
        phone || '',
        String(specialization).trim(),
        Number(experience_years || 1),
        certifications || '',
        bio || '',
        photo_url || '/images/trainer-marcus.jpg',
        instagram_handle || '',
        availability || 'Mon - Sat, 6:00 AM - 8:00 PM'
      ]
    );
    return res.status(201).json({ id: resDb.insertId, message: 'Trainer added successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function updateTrainer(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM trainers WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Trainer not found.' });

    const { full_name, email, phone, specialization, experience_years, certifications, bio, photo_url, instagram_handle, availability, is_active } = req.body;
    await db.query(
      `UPDATE trainers
       SET full_name = ?, email = ?, phone = ?, specialization = ?, experience_years = ?,
           certifications = ?, bio = ?, photo_url = ?, instagram_handle = ?, availability = ?, is_active = ?
       WHERE id = ?`,
      [
        full_name ? String(full_name).trim() : existing.full_name,
        email ? String(email).trim().toLowerCase() : existing.email,
        phone !== undefined ? phone : existing.phone,
        specialization || existing.specialization,
        experience_years !== undefined ? Number(experience_years) : existing.experience_years,
        certifications !== undefined ? certifications : existing.certifications,
        bio !== undefined ? bio : existing.bio,
        photo_url !== undefined ? photo_url : existing.photo_url,
        instagram_handle !== undefined ? instagram_handle : existing.instagram_handle,
        availability !== undefined ? availability : existing.availability,
        is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
        id
      ]
    );
    return res.json({ message: 'Trainer updated.' });
  } catch (err) {
    return next(err);
  }
}

async function deleteTrainer(req, res, next) {
  try {
    await db.query('DELETE FROM trainers WHERE id = ?', [Number(req.params.id)]);
    return res.json({ message: 'Trainer deleted.' });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// 7. WORKOUT PROGRAMS MANAGEMENT
// ============================================================================
async function listPrograms(req, res, next) {
  try {
    const programs = await db.query(
      `SELECT wp.*, t.full_name AS trainer_name
       FROM workout_programs wp
       LEFT JOIN trainers t ON wp.trainer_id = t.id
       ORDER BY wp.id DESC`
    );
    return res.json({ programs });
  } catch (err) {
    return next(err);
  }
}

async function createProgram(req, res, next) {
  try {
    const { title, category, difficulty, duration_minutes, schedule_days, schedule_time, trainer_id, max_capacity, description, image_url } = req.body;
    if (!title || !category || !schedule_days || !schedule_time) {
      return res.status(400).json({ error: 'Title, category, schedule days, and time are required.' });
    }
    const resDb = await db.query(
      `INSERT INTO workout_programs (title, category, difficulty, duration_minutes, schedule_days, schedule_time, trainer_id, max_capacity, description, image_url, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        String(title).trim(),
        String(category).trim(),
        difficulty || 'All Levels',
        Number(duration_minutes || 60),
        schedule_days,
        schedule_time,
        trainer_id ? Number(trainer_id) : null,
        Number(max_capacity || 20),
        description || '',
        image_url || '/images/facility-training.jpg'
      ]
    );
    return res.status(201).json({ id: resDb.insertId, message: 'Workout program created.' });
  } catch (err) {
    return next(err);
  }
}

async function updateProgram(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM workout_programs WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Program not found.' });

    const { title, category, difficulty, duration_minutes, schedule_days, schedule_time, trainer_id, max_capacity, description, image_url, is_active } = req.body;
    await db.query(
      `UPDATE workout_programs
       SET title = ?, category = ?, difficulty = ?, duration_minutes = ?, schedule_days = ?,
           schedule_time = ?, trainer_id = ?, max_capacity = ?, description = ?, image_url = ?, is_active = ?
       WHERE id = ?`,
      [
        title || existing.title,
        category || existing.category,
        difficulty || existing.difficulty,
        duration_minutes !== undefined ? Number(duration_minutes) : existing.duration_minutes,
        schedule_days || existing.schedule_days,
        schedule_time || existing.schedule_time,
        trainer_id !== undefined ? (trainer_id ? Number(trainer_id) : null) : existing.trainer_id,
        max_capacity !== undefined ? Number(max_capacity) : existing.max_capacity,
        description !== undefined ? description : existing.description,
        image_url !== undefined ? image_url : existing.image_url,
        is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
        id
      ]
    );
    return res.json({ message: 'Workout program updated.' });
  } catch (err) {
    return next(err);
  }
}

async function deleteProgram(req, res, next) {
  try {
    await db.query('DELETE FROM workout_programs WHERE id = ?', [Number(req.params.id)]);
    return res.json({ message: 'Workout program deleted.' });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// 8. ATTENDANCE MANAGEMENT
// ============================================================================
async function listAttendance(req, res, next) {
  try {
    const date = req.query.date ? String(req.query.date).slice(0, 10) : '';
    const search = String(req.query.search || '').trim().toLowerCase();

    let rows = await db.query(
      `SELECT a.*, u.full_name AS member_name, m.member_code, m.status AS member_status
       FROM attendance a
       JOIN members m ON a.member_id = m.id
       JOIN users u ON m.user_id = u.id
       ORDER BY a.check_in_time DESC`
    );

    if (date) {
      rows = rows.filter(r => String(r.attendance_date).slice(0, 10) === date);
    }
    if (search) {
      rows = rows.filter(r =>
        r.member_name.toLowerCase().includes(search) ||
        r.member_code.toLowerCase().includes(search) ||
        (r.notes || '').toLowerCase().includes(search)
      );
    }

    return res.json({ attendance: rows });
  } catch (err) {
    return next(err);
  }
}

async function checkInMember(req, res, next) {
  try {
    const { member_id, notes } = req.body;
    if (!member_id) return res.status(400).json({ error: 'Please select a member.' });

    const member = await db.queryOne('SELECT id, status FROM members WHERE id = ?', [Number(member_id)]);
    if (!member) return res.status(404).json({ error: 'Member not found.' });

    const today = todayISO();
    const nowStr = nowDateTimeISO();

    const resDb = await db.query(
      `INSERT INTO attendance (member_id, attendance_date, check_in_time, notes, recorded_by)
       VALUES (?, ?, ?, ?, ?)`,
      [member.id, today, nowStr, notes || 'Front Desk Check-in', req.user.id]
    );

    return res.status(201).json({ id: resDb.insertId, message: 'Member checked in.' });
  } catch (err) {
    return next(err);
  }
}

async function checkOutMember(req, res, next) {
  try {
    const id = Number(req.params.id);
    await db.query('UPDATE attendance SET check_out_time = ? WHERE id = ?', [nowDateTimeISO(), id]);
    return res.json({ message: 'Check-out recorded.' });
  } catch (err) {
    return next(err);
  }
}

async function deleteAttendance(req, res, next) {
  try {
    await db.query('DELETE FROM attendance WHERE id = ?', [Number(req.params.id)]);
    return res.json({ message: 'Attendance record removed.' });
  } catch (err) {
    return next(err);
  }
}

async function getAttendanceReport(req, res, next) {
  try {
    const fromDate = req.query.from ? String(req.query.from).slice(0, 10) : addDaysToDate(todayISO(), -30);
    const toDate = req.query.to ? String(req.query.to).slice(0, 10) : todayISO();

    const rows = await db.query(
      `SELECT a.*, u.full_name AS member_name, m.member_code
       FROM attendance a
       JOIN members m ON a.member_id = m.id
       JOIN users u ON m.user_id = u.id
       WHERE a.attendance_date >= ? AND a.attendance_date <= ?
       ORDER BY a.attendance_date DESC, a.check_in_time DESC`,
      [fromDate, toDate]
    );

    const byDate = {};
    const byMember = {};
    for (const r of rows) {
      const d = String(r.attendance_date).slice(0, 10);
      byDate[d] = (byDate[d] || 0) + 1;
      if (!byMember[r.member_id]) {
        byMember[r.member_id] = { member_name: r.member_name, member_code: r.member_code, visits: 0 };
      }
      byMember[r.member_id].visits += 1;
    }

    const dailySummary = Object.entries(byDate)
      .map(([date, visits]) => ({ date, visits }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const topMembers = Object.values(byMember).sort((a, b) => b.visits - a.visits);

    return res.json({
      fromDate,
      toDate,
      totalVisits: rows.length,
      uniqueMembers: topMembers.length,
      dailySummary,
      topMembers,
      records: rows
    });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// 9. ENQUIRIES MANAGEMENT
// ============================================================================
async function listEnquiries(req, res, next) {
  try {
    const status = String(req.query.status || '').trim().toLowerCase();
    let enquiries = await db.query('SELECT * FROM enquiries ORDER BY created_at DESC');
    if (status && status !== 'all') {
      enquiries = enquiries.filter(e => e.status === status);
    }
    return res.json({ enquiries });
  } catch (err) {
    return next(err);
  }
}

async function updateEnquiry(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status, admin_notes } = req.body;
    const existing = await db.queryOne('SELECT * FROM enquiries WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Enquiry not found.' });

    await db.query(
      'UPDATE enquiries SET status = ?, admin_notes = ? WHERE id = ?',
      [status || existing.status, admin_notes !== undefined ? admin_notes : existing.admin_notes, id]
    );
    return res.json({ message: 'Enquiry updated.' });
  } catch (err) {
    return next(err);
  }
}

async function deleteEnquiry(req, res, next) {
  try {
    await db.query('DELETE FROM enquiries WHERE id = ?', [Number(req.params.id)]);
    return res.json({ message: 'Enquiry deleted.' });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// 10. WEBSITE SETTINGS
// ============================================================================
async function getSettings(req, res, next) {
  try {
    const rows = await db.query('SELECT setting_key, setting_value FROM website_settings');
    const settings = {};
    for (const r of rows) settings[r.setting_key] = r.setting_value;
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const updates = req.body;
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({ error: 'Invalid settings payload.' });
    }

    await db.transaction(async tx => {
      for (const [k, v] of Object.entries(updates)) {
        const key = String(k).trim();
        const val = String(v ?? '').trim();
        const existing = await tx.queryOne('SELECT setting_key FROM website_settings WHERE setting_key = ?', [key]);
        if (existing) {
          await tx.query('UPDATE website_settings SET setting_value = ? WHERE setting_key = ?', [val, key]);
        } else {
          await tx.query('INSERT INTO website_settings (setting_key, setting_value) VALUES (?, ?)', [key, val]);
        }
      }
    });

    return res.json({ message: 'Website settings saved successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function getMissedGym(req, res, next) {
  try {
    const date = req.query.date ? String(req.query.date).slice(0, 10) : todayISO();
    const overview = await getMissedGymOverview(date);
    return res.json(overview);
  } catch (err) {
    return next(err);
  }
}

async function sendMissedGymAlerts(req, res, next) {
  try {
    const date = req.body?.date ? String(req.body.date).slice(0, 10) : todayISO();
    const summary = await runMissedGymAlerts(date);
    const msg = summary.processed === 0
      ? `No unalerted absent members for ${date}.`
      : summary.sentCount > 0
      ? `Sent ${summary.sentCount} missed-gym email alert(s) for ${date}.`
      : `Logged ${summary.loggedCount} missed-gym day(s) & email alert(s) for ${date} (configure SMTP in .env for live inbox delivery).`;
    return res.json({ message: msg, ...summary });
  } catch (err) {
    return next(err);
  }
}

async function sendSingleMissedGymAlert(req, res, next) {
  try {
    const memberId = Number(req.params.memberId);
    const date = req.body?.date ? String(req.body.date).slice(0, 10) : todayISO();
    const result = await triggerMissedAlertForMember(memberId, date);
    if (result.skipped) {
      return res.json({ message: result.reason, skipped: true, result });
    }
    const msg = result.emailStatus === 'sent'
      ? `Missed-gym email sent to ${result.email} (Total missed: ${result.totalMissed}).`
      : result.emailStatus === 'failed'
      ? `Missed day logged, but email failed: ${result.error}`
      : `Missed day logged for ${result.memberName} (Total missed: ${result.totalMissed}). Set SMTP in .env to deliver live email.`;
    return res.json({ message: msg, result });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    return next(err);
  }
}

module.exports = {
  getOverview,
  getReports,
  listMembers,
  getMemberDetail,
  createMember,
  updateMember,
  deleteMember,
  toggleMemberStatus,
  extendMembership,
  assignTrainer,
  listPlans,
  createPlan,
  updatePlan,
  deletePlan,
  togglePlan,
  listPayments,
  createPayment,
  updatePaymentStatus,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  toggleCoupon,
  listTrainers,
  createTrainer,
  updateTrainer,
  deleteTrainer,
  listPrograms,
  createProgram,
  updateProgram,
  deleteProgram,
  listAttendance,
  checkInMember,
  checkOutMember,
  deleteAttendance,
  getAttendanceReport,
  getMissedGym,
  sendMissedGymAlerts,
  sendSingleMissedGymAlert,
  listEnquiries,
  updateEnquiry,
  deleteEnquiry,
  getSettings,
  updateSettings
};
