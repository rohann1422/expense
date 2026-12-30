import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { ProtectedRoute, GuestRoute } from './ProtectedRoute.jsx';
import { PageSkeleton } from '../components/Skeletons.jsx';

const LoginPage = lazy(() => import('../pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/RegisterPage.jsx'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage.jsx'));
const VerifyEmailPage = lazy(() => import('../pages/VerifyEmailPage.jsx'));
const OnboardingPage = lazy(() => import('../pages/OnboardingPage.jsx'));

const DashboardPage = lazy(() => import('../pages/DashboardPage.jsx'));
const TransactionsPage = lazy(() => import('../pages/TransactionsPage.jsx'));
const AddExpensePage = lazy(() => import('../pages/AddExpensePage.jsx'));
const IncomePage = lazy(() => import('../pages/IncomePage.jsx'));
const BudgetsPage = lazy(() => import('../pages/BudgetsPage.jsx'));
const InsightsPage = lazy(() => import('../pages/InsightsPage.jsx'));
const PurchaseAssistantPage = lazy(() => import('../pages/PurchaseAssistantPage.jsx'));
const SavingsGoalsPage = lazy(() => import('../pages/SavingsGoalsPage.jsx'));
const RecurringPage = lazy(() => import('../pages/RecurringPage.jsx'));
const AnalyticsPage = lazy(() => import('../pages/AnalyticsPage.jsx'));
const CalendarPage = lazy(() => import('../pages/CalendarPage.jsx'));
const NotificationsPage = lazy(() => import('../pages/NotificationsPage.jsx'));
const SettingsPage = lazy(() => import('../pages/SettingsPage.jsx'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage.jsx'));

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-6xl mx-auto">
          <PageSkeleton />
        </div>
      }
    >
      <Routes>
        {/* Guest Routes */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Public token routes */}
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Onboarding (auth required, onboarding not yet completed) */}
        <Route element={<ProtectedRoute requireOnboarding={false} />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Route>

        {/* Authenticated Application Shell */}
        <Route element={<ProtectedRoute requireOnboarding />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/add-expense" element={<AddExpensePage />} />
            <Route path="/income" element={<IncomePage />} />
            <Route path="/budgets" element={<BudgetsPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/purchase-assistant" element={<PurchaseAssistantPage />} />
            <Route path="/savings-goals" element={<SavingsGoalsPage />} />
            <Route path="/recurring" element={<RecurringPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
