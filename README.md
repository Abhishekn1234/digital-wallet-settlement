# PocketPay: Digital Wallet and Settlement Simulator

PocketPay is a MERN demonstration app with customer, merchant, and operations portals. It simulates wallet payments, merchant payable balances, settlement batches, and financial reconciliation. It does not connect to a real bank or payment provider and never transfers real money.

This project uses the requested **MongoDB, Express, React, and Node.js** stack.

For detailed walkthroughs, see the [frontend guide](frontend/README.md), [backend guide](backend/README.md), and [REST API reference](backend/API.md).

## Start locally

Requirements: Node.js 20.19+, MongoDB Server 8 or a compatible MongoDB deployment, and `mongosh`. Docker Desktop is optional.

### Start MongoDB and the backend

In PowerShell:

```powershell
cd backend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set the following values in `backend/.env`. Use a private JWT secret of at least 32 characters. `MONGO_URI` can point to the included local replica set or to a MongoDB Atlas cluster; include the database name in the URI.

```text
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27018/pocketpay?replicaSet=rs0
JWT_SECRET=replace-with-a-private-random-secret-at-least-32-characters
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

For the local database, run:

```powershell
npm run db:local
npm run seed
npm run db:migrate
npm run dev
```

When `MONGO_URI` points to Atlas, skip `npm run db:local` and start the backend with `npm run seed`, `npm run db:migrate`, then `npm run dev`.

The local database files are stored in ignored folder `backend/.local-mongo/`. The ledger migration updates indexes for wallet-credit entries; stop any existing backend before running it. MongoDB transactions require a replica set; a standalone MongoDB server is not sufficient. `npm run dev` starts the API with nodemon and connects to the database configured in `backend/.env`. To launch the local MongoDB process and API together, use `npm run dev:local`. For Atlas, do not run `npm run db:local`; set the Atlas URI in `backend/.env` and use `npm run dev`.

To use the included Docker Compose replica set instead, start it with `docker compose up -d` from `backend` and set `MONGO_URI` to `mongodb://127.0.0.1:27017/pocketpay?replicaSet=rs0`.

### Start the frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. During local development, the frontend connects to `http://localhost:5000/api`. Production builds default to the hosted backend at `https://digital-wallet-settlement.vercel.app/api`. Set `VITE_API_URL` in `frontend/.env` to override either default. The hosted API health check is `https://digital-wallet-settlement.vercel.app/api/health`.

## Demo accounts

| Role | Demo profile | Login | PIN or password | Landing page |
| --- | --- | --- | --- | --- |
| Customer | Alex Morgan · mobile `231770000001` · wallet `WALLET_DEMO_001` · LRD 25,000.00 starting balance | `alex.morgan@example.test` or account ID `231770000001` | `1234` | `/customer/dashboard` |
| Merchant | Harbor Market · merchant ID `mer_demo_001` · RETAIL · phone `231770000002` · POS online | `mer_demo_001` | `1234` | `/merchant/dashboard` |
| Operations admin | Operations Admin · ADMIN role | `admin` | `admin123` | `/admin/dashboard` |

The backend seed script refreshes all three accounts and prints their details. The demo customer's email and assignment account ID both work for sign-in. The seed creates the customer's LRD 25,000.00 starting balance only when the wallet is first created. Customer registration uses an email address and is also available from the login screen; registered wallets start at zero. Operations can create customers by email and merchants from their directory pages, then add simulated wallet credits from the customer directory. Merchant IDs and merchant login IDs are assigned automatically in sequence.

## Deployment setup

The hosted Express API is available at `https://digital-wallet-settlement.vercel.app/api`; its local development address is `http://localhost:5000/api`. The API allows the deployed frontend origin `https://digital-wallet-settlement-kiby.vercel.app` and local development origin `http://localhost:5173`. The API project can use the repository root (which exports the Express app from `app.js`) or `backend/` as its root directory. When using the repository root, `vercel.json` installs dependencies from `backend/package-lock.json`. Define `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` in the API project's Production environment. The MongoDB URI must point to an available replica set, and its network access list must allow Vercel connections. The repository also includes a Render blueprint for deploying the Express API and a Vercel rewrite configuration for the React single-page app. For a separate deployment, configure `CLIENT_URL` with any additional frontend origins and set `VITE_API_URL` in Vercel to the deployed API URL ending in `/api`. Production frontend builds use the hosted API URL by default; local development uses port 5000. After deployment, run the seed script once against the production database if demo accounts are needed.

## Main workflows

1. A customer chooses a registered merchant, amount, and one of exactly two categories: Food or Water. The payment begins as `PROVIDER_PENDING`.
2. Operations can add simulated wallet balance from the Customers directory. Credits update the wallet and ledger together.
3. Operations marks the pending payment `LEDGER_POSTED` or `FAILED`. Posting atomically debits the customer wallet, credits the merchant payable balance, writes balanced ledger entries, and updates the transaction.
4. The merchant sees incoming payment status and payable balance updates.
5. Operations processes eligible posted payments into simulated settlement batches. Each batch receives a reference and updates merchant payable and ledger entries. No external transfer occurs.
6. Operations runs reconciliation to compare ledger totals, wallet funding, settlement links, and payable balances.

