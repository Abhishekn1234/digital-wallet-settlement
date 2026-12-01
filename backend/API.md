# PocketPay REST API

Base URL: http://localhost:5000/api

Protected routes require Authorization: Bearer <token>. Successful responses use { success, message, data }; errors use { success: false, message }. List endpoints accept page (default 1) and limit (default 20, maximum 100). Customer, merchant, and transaction list endpoints also accept a search query; transaction lists retain the optional status filter.

## Authentication

| Method | Path | Access | Request |
| --- | --- | --- | --- |
| POST | /auth/login | Public | { email, password } for customers; { identifier, password } for merchant/admin |
| POST | /auth/register | Public | { name, email, password, mobile, address? } |
| GET | /auth/me | Any signed-in role | Bearer token |

Login returns a JWT token and the authenticated user. Registration only creates customer accounts; merchant and admin accounts are provisioned separately.

## Shared routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | /health | Public | API health |
| GET | /dashboard | Any signed-in role | Role-specific dashboard summary |

## Customer routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | /customer/profile | Customer | Own profile |
| GET | /customer/wallet | Customer | Own wallet and available balance |
| GET | /customer/merchants or /merchants | Customer | Active merchant choices |
| POST | /customer/payments | Customer | Confirm a payment |
| GET | /customer/transactions | Customer | Own paginated payment history |
| GET | /customer/transactions/:id | Customer | Own payment detail |

Payment body: { merchant: "<merchant Mongo ID>", amount: 125.50, purpose: "FOOD" }. purpose must be FOOD or WATER. Amounts are stored as integer minor units in LRD. New payments start as PROVIDER_PENDING.

## Merchant routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | /merchant/profile | Merchant | Own business profile, POS state, payable balance |
| GET | /merchant/transactions | Merchant | Own incoming payments; optional status filter |
| GET | /merchant/settlements | Merchant | Own simulated batches and history |

Transactions have a populated settlement field containing the batch reference and status after inclusion in a batch.

## Admin / Operations routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | /admin/customers | Admin | Paginated customer directory |
| POST | /admin/customers | Admin | Create a customer, profile, and empty wallet |
| POST | /admin/customers/:id/wallet/credits | Admin | Add a simulated credit to a customer's wallet |
| GET | /admin/merchants | Admin | Paginated merchant directory |
| POST | /admin/merchants | Admin | Create a merchant account |
| GET | /admin/users | Admin | Paginated users; optional role filter |
| GET | /admin/transactions | Admin | All transactions; optional status filter |
| PATCH | /admin/transactions/:id | Admin | Simulate provider result |
| GET | /admin/ledger | Admin | Paginated ledger entries |
| GET | /admin/settlements | Admin | Paginated settlement batches |
| POST | /admin/settlements | Admin | Process all eligible merchant batches |
| GET | /admin/reconciliation | Admin | Reconciliation history |
| POST | /admin/reconciliation | Admin | Run reconciliation |

Payment result body: { status: "LEDGER_POSTED" } or { status: "FAILED" }. Only PROVIDER_PENDING transactions can be processed. Posting and settlement operations use MongoDB transactions.

Customer creation body: { email, password, name, mobile, address? }. Merchant creation body: { password, name, businessName, phone, category? }. Customer emails are validated, normalized to lowercase, unique, and used to sign in. Customer mobile numbers and merchant phone numbers accept optional international `+` and common spaces, parentheses, or hyphens; they must contain 7 to 15 digits and are stored normalized. Merchant IDs and login IDs are generated in sequence as mer_demo_001, mer_demo_002, and so on. New accounts are active by default. Customer wallets start with a zero balance. For backward compatibility, the seeded demo customer also accepts the legacy account ID 231770000001.

Wallet credit body: { amount: 25.50, memo?: "Demo opening funds" }. The amount is in LRD, must be positive, and can have at most two decimal places. The credit, wallet balance update, and balanced wallet funding/customer wallet ledger entries commit together. The endpoint is admin-only and does not move real money.

## Domain values

- Roles: CUSTOMER, MERCHANT, ADMIN
- Payment statuses: PROVIDER_PENDING, LEDGER_POSTED, FAILED
- Categories: FOOD, WATER
- Settlement status: SETTLEMENT_SIMULATED_ONLY
