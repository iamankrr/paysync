# PaySync

AI-Powered Digital Wallet & Smart Expense Management Platform.

> **Note:** All payments in PaySync are **simulated**. No real bank transfers or UPI payments are processed.

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide
- **Backend:** Node.js, Express, TypeScript, Zod validation
- **Database:** PostgreSQL with Prisma ORM
- **Auth:** JWT, bcrypt

## Getting started

Requirements: Node 24 (see `.nvmrc`) and PostgreSQL.

```bash
git clone https://github.com/iamankrr/paysync.git
cd paysync
nvm use
createdb paysync

# Backend
cd server
cp .env.example .env     # then edit DATABASE_URL and set a long random JWT_SECRET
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

Generate a JWT secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

### Demo data

With the backend running, `bash scripts/seed-demo.sh` creates a demo account with a funded wallet, three months of expenses, budgets, a split group and subscriptions.

- Login: `demo@paysync.app` / `Demo@1234`
- Friends (same password): `rahul.demo@paysync.app`, `priya.demo@paysync.app`

These are local demo credentials only.

## Project structure

client/   React app (pages, components, API layer, contexts)
server/   Express API (modules: auth, wallet, expenses, groups, budgets, analytics, subscriptions)
  prisma/ schema and migrations
scripts/  demo data seeding

