import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Tag, ShieldAlert, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, formatCurrency } from '../lib/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [plans, setPlans] = useState([]);
  const [paymentConfig, setPaymentConfig] = useState(null);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    gender: 'Prefer not to say',
    fitness_goal: 'Strength & Muscle Development',
    plan_id: params.get('plan') || '',
    payment_method: 'upi'
  });

  const [couponInput, setCouponInput] = useState((params.get('coupon') || '').toUpperCase());
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/public/plans')
      .then((res) => {
        const list = res.plans || [];
        setPlans(list);
        setPaymentConfig(res.paymentConfig || null);
        const paramPlan = params.get('plan');
        const initialPlanId = paramPlan && list.some((p) => String(p.id) === paramPlan)
          ? paramPlan
          : '';
        if (initialPlanId) {
          setForm((prev) => ({ ...prev, plan_id: initialPlanId }));
          const paramCoupon = params.get('coupon');
          if (paramCoupon) {
            validateCoupon(paramCoupon, initialPlanId);
          }
        }
      })
      .catch(() => {});
  }, []);

  const selectedPlan = plans.find((p) => String(p.id) === String(form.plan_id)) || null;

  const validateCoupon = async (codeArg = couponInput, planIdArg = form.plan_id) => {
    const code = String(codeArg || '').trim().toUpperCase();
    if (!code) {
      setCouponError('Enter a coupon code.');
      return;
    }
    if (!planIdArg) {
      setCouponError('Select a membership plan before applying a coupon.');
      return;
    }
    setCouponError('');
    try {
      const res = await api.post('/api/public/coupons/validate', {
        code,
        plan_id: Number(planIdArg)
      });
      setAppliedCoupon(res);
      toast.success(res.message);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    }
  };

  const handlePlanChange = (val) => {
    setForm((prev) => ({ ...prev, plan_id: val }));
    setCouponError('');
    if (!val) {
      setAppliedCoupon(null);
    } else if (appliedCoupon) {
      validateCoupon(appliedCoupon.code, val);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.full_name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        plan_id: form.plan_id ? Number(form.plan_id) : undefined,
        coupon_code: appliedCoupon?.code || undefined
      };
      const res = await register(payload);
      if (res.enrollment?.requiresVerification) {
        toast.warning(res.message);
      } else {
        toast.success(res.message);
      }
      navigate('/member');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const origPrice = Number(selectedPlan?.monthly_price || 0);
  const discPrice = appliedCoupon ? Number(appliedCoupon.discount_amount) : 0;
  const finalPrice = appliedCoupon ? Number(appliedCoupon.final_amount) : origPrice;

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Image Side */}
      <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-12 overflow-hidden bg-[#111111] border-r border-white/10">
        <img
          src="/images/program-strength.jpg"
          alt="Strength athlete"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/45 to-[#090909]/70" />

        <Link to="/" className="relative z-10 inline-flex items-center gap-3 w-fit">
          <div className="w-2 h-7 bg-[#FF5A1F]" />
          <span className="font-display font-extrabold text-2xl tracking-[0.06em]">IRONFORGE</span>
        </Link>

        <div className="relative z-10">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-4">
            New Member Enrollment
          </p>
          <h2 className="font-display font-extrabold uppercase text-5xl leading-[0.9] text-[#F5F5F5]">
            Built Through Discipline.
          </h2>
          <p className="mt-4 text-sm text-[#B0B0B0] leading-relaxed max-w-sm">
            Create your account now and optionally select a membership plan. You can upgrade, renew, or verify payment anytime from your Member Dashboard.
          </p>
        </div>
      </div>

      {/* Right Form Side */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#858585] hover:text-[#F5F5F5]">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
          <Link to="/login" className="text-xs uppercase tracking-[0.16em] text-[#FF5A1F] hover:text-[#F5F5F5]">
            Sign In Instead
          </Link>
        </div>

        <div className="max-w-xl w-full mx-auto">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-2">
            Join The Forge
          </p>
          <h1 className="font-display font-extrabold uppercase text-4xl sm:text-5xl text-[#F5F5F5] mb-8">
            Create Account
          </h1>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {error && (
              <div className="p-3.5 border border-red-500/40 bg-red-500/10 text-xs text-red-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="forge-label">Full Name *</label>
                <input
                  type="text"
                  required
                  className="forge-input"
                  placeholder="Kabir Malhotra"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
              <div>
                <label className="forge-label">Email Address *</label>
                <input
                  type="email"
                  required
                  className="forge-input"
                  placeholder="kabir@email.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="forge-label">Phone Number</label>
                <input
                  type="tel"
                  className="forge-input"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="forge-label">Password *</label>
                <input
                  type="password"
                  required
                  className="forge-input"
                  placeholder="Min 8 chars, upper, num, symbol"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="forge-label">Gender</label>
                <select
                  className="forge-input"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option>Prefer not to say</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Non-binary</option>
                </select>
              </div>
              <div>
                <label className="forge-label">Primary Goal</label>
                <input
                  type="text"
                  className="forge-input"
                  value={form.fitness_goal}
                  onChange={(e) => setForm({ ...form, fitness_goal: e.target.value })}
                />
              </div>
            </div>

            {/* Optional Plan Selection */}
            <div className="pt-5 border-t border-white/10">
              <label className="forge-label">Select Membership Plan (Optional)</label>
              <select
                className="forge-input"
                value={form.plan_id}
                onChange={(e) => handlePlanChange(e.target.value)}
              >
                <option value="">Create account only (decide plan later)</option>
                {plans.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name} — {formatCurrency(p.monthly_price)} ({p.duration_label})
                  </option>
                ))}
              </select>
            </div>

            {selectedPlan && (
              <div className="p-5 bg-[#111111] border border-white/15 space-y-4">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#666] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      className="forge-input pl-9 py-2.5 text-xs uppercase tracking-[0.12em]"
                      placeholder="Coupon Code (optional)"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => validateCoupon()}
                    className="px-5 py-2.5 bg-[#F5F5F5] hover:bg-[#FF5A1F] text-[#090909] text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </div>

                {couponError && <p className="text-xs text-red-400">{couponError}</p>}

                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs text-emerald-400 border border-emerald-500/30 bg-emerald-500/5 px-3 py-2">
                    <span>Code <strong>{appliedCoupon.code}</strong> applied (-{formatCurrency(discPrice)})</span>
                    <button type="button" onClick={() => { setAppliedCoupon(null); setCouponInput(''); }} className="cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-sm">
                  <span className="text-[#9A9A9A]">
                    {selectedPlan.name} ({selectedPlan.duration_label})
                  </span>
                  <div className="flex items-baseline gap-2.5">
                    {appliedCoupon && (
                      <span className="text-xs line-through text-[#666] tabular-nums">{formatCurrency(origPrice)}</span>
                    )}
                    <span className="font-display font-extrabold text-3xl text-[#F5F5F5] tabular-nums">
                      {formatCurrency(finalPrice)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="forge-label">Preferred Payment Method</label>
                  <select
                    className="forge-input py-2.5 text-xs"
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                  >
                    <option value="upi">UPI (GPay / PhonePe / Paytm)</option>
                    <option value="card">Card (Debit / Credit / Desk)</option>
                    <option value="bank_transfer">Bank Transfer (IMPS / NEFT)</option>
                    <option value="cash">Cash at Club Desk</option>
                  </select>
                </div>

                {!paymentConfig?.liveMode && (
                  <div className="flex items-start gap-2.5 text-[0.7rem] text-[#C8C8C8] border border-[#FF5A1F]/35 bg-[#FF5A1F]/5 p-3">
                    <ShieldAlert className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                    <span>
                      Your membership request will be logged as <strong>PENDING verification</strong>.
                      No online charge is processed until a live payment gateway is connected or payment is confirmed at the desk.
                    </span>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Creating Account...' : selectedPlan ? 'Create Account & Submit Membership Request' : 'Create Member Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <div className="h-6" />
      </div>
    </div>
  );
}
