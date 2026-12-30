# PennyWise Setup & Deployment Guide

## 1. Prerequisites
- **Node.js** v20+ (tested on v22)
- **npm** v10+
- **MongoDB Atlas** cluster (database name: `expense_tracker`)

---

## 2. Backend Setup

```bash
cd expense-tracker/backend
npm install
cp .env.example .env
```

Edit `backend/.env` and configure:
1. Replace `<ROTATED_DB_PASSWORD>` in `MONGODB_URI` with your actual MongoDB Atlas password.
2. Generate strong secrets for `JWT_SECRET` and `JWT_REFRESH_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```
3. Optional integrations (app works cleanly without them):
   - **Cloudinary** (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) — falls back to safe local `/uploads` storage when blank.
   - **SMTP / Nodemailer** (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) — skips email send with info log when blank.
   - **AI Insights** (`AI_PROVIDER=openai`, `AI_API_KEY`, `AI_MODEL=gpt-4o-mini`) — falls back to deterministic rule-based insights when blank.

Start backend:
```bash
npm run dev
```

Verify health endpoint: `http://localhost:5000/api/health`

### Optional: Seed Development Sample Account
Runs strictly in non-production environments and creates the isolated demo user (`demo@pennywise.app` / `DemoUser@2026!`) matching the exact ₹30,000 income / ₹19,000 expense / ₹11,000 balance / ₹6,000 budget remaining / 36.67% savings rate scenario:
```bash
npm run seed
```

---

## 3. Frontend Setup

```bash
cd expense-tracker/frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

---

## 4. Running Automated Tests

Backend integration tests (runs with an isolated in-memory MongoDB server — zero external credentials needed):
```bash
cd expense-tracker/backend
npm test
```

Frontend unit tests:
```bash
cd expense-tracker/frontend
npm test
```

Frontend production build:
```bash
cd expense-tracker/frontend
npm run build
```

---

## 5. Production Deployment

### Backend (Render / Railway / Fly.io)
- Root directory: `expense-tracker/backend`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL=https://your-frontend.vercel.app`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`.
- Ensure your host's outbound IPs are allowed in **MongoDB Atlas → Network Access** and the database user has least-privilege `readWrite` access only on `expense_tracker`.

### Frontend (Vercel)
- Root directory: `expense-tracker/frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://your-backend-host.onrender.com/api`
- Add a `vercel.json` rewrite rule (`/(.*) -> /index.html`) for client-side React Router routes.
