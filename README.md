# PennyWise

> **Spend Smarter. Save Better. Live Freely.**

PennyWise is a full-stack Personal Finance & Smart Expense Management SaaS web application built with **React, Vite, Tailwind CSS, Redux Toolkit, Node.js, Express, and MongoDB Atlas**.

## Key Features
- **Authentication & Onboarding** — Register, login, HttpOnly JWT access/refresh sessions, forgot/reset password, email verification, logout all sessions, and a 4-step financial onboarding wizard.
- **Real-Time Financial Dashboard** — Income, expenses, remaining balance, savings, monthly budget, savings rate, period comparisons, interactive spending trend chart, clickable category doughnut chart, budget progress bars, upcoming payments, and financial health summary.
- **Expense & Income Management** — Separate income module, full CRUD, receipt uploads (Cloudinary or local fallback), multi-filter transaction table, sorting, pagination, spending classifications, and custom categories.
- **Smart Budgets** — Overall monthly, category-wise, weekly, and custom budgets with duplicate prevention, live utilisation tracking, and configurable 70% / 85% / 100% alert notifications.
- **Your Spending Behaviour** — Rule-based pattern detection (small transactions, food delivery, shopping spikes, entertainment share, repeated subscriptions, optional vs essential review) plus optional LLM-powered Q&A that works offline via rule-based fallback.
- **Should I Buy This? Assistant** — Evaluates prospective purchases against real remaining monthly budget and category caps, returning `Good to Buy`, `Consider Waiting`, or `Avoid for Now` with saved decision tracking.
- **Savings Goals** — Atomic deposits/withdrawals (never double-counted as expenses), required monthly contributions, milestone alerts, and completion estimates.
- **Recurring Payments & Subscriptions** — Daily/weekly/monthly/quarterly/yearly schedules with pause/resume/cancel and database-enforced idempotent processing.
- **Analytics, Reports & Exports** — Monthly reports, yearly savings trajectory, Income vs Expense charts, category comparison matrix, Financial Calendar, and formula-safe **CSV, Excel (`.xlsx`), and PDF** exports.
- **Notifications, Dark Mode & Security** — Deduplicated in-app alerts, notification preferences, light/dark/system themes, MongoDB injection & CSRF protections, rate limiting, audit logs, JSON data export, and secure account deletion.

## Integer-Paise Financial Precision
Every monetary value is stored in MongoDB as integer minor units (paise) to avoid floating-point rounding bugs (`0.1 + 0.2` drift).

## Project Structure
```text
expense-tracker/
├── frontend/   # React 18 + Vite + Tailwind CSS + Redux Toolkit + Recharts
├── backend/    # Express + Mongoose (11 collections) + JWT + Exports + Cron
└── docs/       # API docs, Database Schema, Setup & Deployment Guide
```

## Quick Start
See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) for complete setup, MongoDB Atlas configuration, seeding, testing, and deployment instructions.

- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Setup & Deployment Guide](docs/SETUP_GUIDE.md)
