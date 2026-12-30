import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { authApi, categoryApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { setAuthBundle } from '../redux/slices/authSlice.js';
import { useToast } from '../hooks/useToast.js';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const [showPwd, setShowPwd] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    try {
      const res = await authApi.login(values);
      const { user, settings, accessToken } = res.data.data;
      dispatch(setAuthBundle({ user, settings, accessToken }));
      try {
        const catRes = await categoryApi.list();
        dispatch(setAuthBundle({ categories: catRes.data.data }));
      } catch {
        // non-fatal
      }
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(user.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    }
  };

  return (
    <AuthLayout>
      <div className="pw-card p-7 sm:p-8">
        <h2 className="font-display text-2xl font-extrabold text-ink dark:text-white">
          Welcome back
        </h2>
        <p className="text-sm text-muted mt-1">Sign in to manage your finances smarter.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="pw-label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="pw-input"
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-danger mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="pw-label mb-0" htmlFor="login-password">Password</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pw-input pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-ink"
                aria-label="Toggle password visibility"
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-danger mt-1">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="pw-btn-primary w-full py-3 mt-2">
            {isSubmitting ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <>
                Sign In <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-muted mt-6">
          New to PennyWise?{' '}
          <Link to="/register" className="font-semibold text-emerald-600 hover:text-emerald-700">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
