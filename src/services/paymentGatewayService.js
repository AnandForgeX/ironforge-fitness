const crypto = require('crypto');

/**
 * Payment Gateway Architecture Layer
 *
 * Production integration points for Stripe and Razorpay.
 * IMPORTANT: Never fakes payment success when a live gateway is unconfigured.
 * When no real gateway credentials are present, checkout logs a PENDING
 * payment record awaiting gateway verification or admin desk confirmation.
 */
class PaymentGatewayService {
  constructor() {
    this.defaultGateway = process.env.PAYMENT_GATEWAY || 'auto';
  }

  isStripeConfigured() {
    return Boolean(
      process.env.STRIPE_SECRET_KEY &&
      !process.env.STRIPE_SECRET_KEY.includes('placeholder') &&
      process.env.STRIPE_SECRET_KEY.startsWith('sk_')
    );
  }

  isRazorpayConfigured() {
    return Boolean(
      process.env.RAZORPAY_KEY_SECRET &&
      !process.env.RAZORPAY_KEY_SECRET.includes('placeholder') &&
      process.env.RAZORPAY_KEY_ID &&
      !process.env.RAZORPAY_KEY_ID.includes('placeholder')
    );
  }

  hasLiveGateway() {
    return this.isStripeConfigured() || this.isRazorpayConfigured();
  }

  getConfig() {
    const stripeEnabled = this.isStripeConfigured();
    const razorpayEnabled = this.isRazorpayConfigured();
    const liveMode = stripeEnabled || razorpayEnabled;

    return {
      currency: 'INR',
      currencySymbol: '₹',
      liveMode,
      mode: liveMode
        ? (razorpayEnabled ? 'razorpay' : 'stripe')
        : 'pending_verification',
      supportedMethods: ['upi', 'card', 'bank_transfer', 'cash'],
      notice: liveMode
        ? 'Live INR payment gateway connected.'
        : 'Online payment gateway (Razorpay / Stripe) is awaiting live API credentials. Submissions are logged as Pending Payment Verification in INR (₹) and never marked paid automatically.',
      gateways: {
        stripe: {
          enabled: stripeEnabled,
          label: 'Stripe Checkout'
        },
        razorpay: {
          enabled: razorpayEnabled,
          label: 'Razorpay Payments'
        },
        desk_verification: {
          enabled: true,
          label: 'Club Desk / Manual Verification'
        }
      }
    };
  }

  generateTransactionId(prefix = 'IFG') {
    const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `${prefix}-${Date.now().toString().slice(-6)}-${rand}`;
  }

  async processPayment({ amount, method = 'card', gateway = null, metadata = {} }) {
    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount < 0) {
      throw new Error('Invalid payment amount.');
    }

    const verifiedByAdmin = Boolean(metadata.verifiedByAdmin);
    const markPending = Boolean(metadata.markPending);
    const activeGateway = gateway || (this.isStripeConfigured() ? 'stripe' : this.isRazorpayConfigured() ? 'razorpay' : 'pending_verification');

    // Only mark as 'completed' when explicitly verified by an admin recording a received payment
    // (e.g., cash/card at the front desk) OR once a real Stripe/Razorpay webhook confirms settlement.
    // Self-service online checkouts without a live gateway remain 'pending'.
    let status = 'pending';
    let requiresVerification = true;
    let verificationMessage =
      'Your membership order and invoice have been logged in INR (₹) with status PENDING. No payment has been deducted because a live payment gateway (Razorpay / Stripe) is not yet connected. Complete UPI / cash / card payment at the club desk or wait for online gateway confirmation.';

    if (verifiedByAdmin && !markPending) {
      status = 'completed';
      requiresVerification = false;
      verificationMessage = 'Payment recorded and verified by club administration.';
    } else if (this.hasLiveGateway() && !markPending && (activeGateway === 'stripe' || activeGateway === 'razorpay')) {
      // Production integration hook: create Stripe Checkout Session / PaymentIntent
      // or Razorpay Order here and return checkoutUrl/orderId, keeping status 'pending'
      // until the signed webhook confirms payment.
      status = 'pending';
      requiresVerification = true;
      verificationMessage = `Checkout initialized via ${activeGateway}. Awaiting webhook confirmation before activating membership.`;
    }

    const prefix = activeGateway === 'stripe' ? 'STR' : activeGateway === 'razorpay' ? 'RZP' : 'IFG';

    return {
      recorded: true,
      transactionId: this.generateTransactionId(prefix),
      gateway: activeGateway,
      method,
      amount: numericAmount,
      status,
      requiresVerification,
      message: verificationMessage,
      processedAt: new Date().toISOString().slice(0, 19).replace('T', ' ')
    };
  }
}

module.exports = new PaymentGatewayService();
