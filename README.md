# PaySync

AI-powered digital wallet and smart expense management platform: a PayPal / Google Pay style wallet with a double-entry ledger, Razorpay test-mode payments, split bills, budgets, analytics, a merchant toolkit and an admin console.

> **Test mode only.** Payments run on Razorpay **test keys**. No real money moves anywhere in PaySync. Never put live (`rzp_live_`) keys in this project.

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
- Analytics dashboard (Recharts) and an AI assistant for spending questions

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
- **Database:** PostgreSQL with Prisma ORM
- **Auth and security:** JWT, bcryptjs, role based access, Helmet, rate limiting, request size limit
- **Payments:** Razorpay (test mode)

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
```

There are 200+ API checks across the `scripts/test-*.sh` files (history, banking, cards, contacts, requests, notifications, account and more).

## Project structure

```
client/    React app (pages, components, api, hooks, utils)
server/    Express API (src/modules/<feature>), Prisma schema and migrations
scripts/   Demo seeding and API test scripts
docs/      Screenshots
```

## Deployment notes

Frontend on Vercel, backend and PostgreSQL on Render. Before going live set every variable above on the host, point the Razorpay webhook to the deployed URL, and keep test keys unless you have completed Razorpay's live-mode onboarding.

## License

Built as a college placement and portfolio project.
