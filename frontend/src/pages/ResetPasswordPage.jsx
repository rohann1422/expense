import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { authApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ token, password, confirmPassword });
      toast.success('Password reset successful. Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="pw-card p-7 sm:p-8">
        <div className="w-11 h-11 rounded-xl bg-mint text-emerald-600 flex items-center justify-center mb-4">
          <Lock size={20} />
        </div>
        <h2 className="font-display text-2xl font-extrabold text-ink dark:text-white">Reset password</h2>
        <p className="text-sm text-muted mt-1">Choose a strong new password for your account.</p>

        {!token ? (
          <div className="mt-5 p-4 rounded-xl bg-red-50 text-red-600 text-sm">
            Reset token is missing. Please request a new link from{' '}
            <Link to="/forgot-password" className="font-semibold underline">
              Forgot Password
            </Link>.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="pw-label">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters, letter & number"
                className="pw-input"
              />
            </div>
            <div>
              <label className="pw-label">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="pw-input"
              />
            </div>
            <button type="submit" disabled={loading} className="pw-btn-emerald w-full py-3">
              {loading ? <Loader2 size={18} className="animate-spin" /> : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
