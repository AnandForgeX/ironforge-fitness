import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const requestReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/auth/forgot-password', { email });
      setMessage(res.message);
      if (res.demoResetToken) {
        setToken(res.demoResetToken);
      }
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/auth/reset-password', { token, new_password: newPassword });
      toast.success(res.message);
      setMessage(res.message);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[#111111] border border-white/10 p-8 sm:p-10">
        <Link to="/login" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#858585] hover:text-[#F5F5F5] mb-8">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
        </Link>

        <KeyRound className="w-6 h-6 text-[#FF5A1F] mb-4" />
        <h1 className="font-display font-extrabold uppercase text-4xl text-[#F5F5F5] mb-2">
          Reset Password
        </h1>
        <p className="text-xs text-[#858585] mb-7">
          {step === 1 && 'Enter your registered email to issue a reset token.'}
          {step === 2 && 'Enter the reset token and your new secure password.'}
          {step === 3 && 'Your password has been updated.'}
        </p>

        {error && <div className="p-3 border border-red-500/40 bg-red-500/10 text-xs text-red-300 mb-5">{error}</div>}
        {message && step !== 1 && <div className="p-3 border border-emerald-500/40 bg-emerald-500/5 text-xs text-emerald-300 mb-5">{message}</div>}

        {step === 1 && (
          <form onSubmit={requestReset} className="space-y-5">
            <div>
              <label className="forge-label">Email Address</label>
              <input
                type="email"
                required
                className="forge-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] cursor-pointer"
            >
              {loading ? 'Processing...' : 'Issue Reset Token'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={confirmReset} className="space-y-5">
            <div>
              <label className="forge-label">Reset Token</label>
              <input
                type="text"
                required
                className="forge-input font-mono text-xs"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </div>
            <div>
              <label className="forge-label">New Password</label>
              <input
                type="password"
                required
                className="forge-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, upper, num, symbol"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] cursor-pointer"
            >
              {loading ? 'Updating...' : 'Save New Password'}
            </button>
          </form>
        )}

        {step === 3 && (
          <Link
            to="/login"
            className="block w-full py-3.5 bg-[#FF5A1F] text-[#090909] text-center font-bold text-xs uppercase tracking-[0.16em]"
          >
            Proceed to Sign In
          </Link>
        )}
      </div>
    </div>
  );
}
