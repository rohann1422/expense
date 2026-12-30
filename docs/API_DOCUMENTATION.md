# PennyWise REST API Documentation

Base URL (development): `http://localhost:5000/api`

All protected endpoints accept either the **HttpOnly `pw_access_token` cookie** (default for browser clients) or `Authorization: Bearer <accessToken>`. Every financial record is scoped to `req.userId` — attempting to access another user's resource returns `404`.

Monetary inputs are accepted in major units (e.g. `30000` for `₹30,000`) and stored internally as **integer minor units (paise)** (e.g. `3000000`).

---

## Health
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Service & MongoDB connection status |

## Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Create account, seed default categories & settings |
| POST | `/auth/login` | No | Sign in, issue HttpOnly access & refresh cookies |
| POST | `/auth/logout` | No | Revoke current refresh token & clear cookies |
| POST | `/auth/refresh` | Cookie | Rotate refresh token & issue new access token |
| POST | `/auth/forgot-password` | No | Generate 1-hour password reset token |
| POST | `/auth/reset-password` | No | Reset password & revoke all prior sessions |
| POST/GET | `/auth/verify-email` | No | Verify email address with token |
| GET | `/auth/me` | Yes | Fetch current user, settings & active categories |
| POST | `/auth/onboarding` | Yes | Complete 4-step onboarding & optional initial budget |
| POST | `/auth/change-password` | Yes | Update password & rotate sessions |
| POST | `/auth/logout-all` | Yes | Increment `tokenVersion` & revoke all sessions |
| GET | `/auth/export-data` | Yes | Download full personal data JSON export |
| DELETE | `/auth/account` | Yes | Delete account & cascade all financial data (requires password) |

## Categories (`/api/categories`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/categories` | List active categories (`?type=expense|income`) |
| POST | `/categories` | Create custom category |
| PUT | `/categories/:id` | Update category |
| DELETE | `/categories/:id` | Delete unused category or archive if referenced |

## Transactions (`/api/transactions`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/transactions/summary` | Full dashboard summary (`?period=today|this_week|this_month|last_month|this_year|custom&startDate=&endDate=`) |
| GET | `/transactions` | Paginated, searchable, filterable list (`type`, `categoryId`, `paymentMethod`, `spendingClassification`, `startDate`, `endDate`, `minAmount`, `maxAmount`, `sortBy`, `sortOrder`, `page`, `limit`) |
| POST | `/transactions` | Create expense/income (supports `multipart/form-data` receipt upload field `receipt`) |
| GET | `/transactions/:id` | Get single transaction |
| PUT | `/transactions/:id` | Update transaction & optionally replace receipt |
| DELETE | `/transactions/:id` | Delete transaction & attached receipt |

## Income (`/api/income`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/income` | List income entries plus monthly & yearly totals |
| POST | `/income` | Record income (optionally creates recurring schedule) |
| PUT | `/income/:id` | Update income entry |
| DELETE | `/income/:id` | Delete income entry |

## Budgets (`/api/budgets`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/budgets` | List budgets with live utilisation, status (`healthy`, `approaching_limit`, `near_limit`, `exceeded`), and month-over-month comparison |
| POST | `/budgets` | Create overall or category budget (prevents duplicate active budgets for overlapping periods with `409`) |
| PUT | `/budgets/:id` | Update budget |
| DELETE | `/budgets/:id` | Delete budget |

## Savings Goals (`/api/savings-goals`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/savings-goals` | List goals with progress %, required monthly contribution & completion estimate |
| POST | `/savings-goals` | Create savings goal |
| PUT | `/savings-goals/:id` | Update savings goal |
| DELETE | `/savings-goals/:id` | Delete savings goal |
| POST | `/savings-goals/:id/contributions` | Atomic `deposit` or `withdrawal` (does NOT create an expense transaction) |

## Recurring Transactions (`/api/recurring`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/recurring` | List recurring schedules, upcoming 30-day payments & estimated monthly commitment |
| POST | `/recurring` | Create recurring schedule (`daily`, `weekly`, `monthly`, `quarterly`, `yearly`) |
| PUT | `/recurring/:id` | Edit, pause, resume, or cancel schedule |
| DELETE | `/recurring/:id` | Delete schedule |
| POST | `/recurring/process` | Idempotently materialize due transactions (safe to run repeatedly) |

## Spending Insights (`/api/insights`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/insights` | Full spending behaviour report + rule-based insights |
| GET | `/insights/spending-patterns` | Small transactions, food delivery, non-essential & repeated merchant breakdown |
| GET | `/insights/category-comparison` | Multi-month category comparison (`?months=3`) |
| POST | `/insights/ask` | Ask PennyWise (uses LLM when `AI_API_KEY` is configured, rule-based fallback otherwise) |

## Purchase Assistant (`/api/purchase-assistant`)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/purchase-assistant/evaluate` | Evaluate purchase ("Should I Buy This?") against live budget & savings |
| GET | `/purchase-assistant/history` | List saved evaluations |
| GET | `/purchase-assistant/:id` | Get single evaluation |
| PATCH | `/purchase-assistant/:id/status` | Update status (`pending`, `waiting`, `bought`, `skipped`) |
| DELETE | `/purchase-assistant/:id` | Delete evaluation |

## Analytics (`/api/analytics`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/analytics/monthly` | Monthly report (`?year=&month=`) |
| GET | `/analytics/yearly` | 12-month savings & income/expense trend (`?year=`) |
| GET | `/analytics/category` | Category breakdown for custom dates |
| GET | `/analytics/income-expense` | Multi-month Income vs Expense comparison (`?months=6`) |
| GET | `/analytics/calendar` | Daily calendar events, recurring bills, salary date & milestones |

## Reports (`/api/reports`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/reports/export/csv` | Download formula-safe CSV statement |
| GET | `/reports/export/excel` | Download formatted `.xlsx` workbook (Summary + Transactions) |
| GET | `/reports/export/pdf` | Download styled PDF report |

## Notifications (`/api/notifications`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/notifications` | Paginated notifications & unread count |
| PATCH | `/notifications/:id/read` | Mark single notification read |
| PATCH | `/notifications/read-all` | Mark all notifications read |
| DELETE | `/notifications/:id` | Delete notification |

## Settings (`/api/settings`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/settings` | Get profile & user preferences |
| PUT | `/settings` | Update profile, currency, theme, thresholds & notification preferences |