## Application flow and connections

The browser UI and API run as separate processes. React is served at `http://localhost:5173`; its Axios client sends JSON requests to the local Express API at `http://localhost:5000/api` during development and to `https://digital-wallet-settlement.vercel.app/api` in production. Express routes requests to controllers, controllers call services for business rules, and services read or update MongoDB through Mongoose models. The browser never connects directly to MongoDB.

```mermaid
flowchart LR
  Person[Customer, Merchant, or Operations] --> UI[React pages and shared components]
  UI --> Redux[Redux Toolkit session]
  UI --> APIClient[Axios domain API modules]
  APIClient -->|JSON and Bearer token| Express[Express routes and middleware]
  Express --> Controllers[Controllers]
  Controllers --> Services[Business services]
  Services --> Models[Mongoose models]
  Models --> MongoDB[(MongoDB replica set)]
  Services --> Controllers --> APIClient --> UI
```

After sign-in, Redux stores the returned session and persists it in browser local storage. The shared Axios client reads the token from Redux and sends it as a Bearer token on protected requests. Authentication middleware checks the token and current account; role middleware restricts customer, merchant, and Operations routes. The server responds with JSON, and the page updates its tables, balances, or toast feedback. Dashboard and activity pages poll the API every ten seconds.

### Payment to settlement lifecycle

1. Customer submits a merchant, amount, and Food or Water category. The API validates the request and records a `PROVIDER_PENDING` transaction. The wallet and merchant payable balance do not change yet.
2. Operations reviews the pending transaction and chooses to post it or mark it failed. A failed payment stays out of the ledger and does not change balances.
3. When posted, one MongoDB transaction checks and debits the customer wallet, credits the merchant payable balance, writes the matching debit and credit ledger entries, and marks the payment `LEDGER_POSTED`. If any operation fails, MongoDB rolls back the whole update.
4. The merchant portal reads the transaction and payable balance from the API.
5. Operations starts settlement processing. For each merchant, the API groups eligible posted payments into a settlement batch, writes the payable and clearing ledger entries, reduces the payable balance, and links the transactions to the batch atomically.
6. Reconciliation compares ledger debits and credits, funding entries, posted payment totals, settlement totals, and merchant payable balances, then stores a reconciliation result.

Customer wallet credits follow the same atomic approach: the admin action increases the wallet and creates balanced wallet-funding/customer-wallet ledger entries together. These settlement and wallet-funding records are simulation data; no payment provider or bank transfer is contacted.

### How the code is divided

The frontend `features` folders contain role-specific pages and state. Pages use shared domain API modules, so endpoint paths and the Axios client are not duplicated across screens. On the backend, routes map URLs and access rules, controllers translate HTTP input/output, and services own validation and financial workflows. Mongoose models define persisted users, profiles, wallets, transactions, ledger entries, wallet credits, settlements, and reconciliation records.

Customer and merchant dashboards, transaction activity, settlements, ledger, and reconciliation history poll for updates automatically. The frontend uses Redux Toolkit for the authenticated session, persists it in local storage, provides toast notifications and in-app confirmation dialogs, and supports responsive layouts.

## Project guides

- [Frontend README](frontend/README.md): app structure, Redux store, API modules, presentation steps, and frontend commands.
- [Backend README](backend/README.md): setup, configuration, code map, database model, workflows, and endpoint summary.
- [Backend API.md](backend/API.md): route methods, request shapes, access roles, filters, and domain values.

## Source structure

```text
backend/
  app.js, server.js       Express app and process lifecycle
  config/                 MongoDB connection
  controllers/            HTTP handlers
  middleware/             authentication, authorization, errors
  models/                 Mongoose schemas, including merchant sequence counter
  routes/                 REST API routes
  scripts/                demo seed and local MongoDB launcher
  services/               payment, account, settlement, and reconciliation logic
frontend/src/
  app/                    routes and Redux store
  features/               auth, dashboard, customer, merchant, and admin screens
  shared/api/             Axios client and domain API modules
  shared/components/      reusable UI, table, and layout components
  shared/utils/            shared formatting helpers
  styles/                 global and application styles
```

## Useful commands

From `frontend/`:

- `npm run dev` starts Vite.
- `npm run lint` checks the frontend source.
- `npm run build` creates the production bundle in `frontend/dist/`.
- `npm run preview` serves that bundle locally.
- `npm run format` formats frontend source and backend JavaScript and JSON.
- Backend integration scenarios run with `npm test` from `backend/` after starting the local replica set with `npm run db:local`.
