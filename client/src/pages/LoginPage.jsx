import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const redirect = params.get('redirect');
  const isAdminPortal = params.get('portal') === 'admin' || redirect === '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(email.trim(), password);
      toast.success('Signed in successfully.');
      if (redirect && redirect.startsWith('/')) {
        navigate(redirect);
      } else {
        navigate(res.redirectTo || (res.user?.role === 'admin' ? '/admin' : '/member'));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Visual Column */}
      <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-12 overflow-hidden bg-[#111111] border-r border-white/10">
        <img
          src="/images/hero-forge.jpg"
          alt="IronForge training floor"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/40 to-[#090909]/70" />

        <Link to="/" className="relative z-10 inline-flex items-center gap-3 w-fit">
          <div className="w-2 h-7 bg-[#FF5A1F]" />
          <span className="font-display font-extrabold text-2xl tracking-[0.06em]">IRONFORGE</span>
        </Link>

        <div className="relative z-10 max-w-md">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-4">
            Member &amp; Admin Access
          </p>
          <h2 className="font-display font-extrabold uppercase text-5xl leading-[0.9] text-[#F5F5F5]">
            Return To The Floor.
          </h2>
          <p className="mt-4 text-sm text-[#B0B0B0] leading-relaxed">
            Track your membership status, training schedule, attendance history, and coaching assignments from one unified portal.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12 lg:p-16">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#858585] hover:text-[#F5F5F5] transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
          <Link to="/register" className="text-xs uppercase tracking-[0.16em] text-[#FF5A1F] hover:text-[#F5F5F5] transition-colors">
            Create Account
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-12">
          {/* Portal Switcher */}
          <div className="grid grid-cols-2 border border-white/15 mb-8">
            <button
              type="button"
              onClick={() => setParams(redirect && redirect !== '/admin' ? { redirect } : {})}
              className={`py-2.5 text-[0.7rem] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                !isAdminPortal
                  ? 'bg-[#F5F5F5] text-[#090909]'
                  : 'bg-[#111111] text-[#858585] hover:text-[#F5F5F5]'
              }`}
            >
              Member Login
            </button>
            <button
              type="button"
              onClick={() => setParams({ portal: 'admin' })}
              className={`py-2.5 text-[0.7rem] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                isAdminPortal
                  ? 'bg-[#FF5A1F] text-[#090909]'
                  : 'bg-[#111111] text-[#858585] hover:text-[#F5F5F5]'
              }`}
            >
              Admin Login
            </button>
          </div>

          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-3">
            {isAdminPortal ? 'Administrator Console' : 'Member Portal'}
          </p>
          <h1 className="font-display font-extrabold uppercase text-4xl sm:text-5xl text-[#F5F5F5] mb-8">
            {isAdminPortal ? 'Admin Sign In' : 'Welcome Back'}
          </h1>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {error && (
              <div className="p-3.5 border border-red-500/40 bg-red-500/10 text-xs text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="forge-label">Email Address</label>
              <input
                type="email"
                required
                className="forge-input"
                placeholder={isAdminPortal ? 'admin@ironforge.fit' : 'you@domain.com'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="forge-label !mb-0">Password</label>
                <Link to="/forgot-password" className="text-[0.68rem] text-[#858585] hover:text-[#FF5A1F]">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  className="forge-input pr-11"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666] hover:text-[#F5F5F5] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 mt-2"
            >
              {submitting ? 'Signing In...' : isAdminPortal ? 'Sign In To Admin Console' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-8 pt-6 border-t border-white/10 text-xs text-[#858585]">
            Protected with bcrypt password hashing and server-verified sessions.
          </p>
        </div>

        <p className="text-[0.7rem] text-[#666] text-center lg:text-left">
          New to IronForge?{' '}
          <Link to="/register" className="text-[#F5F5F5] underline underline-offset-4 hover:text-[#FF5A1F]">
            Join now
          </Link>
        </p>
      </div>
    </div>
  );
}
