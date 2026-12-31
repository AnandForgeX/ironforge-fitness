const db = require('../config/db');
const { validateCoupon } = require('./couponService');
const paymentGateway = require('./paymentGatewayService');
const { todayISO, addDaysToDate, nowDateTimeISO } = require('../utils/validators');

async function enrollOrRenewMembership({
  memberId,
  planId,
  couponCode = '',
  paymentMethod = 'card',
  gateway = null,
  markPending = false,
  verifiedByAdmin = false,
  notes = 'Membership purchase'
}) {
  return db.transaction(async tx => {
    const member = await tx.queryOne('SELECT * FROM members WHERE id = ?', [memberId]);
    if (!member) {
      const err = new Error('Member profile not found.');
      err.statusCode = 404;
      throw err;
    }

    const plan = await tx.queryOne('SELECT * FROM membership_plans WHERE id = ? AND is_active = 1', [planId]);
    if (!plan) {
      const err = new Error('Selected membership plan is unavailable.');
      err.statusCode = 404;
      throw err;
    }

    const originalAmount = Number(plan.monthly_price);
    let discountAmount = 0;
    let finalAmount = originalAmount;
    let appliedCoupon = null;

    if (couponCode && couponCode.trim()) {
      const couponCheck = await validateCoupon({
        code: couponCode,
        purchaseAmount: originalAmount,
        tx
      });
      if (!couponCheck.valid) {
        const err = new Error(couponCheck.message);
        err.statusCode = 400;
        throw err;
      }
      appliedCoupon = couponCheck.coupon;
      discountAmount = couponCheck.discountAmount;
      finalAmount = couponCheck.finalAmount;
    }

    const paymentResult = await paymentGateway.processPayment({
      amount: finalAmount,
      method: paymentMethod,
      gateway,
      metadata: { markPending, verifiedByAdmin, memberId, planId }
    });

    const today = todayISO();
    const latestActive = await tx.queryOne(
      `SELECT * FROM memberships
       WHERE member_id = ? AND status = 'active' AND expiry_date >= ?
       ORDER BY expiry_date DESC LIMIT 1`,
      [memberId, today]
    );

    let startDate = today;
    let expiryDate = addDaysToDate(today, plan.duration_days);

    if (paymentResult.status === 'completed') {
      if (latestActive && Number(latestActive.plan_id) === Number(planId)) {
        startDate = latestActive.start_date;
        expiryDate = addDaysToDate(latestActive.expiry_date, plan.duration_days);
        await tx.query("UPDATE memberships SET status = 'cancelled' WHERE id = ?", [latestActive.id]);
      } else if (latestActive) {
        await tx.query("UPDATE memberships SET status = 'cancelled' WHERE id = ?", [latestActive.id]);
      }
    }

    const membershipStatus = paymentResult.status === 'completed' ? 'active' : 'pending';
    const msRes = await tx.query(
      `INSERT INTO memberships (member_id, plan_id, start_date, expiry_date, status, auto_renew, notes)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [memberId, planId, startDate, expiryDate, membershipStatus, notes]
    );

    if (membershipStatus === 'active') {
      await tx.query("UPDATE members SET status = 'active' WHERE id = ?", [memberId]);
    }

    const payRes = await tx.query(
      `INSERT INTO payments (member_id, membership_id, plan_id, coupon_id, transaction_id, gateway, payment_method, original_amount, discount_amount, final_amount, status, paid_at, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        memberId,
        msRes.insertId,
        planId,
        appliedCoupon ? appliedCoupon.id : null,
        paymentResult.transactionId,
        paymentResult.gateway,
        paymentResult.method,
        originalAmount,
        discountAmount,
        finalAmount,
        paymentResult.status,
        nowDateTimeISO(),
        notes
      ]
    );

    if (appliedCoupon) {
      await tx.query(
        `INSERT INTO coupon_usage (coupon_id, member_id, payment_id, discount_applied)
         VALUES (?, ?, ?, ?)`,
        [appliedCoupon.id, memberId, payRes.insertId, discountAmount]
      );
      await tx.query(
        'UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?',
        [appliedCoupon.id]
      );
    }

    return {
      membershipId: msRes.insertId,
      paymentId: payRes.insertId,
      transactionId: paymentResult.transactionId,
      planName: plan.name,
      durationLabel: plan.duration_label,
      startDate,
      expiryDate,
      originalAmount,
      discountAmount,
      finalAmount,
      couponCode: appliedCoupon ? appliedCoupon.code : null,
      paymentStatus: paymentResult.status,
      membershipStatus,
      requiresVerification: paymentResult.requiresVerification,
      message: paymentResult.message
    };
  });
}

async function syncExpiredMemberships() {
  const today = todayISO();
  await db.query(
    "UPDATE memberships SET status = 'expired' WHERE status = 'active' AND expiry_date < ?",
    [today]
  );
  await db.query(
    `UPDATE members SET status = 'expired'
     WHERE status = 'active'
       AND id NOT IN (SELECT member_id FROM memberships WHERE status = 'active' AND expiry_date >= ?)
       AND id IN (SELECT member_id FROM memberships WHERE status IN ('active', 'expired'))`,
    [today]
  );
}

module.exports = {
  enrollOrRenewMembership,
  syncExpiredMemberships
};
