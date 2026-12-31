import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  CreditCard,
  History,
  Dumbbell,
  User,
  LogOut,
  Check,
  Menu,
  X,
  Tag,
  ShieldAlert,
  CalendarCheck,
  Upload,
  Home
} from 'lucide-react';
import { api, formatCurrency, formatDate, formatDateTime } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'membership', label: 'Membership', icon: CreditCard },
  { id: 'payments', label: 'Payment History', icon: History },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'workouts', label: 'Workout Plans', icon: Dumbbell },
  { id: 'profile', label: 'Profile Settings', icon: User }
];

export default function MemberDashboard() {
  const { logout, refreshAuth } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [tab, setTab] = useState(params.get('tab') || 'overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Checkout state
  const [selectedPlanId, setSelectedPlanId] = useState(params.get('plan') || '');
  const [couponInput, setCouponInput] = useState((params.get('coupon') || '').toUpperCase());
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [couponMsg, setCouponMsg] = useState('');

  // Profile & password state
  const [profileForm, setProfileForm] = useState({});
  const [pwdForm, setPwdForm] = useState({ current_password: '', new_password: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/api/member/dashboard');
      setData(res);
      setProfileForm({
        full_name: res.user?.full_name || '',
        phone: res.member?.phone || res.user?.phone || '',
        gender: res.member?.gender || '',
        date_of_birth: res.member?.date_of_birth ? String(res.member.date_of_birth).slice(0, 10) : '',
        address: res.member?.address || '',
        emergency_contact: res.member?.emergency_contact || '',
        fitness_goal: res.member?.fitness_goal || ''
      });
      if (!selectedPlanId && res.plans?.length) {
        const featured = res.plans.find((p) => p.is_featured) || res.plans[0];
        setSelectedPlanId(String(params.get('plan') || featured.id));
      }
    } catch (err) {
      toast.error(err.message || 'Unable to load member dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const switchTab = (next) => {
    setTab(next);
    setSidebarOpen(false);
    setParams({ tab: next });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const validateCoupon = async (codeArg = couponInput, planIdArg = selectedPlanId) => {
    const code = String(codeArg || '').trim().toUpperCase();
    if (!code || !planIdArg) return;
    setCouponMsg('');
    try {
      const res = await api.post('/api/public/coupons/validate', {
        code,
        plan_id: Number(planIdArg)
      });
      setAppliedCoupon(res);
      setCouponMsg(res.message);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMsg(err.message);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!selectedPlanId) return;
    setCheckoutBusy(true);
    try {
      const res = await api.post('/api/member/checkout', {
        plan_id: Number(selectedPlanId),
        coupon_code: appliedCoupon?.code || '',
        payment_method: paymentMethod
      });
      if (res.result?.requiresVerification) {
        toast.warning(res.message);
      } else {
        toast.success(res.message);
      }
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponMsg('');
      await loadDashboard();
      switchTab('payments');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCheckoutBusy(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/api/member/profile', profileForm);
      toast.success(res.message);
      await loadDashboard();
      await refreshAuth();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await api.upload('/api/member/avatar', file);
      toast.success(res.message);
      await loadDashboard();
      await refreshAuth();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/api/member/password', pwdForm);
      toast.success(res.message);
      setPwdForm({ current_password: '', new_password: '' });
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center">
        <span className="text-xs uppercase tracking-[0.26em] text-[#858585]">Loading Member Portal...</span>
      </div>
    );
  }

  const user = data?.user || {};
  const member = data?.member || {};
  const membership = data?.membership;
  const trainer = data?.trainer;
  const payments = data?.payments || [];
  const attendance = data?.attendance || [];
  const missedStats = data?.missedStats || {
    totalMissedDays: 0,
    missedDaysThisMonth: 0,
    checkInsThisMonth: 0,
    missedLogs: []
  };
  const programs = data?.programs || [];
  const plans = data?.plans || [];
  const coupons = data?.coupons || [];
  const paymentConfig = data?.paymentConfig;

  const activePlanObj = plans.find((p) => String(p.id) === String(selectedPlanId));
  const origPrice = Number(activePlanObj?.monthly_price || 0);
  const finalPrice = appliedCoupon ? Number(appliedCoupon.final_amount) : origPrice;

  const progressPct = membership
    ? Math.min(100, Math.max(0, Math.round((membership.days_remaining / Math.max(1, membership.duration_days)) * 100)))
    : 0;

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-[#0D0D0D] border-r border-white/10 z-50 flex flex-col justify-between transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-20 px-6 flex items-center justify-between border-b border-white/10">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-2 h-6 bg-[#FF5A1F]" />
              <span className="font-display font-extrabold text-xl tracking-[0.06em]">IRONFORGE</span>
            </Link>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#858585]">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Member identity card */}
          <div className="px-6 py-5 border-b border-white/10 flex items-center gap-3">
            {user.avatar_url ? (
              <img src={user.avatar_url} alt={user.full_name} className="w-10 h-10 object-cover border border-white/15" />
            ) : (
              <div className="w-10 h-10 bg-[#1A1A1A] border border-white/15 flex items-center justify-center font-display font-bold text-lg text-[#FF5A1F]">
                {(user.full_name || 'M').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F5F5F5] truncate">{user.full_name}</p>
              <p className="text-[0.65rem] font-mono text-[#777]">{member.member_code}</p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#171717] text-[#F5F5F5] border-l-2 border-[#FF5A1F]'
                      : 'text-[#858585] hover:text-[#F5F5F5] hover:bg-[#131313] border-l-2 border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#FF5A1F]' : ''}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[#858585] hover:text-[#F5F5F5]"
          >
            <Home className="w-4 h-4" /> Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[#858585] hover:text-red-400 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-20 px-5 sm:px-8 border-b border-white/10 bg-[#090909]/95 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-white/15 text-[#F5F5F5]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[0.65rem] uppercase tracking-[0.2em] text-[#FF5A1F]">Member Portal</p>
              <h1 className="font-display font-bold uppercase text-2xl leading-none mt-0.5">
                {NAV_ITEMS.find((n) => n.id === tab)?.label}
              </h1>
            </div>
          </div>
          <StatusBadge status={membership?.status || member.status} />
        </header>

        <main className="p-5 sm:p-8 lg:p-10 max-w-6xl w-full space-y-8">
          {/* ─── OVERVIEW ─────────────────────────────────────────────── */}
          {tab === 'overview' && (
            <>
              <div className="border-b border-white/10 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-[#858585]">Welcome back</p>
                  <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl mt-1">
                    {user.full_name}
                  </h2>
                  <p className="text-sm text-[#9A9A9A] mt-2">
                    Goal: <span className="text-[#F5F5F5]">{member.fitness_goal || 'Performance & Conditioning'}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab('membership')}
                  className="bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-6 py-3.5 transition-colors cursor-pointer self-start"
                >
                  {membership && membership.status === 'active' ? 'Renew / Upgrade Plan' : 'Choose Membership'}
                </button>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-white/10 divide-y sm:divide-y-0 sm:divide-x divide-white/10 bg-[#111111]">
                <div className="p-6">
                  <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">Current Plan</p>
                  <p className="font-display font-bold uppercase text-3xl text-[#F5F5F5] mt-2">
                    {membership?.plan_name || 'No Active Plan'}
                  </p>
                  <div className="mt-3">
                    <StatusBadge status={membership?.status || 'inactive'} />
                  </div>
                </div>
                <div className="p-6">
                  <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">Expiry Date</p>
                  <p className="font-display font-bold uppercase text-3xl text-[#F5F5F5] mt-2 tabular-nums">
                    {membership?.expiry_date ? formatDate(membership.expiry_date) : '—'}
                  </p>
                  <p className="text-xs text-[#777] mt-2">
                    {membership ? `${membership.days_remaining} days remaining` : 'Activate a plan'}
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">Check-Ins Logged</p>
                  <p className="font-display font-bold uppercase text-3xl text-[#F5F5F5] mt-2 tabular-nums">
                    {attendance.length}
                  </p>
                  <p className="text-xs text-[#777] mt-2">Recorded visits</p>
                </div>
                <div className="p-6">
                  <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">Missed Gym Days</p>
                  <p className={`font-display font-bold uppercase text-3xl mt-2 tabular-nums ${missedStats.totalMissedDays > 0 ? 'text-[#FF5A1F]' : 'text-emerald-400'}`}>
                    {missedStats.totalMissedDays}
                  </p>
                  <p className="text-xs text-[#777] mt-2">{missedStats.missedDaysThisMonth} missed this month</p>
                </div>
              </div>

              {/* Membership Progress + Trainer */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 bg-[#111111] border border-white/10 p-7">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-display font-bold uppercase text-2xl">Membership Term</h3>
                    <span className="text-xs font-mono text-[#858585]">{membership?.duration_label || 'Inactive'}</span>
                  </div>
                  {membership ? (
                    <>
                      {membership.status === 'pending' && (
                        <div className="mb-5 p-3.5 border border-[#FF5A1F]/40 bg-[#FF5A1F]/8 text-xs text-[#F5F5F5] flex items-start gap-2.5">
                          <ShieldAlert className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                          <span>
                            Your membership request is <strong>PENDING payment verification</strong>. Access activates once payment is confirmed by the club desk or connected gateway.
                          </span>
                        </div>
                      )}
                      <div className="w-full h-1.5 bg-white/10 overflow-hidden mb-3">
                        <div className="h-full bg-[#FF5A1F]" style={{ width: `${progressPct}%` }} />
                      </div>
                      <div className="flex justify-between text-xs text-[#858585] mb-6">
                        <span>Start: {formatDate(membership.start_date)}</span>
                        <span>Expires: {formatDate(membership.expiry_date)}</span>
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#C8C8C8]">
                        {(membership.facilities || []).map((f) => (
                          <li key={f} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#FF5A1F] shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="text-sm text-[#858585]">You do not have an active membership yet. Select a plan to submit a request.</p>
                  )}
                </div>

                <div className="lg:col-span-5 bg-[#111111] border border-white/10 p-7 flex flex-col justify-between">
                  <div>
                    <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#FF5A1F] mb-4">
                      Assigned Trainer
                    </p>
                    {trainer ? (
                      <div className="flex items-start gap-4">
                        <img
                          src={trainer.photo_url || '/images/trainer-marcus.jpg'}
                          alt={trainer.full_name}
                          className="w-20 h-24 object-cover object-top border border-white/10 shrink-0"
                        />
                        <div>
                          <h3 className="font-display font-bold uppercase text-2xl text-[#F5F5F5]">{trainer.full_name}</h3>
                          <p className="text-xs text-[#FF5A1F] mt-0.5">{trainer.specialization}</p>
                          <p className="text-xs text-[#858585] mt-2">{trainer.availability}</p>
                          <p className="text-xs text-[#777] mt-1">{trainer.email}</p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-[#858585]">
                        No dedicated coach assigned yet. Contact the front desk or submit an enquiry to request a trainer.
                      </p>
                    )}
                  </div>
                  <Link
                    to="/contact"
                    className="mt-6 pt-4 border-t border-white/10 text-xs uppercase tracking-[0.16em] text-[#F5F5F5] hover:text-[#FF5A1F] transition-colors"
                  >
                    Request Coaching Change →
                  </Link>
                </div>
              </div>
            </>
          )}

          {/* ─── MEMBERSHIP & RENEWAL ─────────────────────────────────── */}
          {tab === 'membership' && (
            <div className="space-y-8">
              {paymentConfig && !paymentConfig.liveMode && (
                <div className="p-4 border border-[#FF5A1F]/40 bg-[#FF5A1F]/5 flex items-start gap-3 text-xs text-[#E0E0E0]">
                  <ShieldAlert className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                  <span>{paymentConfig.notice}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-white/10">
                {plans.map((p) => {
                  const selected = String(p.id) === String(selectedPlanId);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlanId(String(p.id));
                        if (appliedCoupon) validateCoupon(appliedCoupon.code, String(p.id));
                      }}
                      className={`text-left p-6 border-b lg:border-b-0 border-r border-white/10 transition-colors cursor-pointer ${
                        selected ? 'bg-[#1A1A1A] border-t-2 border-t-[#FF5A1F]' : 'bg-[#111111] hover:bg-[#151515]'
                      }`}
                    >
                      <span className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">{p.duration_label}</span>
                      <h3 className="font-display font-bold uppercase text-2xl mt-2">{p.name}</h3>
                      <p className="font-display font-extrabold text-4xl mt-3 tabular-nums">{formatCurrency(p.monthly_price)}</p>
                      <p className="text-xs text-[#858585] mt-2">{p.tagline}</p>
                    </button>
                  );
                })}
              </div>

              {activePlanObj && (
                <form onSubmit={handleCheckout} className="bg-[#111111] border border-white/10 p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-7 space-y-5">
                    <h3 className="font-display font-bold uppercase text-3xl">Submit Membership Request</h3>

                    <div>
                      <label className="forge-label">Promo Code</label>
                      <div className="flex gap-2.5">
                        <div className="relative flex-1">
                          <Tag className="w-4 h-4 text-[#666] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            className="forge-input pl-9 uppercase tracking-[0.12em]"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                            placeholder="E.G. IRON20"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => validateCoupon()}
                          className="px-6 bg-[#F5F5F5] text-[#090909] text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#FF5A1F] cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                      {couponMsg && (
                        <p className={`text-xs mt-2 ${appliedCoupon ? 'text-emerald-400' : 'text-red-400'}`}>
                          {couponMsg}
                        </p>
                      )}
                      {coupons.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          {coupons.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setCouponInput(c.code);
                                validateCoupon(c.code);
                              }}
                              className="text-[0.65rem] border border-white/15 px-2.5 py-1 text-[#C0C0C0] hover:border-[#FF5A1F] cursor-pointer"
                            >
                              {c.code}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="forge-label">Payment Method</label>
                      <select
                        className="forge-input"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="upi">UPI (GPay / PhonePe / Paytm)</option>
                        <option value="card">Card (Debit / Credit)</option>
                        <option value="bank_transfer">Bank Transfer (IMPS / NEFT)</option>
                        <option value="cash">Cash at Club Desk</option>
                      </select>
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-[#161616] p-6 border border-white/10 flex flex-col justify-between">
                    <div className="space-y-3 text-sm pb-5 border-b border-white/10">
                      <div className="flex justify-between">
                        <span className="text-[#858585]">Plan</span>
                        <span className="font-semibold">{activePlanObj.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#858585]">Original Price</span>
                        <span className={appliedCoupon ? 'line-through text-[#666]' : ''}>{formatCurrency(origPrice)}</span>
                      </div>
                      {appliedCoupon && (
                        <div className="flex justify-between text-emerald-400">
                          <span>Discount ({appliedCoupon.code})</span>
                          <span>-{formatCurrency(appliedCoupon.discount_amount)}</span>
                        </div>
                      )}
                    </div>
                    <div className="pt-5 flex items-baseline justify-between mb-6">
                      <span className="text-xs uppercase tracking-[0.16em] text-[#858585]">Amount Due</span>
                      <span className="font-display font-extrabold text-4xl tabular-nums">{formatCurrency(finalPrice)}</span>
                    </div>
                    <button
                      type="submit"
                      disabled={checkoutBusy}
                      className="w-full py-3.5 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] cursor-pointer disabled:opacity-60"
                    >
                      {checkoutBusy ? 'Submitting...' : 'Submit Membership Order'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ─── PAYMENT HISTORY ──────────────────────────────────────── */}
          {tab === 'payments' && (
            <div className="bg-[#111111] border border-white/10 overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[680px]">
                <thead className="border-b border-white/10 text-[0.65rem] uppercase tracking-[0.16em] text-[#858585]">
                  <tr>
                    <th className="py-4 px-5">Transaction ID</th>
                    <th className="py-4 px-5">Plan</th>
                    <th className="py-4 px-5">Date</th>
                    <th className="py-4 px-5">Original</th>
                    <th className="py-4 px-5">Discount</th>
                    <th className="py-4 px-5">Total</th>
                    <th className="py-4 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-[#777] text-sm">
                        No payment transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-[#161616]">
                        <td className="py-4 px-5 font-mono text-xs text-[#C8C8C8]">{pay.transaction_id}</td>
                        <td className="py-4 px-5 font-medium">{pay.plan_name}</td>
                        <td className="py-4 px-5 text-xs text-[#858585]">{formatDateTime(pay.paid_at)}</td>
                        <td className="py-4 px-5 tabular-nums text-[#9A9A9A]">{formatCurrency(pay.original_amount)}</td>
                        <td className="py-4 px-5 tabular-nums text-emerald-400">
                          {Number(pay.discount_amount) > 0 ? `-${formatCurrency(pay.discount_amount)}` : '—'}
                          {pay.coupon_code && <span className="block text-[0.6rem] text-[#777]">{pay.coupon_code}</span>}
                        </td>
                        <td className="py-4 px-5 tabular-nums font-semibold">{formatCurrency(pay.final_amount)}</td>
                        <td className="py-4 px-5"><StatusBadge status={pay.status} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ─── ATTENDANCE & MISSED GYM TRACKER ──────────────────────── */}
          {tab === 'attendance' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 border border-white/10 divide-y sm:divide-y-0 sm:divide-x divide-white/10 bg-[#111111]">
                <div className="p-6">
                  <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">Sessions This Month</p>
                  <p className="font-display font-extrabold text-4xl text-emerald-400 mt-2 tabular-nums">{missedStats.checkInsThisMonth}</p>
                </div>
                <div className="p-6">
                  <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">Missed This Month</p>
                  <p className="font-display font-extrabold text-4xl text-[#FF5A1F] mt-2 tabular-nums">{missedStats.missedDaysThisMonth}</p>
                </div>
                <div className="p-6">
                  <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">Total Missed Days</p>
                  <p className="font-display font-extrabold text-4xl text-[#F5F5F5] mt-2 tabular-nums">{missedStats.totalMissedDays}</p>
                </div>
              </div>

              <div className="bg-[#111111] border border-white/10 overflow-x-auto">
                <div className="px-5 py-4 border-b border-white/10">
                  <h3 className="font-display font-bold uppercase text-xl">Check-In History</h3>
                </div>
                <table className="w-full text-left text-sm min-w-[540px]">
                  <thead className="border-b border-white/10 text-[0.65rem] uppercase tracking-[0.16em] text-[#858585]">
                    <tr>
                      <th className="py-4 px-5">Date</th>
                      <th className="py-4 px-5">Check In</th>
                      <th className="py-4 px-5">Check Out</th>
                      <th className="py-4 px-5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {attendance.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-[#777]">
                          No check-ins recorded yet.
                        </td>
                      </tr>
                    ) : (
                      attendance.map((a) => (
                        <tr key={a.id} className="hover:bg-[#161616]">
                          <td className="py-4 px-5 font-medium">{formatDate(a.attendance_date)}</td>
                          <td className="py-4 px-5 text-xs text-[#C8C8C8]">{formatDateTime(a.check_in_time)}</td>
                          <td className="py-4 px-5 text-xs text-[#858585]">{a.check_out_time ? formatDateTime(a.check_out_time) : 'Active / Not logged'}</td>
                          <td className="py-4 px-5 text-xs text-[#858585]">{a.notes || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="bg-[#111111] border border-white/10 overflow-x-auto">
                <div className="px-5 py-4 border-b border-white/10">
                  <h3 className="font-display font-bold uppercase text-xl">Missed Gym Email Alerts</h3>
                </div>
                <table className="w-full text-left text-xs min-w-[540px]">
                  <thead className="border-b border-white/10 text-[0.62rem] uppercase tracking-[0.16em] text-[#858585]">
                    <tr>
                      <th className="py-3.5 px-5">Missed Date</th>
                      <th className="py-3.5 px-5">Alert Subject</th>
                      <th className="py-3.5 px-5">Sent To</th>
                      <th className="py-3.5 px-5">Email Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {missedStats.missedLogs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-10 text-center text-[#777]">
                          Zero missed-gym alerts logged. Keep up the consistency.
                        </td>
                      </tr>
                    ) : (
                      missedStats.missedLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-[#161616]">
                          <td className="py-3.5 px-5 font-semibold text-[#FF5A1F]">{formatDate(log.missed_date)}</td>
                          <td className="py-3.5 px-5 text-[#E0E0E0]">{log.email_subject}</td>
                          <td className="py-3.5 px-5 text-[#858585]">{log.email_to}</td>
                          <td className="py-3.5 px-5"><StatusBadge status={log.email_status === 'sent' ? 'completed' : log.email_status === 'failed' ? 'failed' : 'pending'} /></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ─── WORKOUT PLANS ────────────────────────────────────────── */}
          {tab === 'workouts' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {programs.map((prog) => (
                <div key={prog.id} className="bg-[#111111] border border-white/10 overflow-hidden flex flex-col">
                  <div className="aspect-[16/9] bg-[#090909]">
                    <img
                      src={prog.image_url || '/images/program-strength.jpg'}
                      alt={prog.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.16em] text-[#FF5A1F]">
                      <span>{prog.category}</span>
                      <span className="text-[#858585]">{prog.difficulty}</span>
                    </div>
                    <h3 className="font-display font-bold uppercase text-3xl mt-1.5">{prog.title}</h3>
                    <p className="text-xs text-[#9A9A9A] mt-2 leading-relaxed flex-1">{prog.description}</p>
                    <div className="mt-5 pt-4 border-t border-white/10 flex justify-between text-xs text-[#C8C8C8]">
                      <span>{prog.schedule_days} • {prog.schedule_time}</span>
                      <span className="text-[#858585]">{prog.duration_minutes}m</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ─── PROFILE & SECURITY ───────────────────────────────────── */}
          {tab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={handleProfileSave} className="lg:col-span-8 bg-[#111111] border border-white/10 p-7 space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <h3 className="font-display font-bold uppercase text-2xl">Profile Information</h3>
                  <label className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] border border-white/20 px-4 py-2 cursor-pointer hover:border-[#FF5A1F] hover:text-[#FF5A1F]">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingAvatar ? 'Uploading...' : 'Upload Photo'}
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="forge-label">Full Name</label>
                    <input
                      type="text"
                      className="forge-input"
                      value={profileForm.full_name || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="forge-label">Phone</label>
                    <input
                      type="text"
                      className="forge-input"
                      value={profileForm.phone || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="forge-label">Gender</label>
                    <input
                      type="text"
                      className="forge-input"
                      value={profileForm.gender || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="forge-label">Date of Birth</label>
                    <input
                      type="date"
                      className="forge-input"
                      value={profileForm.date_of_birth || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, date_of_birth: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="forge-label">Fitness Goal</label>
                  <input
                    type="text"
                    className="forge-input"
                    value={profileForm.fitness_goal || ''}
                    onChange={(e) => setProfileForm({ ...profileForm, fitness_goal: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="forge-label">Address</label>
                    <input
                      type="text"
                      className="forge-input"
                      value={profileForm.address || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="forge-label">Emergency Contact</label>
                    <input
                      type="text"
                      className="forge-input"
                      value={profileForm.emergency_contact || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, emergency_contact: e.target.value })}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-8 py-3.5 cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>

              <form onSubmit={handlePasswordChange} className="lg:col-span-4 bg-[#111111] border border-white/10 p-7 space-y-5 h-fit">
                <h3 className="font-display font-bold uppercase text-2xl border-b border-white/10 pb-5">
                  Change Password
                </h3>
                <div>
                  <label className="forge-label">Current Password</label>
                  <input
                    type="password"
                    required
                    className="forge-input"
                    value={pwdForm.current_password}
                    onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
                  />
                </div>
                <div>
                  <label className="forge-label">New Password</label>
                  <input
                    type="password"
                    required
                    className="forge-input"
                    value={pwdForm.new_password}
                    onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full border border-white/25 hover:border-[#FF5A1F] hover:text-[#FF5A1F] py-3.5 text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer transition-colors"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
