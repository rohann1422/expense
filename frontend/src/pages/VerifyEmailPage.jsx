import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { authApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }
    authApi
      .verifyEmail(token)
      .then((res) => {
        setStatus('success');
        setMessage(res.data.message || 'Your email has been verified.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(getApiErrorMessage(err, 'Invalid or expired verification link.'));
      });
  }, [token]);

  return (
    <AuthLayout>
      <div className="pw-card p-8 text-center">
        {status === 'loading' && (
          <>
            <Loader2 size={32} className="animate-spin text-emerald-500 mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold">Verifying your email…</h2>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-mint text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 size={26} />
            </div>
            <h2 className="font-display text-xl font-bold text-ink dark:text-white">Email Verified</h2>
            <p className="text-sm text-muted mt-2">{message}</p>
            <Link to="/dashboard" className="pw-btn-emerald mt-6 inline-flex">
              Go to Dashboard
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertCircle size={26} />
            </div>
            <h2 className="font-display text-xl font-bold text-ink dark:text-white">Verification Failed</h2>
            <p className="text-sm text-muted mt-2">{message}</p>
            <Link to="/login" className="pw-btn-primary mt-6 inline-flex">
              Back to Sign In
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
