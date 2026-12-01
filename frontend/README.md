# PocketPay Frontend

The frontend is a React single-page app built with Vite. It connects to the Express REST API and provides separate customer, merchant, and operations portals. The interface supports responsive layouts, toast notifications, and in-app confirmation dialogs.

## Start the app

From PowerShell in this folder:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Local development uses `http://localhost:5000/api`; production builds use the hosted API at `https://digital-wallet-settlement.vercel.app/api`. The hosted API health check is `https://digital-wallet-settlement.vercel.app/api/health`. To override the selected address, create `frontend/.env`:

```text
VITE_API_URL=http://localhost:5000/api
```

For Vercel deployment, use this folder as the project root and keep the default Vite build command and `dist` output directory. Production builds use `https://digital-wallet-settlement.vercel.app/api` unless `VITE_API_URL` is configured in the Vercel project. `vercel.json` includes the SPA fallback for direct route navigation. Local development continues to use port 5000 by default.

See the [root README](../README.md) for starting MongoDB and the backend. See [Backend API reference](../backend/API.md) for request routes and roles.

## Portal features

### Customer

- Register with an email address or sign in with the demo credentials.
- View profile, wallet ID, and available balance.
- Choose a merchant, amount, and Food or Water category, then confirm a simulated payment.
- View personal transaction history and payment status.

### Merchant

- View merchant ID, POS status, incoming payments, and payable balance.
- Filter incoming payments by payment status.
- View settlement batches, settlement amounts, and batch references.

### Operations admin

- View customer and merchant directories and create new accounts.
- Add simulated LRD credits to customer wallets from the customer directory.
- Review payment status and post pending payments or mark them failed.
- Process simulated settlement batches.
- Inspect ledger entries and run reconciliation.

| Role | Demo profile | Login | Password |
| --- | --- | --- | --- |
| Customer | Alex Morgan · mobile `231770000001` · wallet `WALLET_DEMO_001` · LRD 25,000.00 starting balance | `alex.morgan@example.test` or `231770000001` | `1234` |
| Merchant | Harbor Market · `mer_demo_001` · RETAIL · phone `231770000002` · POS online | `mer_demo_001` | `1234` |
| Operations admin | Operations Admin · ADMIN role | `admin` | `admin123` |

The login screen's quick demo cards fill these accounts. Customer registration and Operations-created customer accounts use email addresses. New merchant login IDs and merchant IDs are generated in sequence by the backend and displayed in a toast after creation. New customer wallets start at zero. The demo customer wallet is seeded with LRD 25,000.00.

## State, API, and shared components

Redux Toolkit stores the authenticated session. `app/store.js` hydrates the initial session from `localStorage` and persists Redux session changes back to it. `useAuth` exposes login, customer registration, logout, and the current user/session. The Axios client gets its authorization token from Redux and handles expired sessions.

API endpoint calls live in domain modules under `shared/api`: `authApi`, `customerApi`, `merchantApi`, `adminApi`, and `dashboardApi`. Pages call these modules rather than constructing endpoint URLs directly. The shared client centralizes the base URL, authorization header, response unwrapping, and error messages.

Dashboards and live workflow screens poll for updates every ten seconds. Manual refresh buttons are not used. The `Feedback` component renders automatic, dismissible toasts for success and error messages. Irreversible actions use the shared confirmation dialog.

Customer and merchant directories and transaction history tables support server-backed search. Search queries are debounced in the frontend, combined with status filters where available, and applied before pagination in the API so results can be found across pages.

## Frontend request flow

The user interacts with a React page. That page calls a domain API function such as `customerApi` or `adminApi`; the function uses the shared Axios client and sends a JSON request to `http://localhost:5000/api` in local development or `https://digital-wallet-settlement.vercel.app/api` in production. `VITE_API_URL` overrides these defaults. For protected requests, the client reads the JWT from the Redux session and adds an `Authorization: Bearer <token>` header. The API response is returned to the page, which updates local view state and renders the latest values or a toast.

At login, the auth API returns a token and user role. `useAuth` dispatches the session to Redux, and the store persists it to local storage so a page reload keeps the signed-in state. Role-protected routes choose the correct customer, merchant, or Operations pages. If a request reports an expired or invalid session, the shared client clears the session and the user must sign in again. The frontend talks only to the HTTP API; it has no direct MongoDB connection.

### Demonstration flow

1. Register or sign in as a customer with email, then check the wallet balance.
2. Submit a payment to a merchant using an amount and Food or Water category. The transaction appears as `PROVIDER_PENDING`.
3. Sign in as Operations and post the pending transaction or mark it failed. Posting updates the wallet, merchant payable, transaction, and ledger through one backend operation.
4. Sign in as the merchant to view the incoming payment and payable balance.
5. Return to Operations and process settlements. The merchant can then see the simulated settlement batch and its reference.
6. Run reconciliation from Operations and review its status and any discrepancies.

Operations can also create customer accounts by email and add simulated funds from the customer directory. Adding funds updates the displayed wallet balance and creates a corresponding ledger record.

## Source structure

```text
src/
  app/
    App.jsx                 role-protected application routes
    store.js                Redux store and local storage persistence
  features/
    auth/
      pages/                login and customer registration
      state/                auth slice, hook, and expiry listener
    dashboard/              role-aware dashboard
    customer/pages/         payment form and transaction history
    merchant/pages/          incoming payments and settlements
    admin/pages/             directories and operations workflows
  shared/
    api/                     Axios client and domain API modules
    components/              reusable tables, layouts, dialogs, and UI
    utils/                   date and currency formatting
  styles/                    global and application CSS
  assets/                    local visual assets
```

## Demo presentation path

1. Sign in as the customer and create a Food or Water payment.
2. Sign in as Operations and post it to the ledger, or mark it failed.
3. Sign in as the merchant and show the updated payment status and payable balance.
4. In Operations, process eligible settlements.
5. In the merchant portal, show the batch reference and settlement amount.
6. Run reconciliation and show the match result.

## Frontend commands

- `npm run dev`: start the Vite development server.
- `npm run lint`: run ESLint on frontend source.
- `npm run build`: compile the production app into `dist/`.
- `npm run preview`: serve the production build locally.
- `npm run format`: format source code across the frontend and backend JavaScript/JSON files.
