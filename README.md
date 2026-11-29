# PaySync

AI-powered digital wallet and smart expense management platform: a PayPal / Google Pay style wallet with a double-entry ledger, Razorpay test-mode payments, split bills, budgets, analytics, a merchant toolkit and an admin console.

> **Test mode only.** Payments run on Razorpay **test keys**. No real money moves anywhere in PaySync. Never put live (`rzp_live_`) keys in this project.

**Live demo:** https://paysync-kappa.vercel.app (frontend on Vercel, API on Render, database on Neon). The free Render server sleeps, so the first request can take about 30 seconds.

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Dashboard](docs/screenshots/02-dashboard.png) |
| ![Add money](docs/screenshots/03-wallet-add-money.png) | ![Send money: pay from wallet or card/UPI](docs/screenshots/04-send-money-pay-from.png) |
| ![Transactions and receipt](docs/screenshots/05-transactions-receipt.png) | ![Split bills](docs/screenshots/06-split-groups.png) |
| ![Analytics and budget](docs/screenshots/07-analytics-budget.png) | ![Merchant dashboard](docs/screenshots/08-merchant-dashboard.png) |

## Features

**Wallet and payments**
- Add money through Razorpay Checkout (UPI, cards, net banking in test mode)
- Send money to another user by email or mobile number, paying **from the wallet or directly with card / UPI** (the payment is credited and forwarded in one database transaction)
- Withdraw to a linked bank account, payment requests, recent contacts
- PaySync virtual card, plus a "cards used to pay" list that keeps only the brand and last 4 digits
- Transaction history with filters, detail view and PDF receipts
- Real-time notifications (Socket.IO)

**Expense management**
- Expenses and categories, split bills with groups and settle-up, budgets with alerts, subscriptions tracker
- Analytics dashboard (Recharts) and an AI assistant for spending questions (rules compute the numbers, Google Gemini writes the reply, automatic fallback to rules if the LLM fails)

**Security and control**
- **Payment PIN:** 4-digit PIN stored as a bcrypt hash, required for sending, withdrawals, refunds, scheduled payments and paying requests. 5 wrong tries lock it for 15 minutes.
- **Daily send limit:** default 50,000 rupees, adjustable by the user, enforced inside the transfer transaction
- **Two-factor authentication** (TOTP authenticator app)
- **Audit log:** logins, PIN / 2FA changes, money sent, withdrawals and refunds (no passwords or PINs stored). Users see their own activity, admins see all.
- **Notification preferences** and always-on security alerts

**Refunds, statements and automation**
- Refund a received payment (full or partial, within 90 days)
- Download a CSV statement for any date range
- Scheduled and recurring payments (once, daily, weekly, monthly), run by a secret-protected cron endpoint with idempotency keys and auto-pause after repeated failures

**Merchant and admin**
- Merchant onboarding, QR codes, payment links, settlements
- Role based access (user / merchant / admin): admin dashboard, users, merchants, transactions

## How the money stays correct

- **Double-entry ledger:** every movement writes balanced DEBIT / CREDIT entries, and a SYSTEM wallet is the counterparty for top-ups and withdrawals.
- **Row locking:** wallets are locked with `SELECT ... FOR UPDATE` in a fixed id order, so parallel requests cannot overspend or deadlock.
- **Idempotency:** every transfer carries an idempotency key; a retry or a double click returns the first result instead of paying twice.
- **Razorpay flow:** the order amount is fixed on the server (in paise). The browser result is never trusted: the server verifies the HMAC signature, and a signed webhook confirms the payment even if the browser is closed. Verify and webhook can race; the order row is locked, so the wallet is credited **exactly once**.
- **Card data:** card numbers and CVV are typed only inside Razorpay's window and never reach this server or database.

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Recharts, Lucide, Framer Motion, jsPDF
- **Backend:** Node.js, Express 5, TypeScript, Zod, Socket.IO
- **Database:** PostgreSQL (Neon) with Prisma ORM
- **Auth and security:** JWT, bcryptjs, role based access, Helmet, rate limiting, request size limit
- **Payments:** Razorpay (test mode)
- **AI:** Google Gemini API with a rule-based engine for correctness
- **Scheduling:** cron-job.org calling a protected endpoint every minute

## Getting started

Requirements: Node 24 (see `.nvmrc`), PostgreSQL 16, and a free Razorpay account for test keys.

```bash
git clone https://github.com/iamankrr/paysync.git
cd paysync
nvm use
createdb paysync

# Backend
cd server
cp .env.example .env     # fill in the values described below
npm install
npx prisma migrate deploy
npx prisma generate
npm run dev              # http://localhost:4000

# Frontend (new terminal)
cd client
cp .env.example .env
npm install
npm run dev              # http://localhost:5173
```

### Environment (`server/.env`)

| Variable | What it is |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random string, at least 32 characters |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay **test** keys (`rzp_test_...`) |
| `RAZORPAY_WEBHOOK_SECRET` | Any long random string, same value you enter in the Razorpay dashboard webhook |
| `CARD_SECRET` | 32-byte hex for virtual card data, `openssl rand -hex 32` |
| `CRON_SECRET` | Long random string that protects the scheduled-payments endpoint |
| `GEMINI_API_KEY` | Optional: enables Gemini replies in the AI assistant (rules are used without it) |
| `GEMINI_MODEL` | Optional: overrides the default Gemini model |

Generate a JWT secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. `.env` files are git-ignored: never commit them.

### Demo data

With the server running:

```bash
bash scripts/seed-demo.sh
```

Demo logins (password `Demo@1234`): `demo@paysync.app`, `rahul.demo@paysync.app`.

In Razorpay test checkout use UPI `success@razorpay`, or the test card `4111 1111 1111 1111` with any future expiry and any CVV.

### Webhook on localhost (optional)

Expose the server with a tunnel (for example `ngrok http 4000`) and add `https://<tunnel>/api/payments/webhook` in Razorpay Dashboard, Webhooks, with the events `payment.captured` and `order.paid` and the secret from `RAZORPAY_WEBHOOK_SECRET`.

## Tests

Unit tests: `cd server && npm test`.

API tests run against a running server with seeded demo data, for example:

```bash
bash scripts/test-payments.sh     # Razorpay order, signature check, credit exactly once
bash scripts/test-webhook.sh      # webhook signature, replay and race safety
bash scripts/test-pay-send.sh     # pay with card/UPI and send in one step
bash scripts/test-security.sh     # headers, rate limits, body size limit
bash scripts/test-pin.sh          # payment PIN, lockout, daily limit
bash scripts/test-refunds.sh      # full and partial refunds
bash scripts/test-audit.sh        # audit log
bash scripts/test-notif-prefs.sh  # notification preferences
bash scripts/test-schedules.sh    # scheduled payments and cron endpoint
bash scripts/test-assistant.sh    # AI assistant
```

There are 250+ API checks across the `scripts/test-*.sh` files (history, banking, cards, contacts, requests, notifications, account and more).

## Project structure

```
client/    React app (pages, components, api, hooks, utils)
server/    Express API (src/modules/<feature>), Prisma schema and migrations
scripts/   Demo seeding and API test scripts
docs/      Screenshots
```

## Deployment notes

Frontend on Vercel, backend on Render, PostgreSQL on Neon. Render runs database migrations on each deploy, and cron-job.org triggers `/api/internal/run-schedules` with the `CRON_SECRET`. Before going live set every variable above on the host, point the Razorpay webhook to the deployed URL, and keep test keys unless you have completed Razorpay's live-mode onboarding.

## License

Built as a college placement and portfolio project.
