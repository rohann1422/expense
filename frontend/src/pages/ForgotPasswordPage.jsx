import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { authApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email);
      setSubmitted(true);
      if (res.data.devResetToken) setDevToken(res.data.devResetToken);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="pw-card p-7 sm:p-8">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink mb-4">
          <ArrowLeft size={14} /> Back to Sign In
        </Link>

        {submitted ? (
          <div className="text-center py-4">
            <div className="w-12 h-12 rounded-2xl bg-mint text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="font-display text-xl font-bold text-ink dark:text-white">Check your inbox</h2>
            <p className="text-sm text-muted mt-2">
              If an account exists for <strong>{email}</strong>, we’ve sent a password reset link.
            </p>
            {devToken && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-left text-xs">
                <div className="font-semibold text-amber-700 dark:text-amber-300">Dev Mode Reset Link</div>
                <Link
                  to={`/reset-password?token=${devToken}`}
                  className="text-emerald-600 underline break-all mt-1 inline-block"
                >
                  Continue to reset password →
                </Link>
              </div>
            )}
          </div>
        ) : (
          <>
            <h2 className="font-display text-2xl font-extrabold text-ink dark:text-white">
              Forgot password?
            </h2>
            <p className="text-sm text-muted mt-1">
              Enter your registered email and we’ll send you a reset link.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="pw-label">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pw-input"
                />
              </div>
              <button type="submit" disabled={loading} className="pw-btn-primary w-full py-3">
                {loading ? <Loader2 size={18} className="animate-spin" /> : 'Send Reset Link'}
              </button>
            </form>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
