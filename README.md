# Finabank

Finabank is a React + Vite frontend with an Express API and MongoDB-backed account features.

## Project layout

- `frontend/` — React UI and Vite configuration
- `frontend/src/` — React components and frontend API clients
- `backend/` — Express API and MongoDB integration
- `backend/src/routes/` — Express API routes
- `backend/src/models/` — Mongoose models
- `backend/src/middleware/` — API middleware
- `backend/src/services/` — backend services such as reset email delivery

## Mobile banking login (simulated)

Launch → mobile number + OTP → linked accounts → MPIN (and optional biometrics) → dashboard → sign out.

- New customers verify their mobile number, create a profile and a 6-digit MPIN, and get a savings account with demo funds.
- Returning customers sign in with their MPIN (or biometrics). A new device requires an OTP; 5 wrong MPINs lock the account for 15 minutes; "Forgot MPIN?" resets it via OTP; sessions end after 5 minutes of inactivity.

### Demo payments

Register two separate mobile customers on the same Finabank deployment. On Pay, enter the other customer's registered mobile number or Finabank UPI ID, verify the recipient, enter an amount and review it, then confirm with your own Finabank login MPIN. The example UPI ID is only a placeholder. Payments use demo balances and cannot reach real UPI accounts; no real UPI PIN is required.
- SMS is simulated: the OTP is shown on screen. Set `OTP_DEMO_MODE=false` on the backend to stop returning it (you must then add a real SMS provider).
- Biometric login uses the device's platform authenticator (WebAuthn prompt) to unlock a server-issued secret stored on the device; it is a demo, not a bank-grade implementation.
- Email and password login remains available via "Use email & password instead".

## Mobile experience

On screens up to 780px wide the dashboard switches to an iMobile-style layout: a bottom tab bar (Home, Accounts, Transfer, Cards, More), a tap-to-reveal balance card, a quick-actions grid, an offers carousel, and recent transactions. The desktop sidebar layout is unchanged. Balances and transactions are sample data; "Pay bills" and "Recharge" are placeholders. Mobile code lives in `frontend/src/components/MobileHome.jsx` and `frontend/src/mobile.css`.

## MongoDB

The API connects to the `finabank` database and stores users, beneficiary entries, loan applications, bank accounts, card applications, and account settings in the shared `anjali-finabank` collection. The `MONGODB_URI` connection string is configured in `backend/.env`; the database name is explicitly set by the API. On startup, existing user records in the previous `users` collection are copied into the shared collection without deleting the originals.

## Run locally

Requirements: Node.js 20+, npm, and a MongoDB instance.

1. Install both applications from the project root:

   ```sh
   npm run install:all
   ```

2. Copy `backend/.env.example` to `backend/.env` (PowerShell: `Copy-Item backend\.env.example backend\.env`). Replace `JWT_SECRET` with a random value of at least 32 characters. Set `MONGODB_URI` to your MongoDB connection string. To enable password reset emails, configure the SMTP variables too.

3. Start MongoDB, then run the frontend and API in separate terminals:

   ```sh
   npm run dev
   ```

   ```sh
   npm run dev:backend
   ```

Vite proxies `/api` requests to `http://localhost:4000`. The API health check is at `http://localhost:4000/api/health`.

### Local password-reset emails

For a demo inbox, install [Mailpit](https://mailpit.axllent.org/docs/install/) and run it locally. Set these values in `backend/.env`, then restart the backend:

```env
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=Finabank <no-reply@example.com>
```

Open `http://localhost:8025` to view captured password-reset emails. Mailpit does not send them to real recipients. Mobile demo OTPs appear in the app, not in this inbox. These local addresses do not work for a Vercel deployment.

## Deploy to Vercel

Import the repository into Vercel and use the root `vercel.json` service configuration. In Vercel Project Settings → Environment Variables, configure:

- `MONGODB_URI` — your MongoDB Atlas connection string; keep credentials in Vercel, not in source control.
- `MONGODB_DB` — the database name (for this deployment, `employeesystem`).
- `JWT_SECRET` — a newly generated random secret with at least 32 characters.
- `CLIENT_URL` — the deployed frontend origin.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` — optional, required for password-reset email.

The API selects the database from `MONGODB_DB` and stores application records in the `anjali-finabank` collection. Configure Atlas Network Access for the Vercel deployment. Redeploy after setting or changing environment variables.

Vercel does not load `backend/.env.example`. Add `MONGODB_URI` and `JWT_SECRET` to each Vercel environment you deploy (Production, Preview, and/or Development) before deploying.

## Authentication API

- `POST /api/auth/signup` — create an account
- `POST /api/auth/login` — authenticate
- `GET /api/auth/me` — validate the current bearer token
- `POST /api/auth/forgot-password` — email a one-time reset link
- `POST /api/auth/reset-password` — set a password using a reset token
- `GET/PATCH /api/profile` — view and update personal details
- `GET/PATCH /api/settings` — read and save the light/dark theme
- `GET/POST /api/beneficiaries` — list and add beneficiaries
- `PATCH/DELETE /api/beneficiaries/:id` — update and remove a beneficiary
- `GET/POST /api/loans` — list applications and submit personal, home, or car loan requests
- `GET/POST /api/accounts` — list and create demo current/savings accounts with API-generated account numbers
- `PATCH/DELETE /api/accounts/:id` — update an account type/nickname or close an account
- `GET/POST /api/cards` — list and submit demo credit card applications

The dashboard's balances and transactions are sample figures. These records do not open real bank accounts, issue cards, initiate transfers, provide credit decisions, or represent financial offers. Beneficiary account and routing numbers are not collected.
