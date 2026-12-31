const db = require('../config/db');
const { todayISO } = require('../utils/validators');

function formatINR(value) {
  const num = Number(value || 0);
  const hasDecimals = Math.abs(num % 1) > 0.004;
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  })}`;
}

async function validateCoupon({ code, purchaseAmount, tx = null }) {
  const runner = tx || db;
  const cleanCode = String(code || '').trim().toUpperCase();
  const amount = Number(purchaseAmount || 0);

  if (!cleanCode) {
    return { valid: false, message: 'Coupon code is required.' };
  }

  const coupon = await runner.queryOne(
    'SELECT * FROM coupons WHERE UPPER(code) = ?',
    [cleanCode]
  );

  if (!coupon) {
    return { valid: false, message: 'Invalid coupon code.' };
  }

  if (!coupon.is_active) {
    return { valid: false, message: 'This coupon is currently disabled.' };
  }

  const today = todayISO();
  if (coupon.expiry_date && String(coupon.expiry_date).slice(0, 10) < today) {
    return { valid: false, message: `Coupon expired on ${String(coupon.expiry_date).slice(0, 10)}.` };
  }

  if (coupon.max_usage_limit !== null && coupon.max_usage_limit !== undefined && Number(coupon.usage_count) >= Number(coupon.max_usage_limit)) {
    return { valid: false, message: 'This coupon has reached its maximum usage limit.' };
  }

  const minPurchase = Number(coupon.min_purchase_amount || 0);
  if (amount < minPurchase) {
    return {
      valid: false,
      message: `Minimum purchase of ${formatINR(minPurchase)} required for this coupon.`
    };
  }

  let discountAmount = 0;
  if (coupon.discount_type === 'percentage') {
    discountAmount = (amount * Number(coupon.discount_value)) / 100;
  } else {
    discountAmount = Number(coupon.discount_value);
  }

  discountAmount = Number(Math.min(amount, Math.max(0, discountAmount)).toFixed(2));
  const finalAmount = Number(Math.max(0, amount - discountAmount).toFixed(2));

  return {
    valid: true,
    coupon,
    discountAmount,
    finalAmount,
    message: `Coupon ${coupon.code} applied! You save ${formatINR(discountAmount)}.`
  };
}

module.exports = { validateCoupon };
