import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Tag, ArrowUpRight, ShieldAlert, X } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { api, formatCurrency } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function PlansPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/api/public/plans'), api.get('/api/public/coupons')])
      .then(([planRes, couponRes]) => {
        const loadedPlans = planRes.plans || [];
        setPlans(loadedPlans);
        setPaymentConfig(planRes.paymentConfig || null);
        setCoupons(couponRes.coupons || []);
        const featured = loadedPlans.find((p) => p.is_featured) || loadedPlans[0];
        if (featured) setSelectedPlanId(featured.id);
      })
      .catch(() => toast.error('Unable to load membership plans.'))
      .finally(() => setLoading(false));
  }, []);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || null;

  const validateCode = async (codeToTest, planId = selectedPlanId) => {
    const code = String(codeToTest || '').trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    if (!planId) {
      setCouponError('Select a membership plan first.');
      return;
    }
    setValidatingCoupon(true);
    setCouponError('');
    try {
      const res = await api.post('/api/public/coupons/validate', { code, plan_id: planId });
      setAppliedCoupon(res);
      toast.success(res.message);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handlePlanSelect = (planId) => {
    setSelectedPlanId(planId);
    setCouponError('');
    if (appliedCoupon) {
      validateCode(appliedCoupon.code, planId);
    }
  };

  const handleProceed = () => {
    if (!selectedPlan) return;
    const params = new URLSearchParams({ plan: String(selectedPlan.id) });
    if (appliedCoupon?.code) params.set('coupon', appliedCoupon.code);
    if (user?.role === 'member') {
      navigate(`/member?tab=membership&${params.toString()}`);
    } else {
      navigate(`/register?${params.toString()}`);
    }
  };

  const originalPrice = Number(selectedPlan?.monthly_price || 0);
  const discountAmount = appliedCoupon ? Number(appliedCoupon.discount_amount || 0) : 0;
  const finalPrice = appliedCoupon ? Number(appliedCoupon.final_amount) : originalPrice;

  return (
    <PublicLayout>
      {/* Header */}
      <section className="pt-36 pb-16 lg:pt-44 lg:pb-24 bg-[#090909] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-[#FF5A1F] mb-5">
            Membership Architecture
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <h1 className="font-display font-extrabold uppercase text-5xl sm:text-7xl lg:text-[6rem] leading-[0.88]">
              Commit To
              <br />
              The Process<span className="text-[#FF5A1F]">.</span>
            </h1>
            <p className="text-[#9A9A9A] text-base max-w-md leading-relaxed">
              Four straightforward membership terms designed around consistency.
              Select a plan below to preview discounts and apply an active promotional code.
            </p>
          </div>
        </div>
      </section>

      {/* Payment Architecture Notice */}
      {paymentConfig && !paymentConfig.liveMode && (
        <div className="bg-[#151515] border-b border-white/10">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-4 flex items-start sm:items-center gap-3 text-xs text-[#C8C8C8]">
            <ShieldAlert className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong className="text-[#F5F5F5] uppercase tracking-wider">Payment Notice:</strong>{' '}
              {paymentConfig.notice}
            </span>
          </div>
        </div>
      )}

      {/* Plans Grid */}
      <section className="py-20 lg:py-28 bg-[#090909] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-white/10">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-[520px] bg-[#111111] animate-pulse border-r border-white/10" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-white/10">
              {plans.map((plan, idx) => {
                const isSelected = plan.id === selectedPlanId;
                const featured = Boolean(plan.is_featured);
                const monthlyEq = Math.round(Number(plan.monthly_price) / Math.max(1, plan.duration_days / 30));
                return (
                  <div
                    key={plan.id}
                    onClick={() => handlePlanSelect(plan.id)}
                    className={`flex flex-col p-8 lg:p-9 cursor-pointer transition-colors border-b lg:border-b-0 border-white/10 ${
                      idx < plans.length - 1 ? 'md:border-r' : ''
                    } ${
                      isSelected
                        ? 'bg-[#171717] border-t-2 border-t-[#FF5A1F]'
                        : featured
                        ? 'bg-[#131313] hover:bg-[#161616]'
                        : 'bg-[#0B0B0B] hover:bg-[#111111]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <span className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#858585]">
                        {plan.duration_label}
                      </span>
                      <div className="flex items-center gap-2">
                        {featured && (
                          <span className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-[#FF5A1F]">
                            Popular
                          </span>
                        )}
                        {isSelected && (
                          <span className="w-2 h-2 bg-[#FF5A1F]" />
                        )}
                      </div>
                    </div>

                    <h2 className="font-display font-bold uppercase text-3xl text-[#F5F5F5]">
                      {plan.name}
                    </h2>

                    <div className="mt-5 pb-6 border-b border-white/10">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display font-extrabold text-5xl tabular-nums text-[#F5F5F5]">
                          {formatCurrency(plan.monthly_price)}
                        </span>
                        <span className="text-xs text-[#858585] uppercase tracking-wider">
                          total
                        </span>
                      </div>
                      <p className="text-xs text-[#858585] mt-2 tabular-nums">
                        Approx. {formatCurrency(monthlyEq)} / month &bull; {plan.duration_days} days access
                      </p>
                    </div>

                    <p className="mt-5 text-sm text-[#A0A0A0] leading-relaxed">{plan.tagline}</p>

                    <div className="mt-6 pt-5 border-t border-white/10 space-y-2 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#777] uppercase tracking-wider">Access</span>
                        <span className="text-[#E0E0E0] text-right">{plan.gym_access}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#777] uppercase tracking-wider">Coaching</span>
                        <span className="text-[#E0E0E0] text-right">{plan.personal_training}</span>
                      </div>
                    </div>

                    <ul className="mt-6 space-y-3 flex-1">
                      {(plan.facilities || []).map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-sm text-[#D5D5D5]">
                          <Check className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlanSelect(plan.id);
                      }}
                      className={`mt-8 w-full py-3.5 text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FF5A1F] text-[#090909]'
                          : 'border border-white/25 text-[#F5F5F5] hover:border-[#FF5A1F] hover:text-[#FF5A1F]'
                      }`}
                    >
                      {isSelected ? 'Selected Plan' : `Select ${plan.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Coupon & Checkout Summary Bar */}
          {selectedPlan && (
            <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 border border-white/15 bg-[#111111]">
              {/* Coupon Input */}
              <div className="lg:col-span-7 p-8 sm:p-10 border-b lg:border-b-0 lg:border-r border-white/10">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#FF5A1F] mb-2">
                  Promotional Code
                </p>
                <h3 className="font-display font-bold uppercase text-3xl text-[#F5F5F5] mb-6">
                  Apply A Coupon To {selectedPlan.name}
                </h3>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-[#666] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="ENTER CODE (E.G. IRON20)"
                      className="forge-input pl-10 uppercase tracking-[0.12em]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => validateCode(couponInput)}
                    disabled={validatingCoupon}
                    className="px-7 py-3 bg-[#F5F5F5] hover:bg-[#FF5A1F] text-[#090909] text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {validatingCoupon ? 'Checking...' : 'Apply'}
                  </button>
                </div>

                {couponError && (
                  <p className="mt-3 text-xs text-red-400">{couponError}</p>
                )}

                {appliedCoupon && (
                  <div className="mt-4 flex items-center justify-between px-4 py-3 border border-emerald-500/40 bg-emerald-500/5 text-xs text-emerald-300">
                    <span>
                      <strong>{appliedCoupon.code}</strong> applied — saving {formatCurrency(appliedCoupon.discount_amount)}.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                      }}
                      className="text-[#858585] hover:text-[#F5F5F5] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {coupons.length > 0 && (
                  <div className="mt-7">
                    <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#777] mb-3">
                      Available Codes
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {coupons.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setCouponInput(c.code);
                            validateCode(c.code);
                          }}
                          className="px-3.5 py-2 border border-white/15 hover:border-[#FF5A1F] bg-[#0C0C0C] text-left transition-colors cursor-pointer"
                        >
                          <span className="text-xs font-bold tracking-[0.14em] text-[#F5F5F5] block">
                            {c.code}
                          </span>
                          <span className="text-[0.65rem] text-[#858585]">
                            {c.discount_type === 'percentage' ? `${c.discount_value}% off` : `${formatCurrency(c.discount_value)} off`}
                            {Number(c.min_purchase_amount) > 0 ? ` (min ${formatCurrency(c.min_purchase_amount)})` : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between bg-[#151515]">
                <div>
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#858585] mb-6">
                    Membership Summary
                  </p>
                  <div className="space-y-4 text-sm pb-6 border-b border-white/10">
                    <div className="flex justify-between">
                      <span className="text-[#9A9A9A]">Selected Plan</span>
                      <span className="font-semibold text-[#F5F5F5]">{selectedPlan.name} ({selectedPlan.duration_label})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9A9A9A]">Original Price</span>
                      <span className={`tabular-nums ${appliedCoupon ? 'line-through text-[#666]' : 'text-[#F5F5F5]'}`}>
                        {formatCurrency(originalPrice)}
                      </span>
                    </div>
                    {appliedCoupon && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Discount ({appliedCoupon.code})</span>
                        <span className="tabular-nums">-{formatCurrency(discountAmount)}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-6 flex items-baseline justify-between">
                    <span className="text-xs uppercase tracking-[0.18em] text-[#858585]">Total Due</span>
                    <span className="font-display font-extrabold text-5xl tabular-nums text-[#F5F5F5]">
                      {formatCurrency(finalPrice)}
                    </span>
                  </div>
                </div>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={handleProceed}
                    className="w-full py-4 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {user?.role === 'member' ? 'Continue To Renewal' : 'Join With Selected Plan'}
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <p className="text-[0.68rem] text-[#777] mt-3 leading-relaxed">
                    {paymentConfig?.liveMode
                      ? 'You will be redirected to secure gateway checkout.'
                      : 'Orders are logged as Pending Payment Verification until paid at the club desk or connected to a live gateway.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Guest link */}
          <div className="mt-10 text-center text-xs text-[#858585]">
            Already a member?{' '}
            <Link to="/login" className="text-[#F5F5F5] underline underline-offset-4 hover:text-[#FF5A1F]">
              Sign in to manage or renew your plan
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
