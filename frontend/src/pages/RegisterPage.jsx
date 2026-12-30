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

const schema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function RegisterPage() {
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
      const res = await authApi.register(values);
      const { user, settings, accessToken } = res.data.data;
      dispatch(setAuthBundle({ user, settings, accessToken }));
      try {
        const catRes = await categoryApi.list();
        dispatch(setAuthBundle({ categories: catRes.data.data }));
      } catch {
        // non-fatal
      }
      toast.success('Account created! Let’s personalize your finance workspace.');
      navigate('/onboarding');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed. Please try again.'));
    }
  };

  return (
    <AuthLayout>
      <div className="pw-card p-7 sm:p-8">
        <h2 className="font-display text-2xl font-extrabold text-ink dark:text-white">
          Create your account
        </h2>
        <p className="text-sm text-muted mt-1">Start tracking smarter in less than two minutes.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="pw-label" htmlFor="reg-name">Full Name</label>
            <input id="reg-name" type="text" placeholder="Aarav Mehta" className="pw-input" {...register('name')} />
            {errors.name && <p className="text-xs text-danger mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="pw-label" htmlFor="reg-email">Email Address</label>
            <input id="reg-email" type="email" placeholder="you@example.com" className="pw-input" {...register('email')} />
            {errors.email && <p className="text-xs text-danger mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="pw-label" htmlFor="reg-password">Password</label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPwd ? 'text' : 'password'}
                placeholder="Min 8 chars, letter & number"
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

          <div>
            <label className="pw-label" htmlFor="reg-confirm">Confirm Password</label>
            <input
              id="reg-confirm"
              type={showPwd ? 'text' : 'password'}
              placeholder="Re-enter your password"
              className="pw-input"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && <p className="text-xs text-danger mt-1">{errors.confirmPassword.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="pw-btn-emerald w-full py-3 mt-2">
            {isSubmitting ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <>
                Create Account <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-muted mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-600 hover:text-emerald-700">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
