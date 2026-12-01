const assert = require("node:assert/strict");
const { after, before, describe, it } = require("node:test");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  "pocketpay-test-secret-that-is-long-enough-for-local-tests";
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI ||
  "mongodb://127.0.0.1:27018/pocketpay_test?replicaSet=rs0";

const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const app = require("../app");
const User = require("../models/User");
const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const Ledger = require("../models/Ledger");
const Settlement = require("../models/Settlement");

const credentials = {
  customer: { email: "customer@example.test", password: "test1234" },
  otherCustomer: { email: "other@example.test", password: "test1234" },
  merchant: { identifier: "mer_test_001", password: "test1234" },
  otherMerchant: { identifier: "mer_test_002", password: "test1234" },
  admin: { identifier: "admin_test", password: "test1234" },
};

let server;
let baseUrl;
let customerToken;
let otherCustomerToken;
let merchantToken;
let otherMerchantToken;
let adminToken;
let customer;
let otherCustomer;
let merchant;
let otherMerchant;
let wallet;
let foodTransactionId;
let waterTransactionId;

async function request(path, { method = "GET", token, body } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, body: await response.json() };
}

async function login(body) {
  const response = await request("/api/auth/login", {
    method: "POST",
    body,
  });
  assert.equal(response.status, 200, response.body.message);
  return response.body.data.token;
}

async function createAccount({ identifier, password, role }) {
  return User.create({ identifier, password, role });
}

describe("Digital wallet and settlement workflow", () => {
  before(async () => {
    const mongoUri = new URL(process.env.MONGO_URI);
    if (
      !["127.0.0.1", "localhost"].includes(mongoUri.hostname) ||
      mongoUri.pathname !== "/pocketpay_test"
    ) {
      throw new Error(
        "Integration tests only run against the local pocketpay_test database",
      );
    }

    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    await mongoose.connection.dropDatabase();
    await Promise.all([
      User.init(),
      Customer.init(),
      Merchant.init(),
      Wallet.init(),
      Transaction.init(),
      Ledger.init(),
      Settlement.init(),
    ]);

    const [customerUser, otherCustomerUser, merchantUser, otherMerchantUser] =
      await Promise.all([
        createAccount({
          identifier: credentials.customer.email,
          password: credentials.customer.password,
          role: "CUSTOMER",
        }),
        createAccount({
          identifier: credentials.otherCustomer.email,
          password: credentials.otherCustomer.password,
          role: "CUSTOMER",
        }),
        createAccount({
          identifier: credentials.merchant.identifier,
          password: credentials.merchant.password,
          role: "MERCHANT",
        }),
        createAccount({
          identifier: credentials.otherMerchant.identifier,
          password: credentials.otherMerchant.password,
          role: "MERCHANT",
        }),
      ]);
    const adminUser = await createAccount({
      identifier: credentials.admin.identifier,
      password: credentials.admin.password,
      role: "ADMIN",
    });

    [customer, otherCustomer] = await Customer.create([
      {
        user: customerUser._id,
        name: "Test Customer",
        email: credentials.customer.email,
        mobile: "231770000101",
      },
      {
        user: otherCustomerUser._id,
        name: "Other Customer",
        email: credentials.otherCustomer.email,
        mobile: "231770000102",
      },
    ]);
    [merchant, otherMerchant] = await Merchant.create([
      {
        user: merchantUser._id,
        merchantId: credentials.merchant.identifier,
        name: "Test Merchant",
        businessName: "Test Merchant Shop",
        phone: "231770000201",
      },
      {
        user: otherMerchantUser._id,
        merchantId: credentials.otherMerchant.identifier,
        name: "Other Merchant",
        businessName: "Other Merchant Shop",
        phone: "231770000202",
      },
    ]);
    const createdWallets = await Wallet.create([
      {
        customer: customer._id,
        walletId: "WALLET_TEST_001",
        balanceMinor: 50000,
      },
      {
        customer: otherCustomer._id,
        walletId: "WALLET_TEST_002",
        balanceMinor: 50000,
      },
    ]);
    [wallet] = createdWallets;
    const otherWallet = createdWallets[1];

    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    [customerToken, otherCustomerToken, merchantToken, otherMerchantToken] =
      await Promise.all([
        login({ email: credentials.customer.email, password: "test1234" }),
        login({ email: credentials.otherCustomer.email, password: "test1234" }),
        login(credentials.merchant),
        login(credentials.otherMerchant),
      ]);
    adminToken = await login(credentials.admin);

    await Transaction.create({
      transactionId: "TXN_OTHER_CUSTOMER",
      customer: otherCustomer._id,
      merchant: otherMerchant._id,
      wallet: otherWallet._id,
      amountMinor: 200,
      currency: "LRD",
      purpose: "FOOD",
      status: "PROVIDER_PENDING",
    });
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  it("authenticates all roles and rejects invalid credentials", async () => {
    assert.ok(customerToken);
    assert.ok(merchantToken);
    assert.ok(adminToken);
    const customerLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: credentials.customer.email, password: "test1234" },
    });
    assert.equal(
      customerLogin.body.data.user.email,
      credentials.customer.email,
    );
    assert.equal("password" in customerLogin.body.data.user, false);
    const invalid = await request("/api/auth/login", {
      method: "POST",
      body: { email: credentials.customer.email, password: "incorrect" },
    });
    assert.equal(invalid.status, 401);
  });

  it("validates customer registration email and phone fields", async () => {
    const invalidEmail = await request("/api/auth/register", {
      method: "POST",
      body: {
        name: "New Customer",
        email: "not-an-email",
        password: "test1234",
        mobile: "231770000501",
      },
    });
    assert.equal(invalidEmail.status, 400);

    const invalidPhone = await request("/api/auth/register", {
      method: "POST",
      body: {
        name: "New Customer",
        email: "new@example.test",
        password: "test1234",
        mobile: "phone-number",
      },
    });
    assert.equal(invalidPhone.status, 400);

    const registered = await request("/api/auth/register", {
      method: "POST",
      body: {
        name: "New Customer",
        email: "new@example.test",
        password: "test1234",
        mobile: "+231 (77) 000-0501",
      },
    });
    assert.equal(registered.status, 201);
    assert.equal(registered.body.data.customer.email, "new@example.test");
    assert.equal(registered.body.data.customer.mobile, "+231770000501");
    assert.equal(registered.body.data.wallet.balanceMinor, 0);
  });

  it("opens each role dashboard and blocks unauthorized access", async () => {
    for (const token of [customerToken, merchantToken, adminToken]) {
      const response = await request("/api/dashboard", { token });
      assert.equal(response.status, 200);
    }
    assert.equal(
      (await request("/api/admin/customers", { token: customerToken })).status,
      403,
    );
    assert.equal(
      (await request("/api/admin/customers", { token: merchantToken })).status,
      403,
    );
    assert.equal(
      (await request("/api/merchant/profile", { token: customerToken })).status,
      403,
    );
    assert.equal((await request("/api/admin/customers")).status, 401);
    assert.equal(
      (
        await request("/api/admin/customers", {
          token: "invalid.expired.token",
        })
      ).status,
      401,
    );
    const expiredToken = jwt.sign(
      { id: "507f1f77bcf86cd799439011", role: "ADMIN" },
      process.env.JWT_SECRET,
      {
        expiresIn: "-1s",
        issuer: "pocketpay-api",
        audience: "pocketpay-client",
      },
    );
    assert.equal(
      (
        await request("/api/admin/customers", {
          token: expiredToken,
        })
      ).status,
      401,
    );
  });

  it("creates pending Food and Water payments and rejects invalid amounts", async () => {
    const food = await request("/api/customer/payments", {
      method: "POST",
      token: customerToken,
      body: { merchant: merchant._id, amount: 12.5, purpose: "FOOD" },
    });
    const water = await request("/api/customer/payments", {
      method: "POST",
      token: customerToken,
      body: { merchant: merchant._id, amount: 8, purpose: "WATER" },
    });
    assert.equal(food.status, 201);
    assert.equal(water.status, 201);
    foodTransactionId = food.body.data._id;
    waterTransactionId = water.body.data._id;
    assert.equal(food.body.data.status, "PROVIDER_PENDING");
    assert.equal(water.body.data.status, "PROVIDER_PENDING");

    for (const amount of [0, -1, "abc", 1.001]) {
      const invalid = await request("/api/customer/payments", {
        method: "POST",
        token: customerToken,
        body: { merchant: merchant._id, amount, purpose: "FOOD" },
      });
      assert.equal(invalid.status, 400);
    }
    const unsupportedCategory = await request("/api/customer/payments", {
      method: "POST",
      token: customerToken,
      body: { merchant: merchant._id, amount: 1, purpose: "OTHER" },
    });
    assert.equal(unsupportedCategory.status, 400);
    const insufficientFunds = await request("/api/customer/payments", {
      method: "POST",
      token: customerToken,
      body: { merchant: merchant._id, amount: 501, purpose: "FOOD" },
    });
    assert.equal(insufficientFunds.status, 409);
  });

  it("shows each customer and merchant only their own transaction records", async () => {
    const [
      customerTransactions,
      merchantTransactions,
      otherCustomerRows,
      otherMerchantRows,
    ] = await Promise.all([
      request("/api/customer/transactions", { token: customerToken }),
      request("/api/merchant/transactions", { token: merchantToken }),
      request("/api/customer/transactions", { token: otherCustomerToken }),
      request("/api/merchant/transactions", { token: otherMerchantToken }),
    ]);
    assert.equal(customerTransactions.status, 200);
    assert.deepEqual(
      customerTransactions.body.data.transactions
        .map((item) => item._id)
        .sort(),
      [foodTransactionId, waterTransactionId].sort(),
    );
    assert.deepEqual(
      merchantTransactions.body.data.transactions
        .map((item) => item._id)
        .sort(),
      [foodTransactionId, waterTransactionId].sort(),
    );
    assert.equal(otherCustomerRows.body.data.transactions.length, 1);
    assert.equal(otherMerchantRows.body.data.transactions.length, 1);
  });

  it("posts successful payments once and leaves failed payment balances unchanged", async () => {
    const initialMerchant = await Merchant.findById(merchant._id);
    const success = await request(
      `/api/admin/transactions/${foodTransactionId}`,
      {
        method: "PATCH",
        token: adminToken,
        body: { status: "LEDGER_POSTED" },
      },
    );
    assert.equal(success.status, 200);
    const failed = await request(
      `/api/admin/transactions/${waterTransactionId}`,
      {
        method: "PATCH",
        token: adminToken,
        body: { status: "FAILED" },
      },
    );
    assert.equal(failed.status, 200);

    const [updatedWallet, updatedMerchant, entries] = await Promise.all([
      Wallet.findById(wallet._id),
      Merchant.findById(merchant._id),
      Ledger.find({
        transaction: { $in: [foodTransactionId, waterTransactionId] },
      }),
    ]);
    assert.equal(updatedWallet.balanceMinor, 50000 - 1250);
    assert.equal(
      updatedMerchant.payableBalanceMinor - initialMerchant.payableBalanceMinor,
      1250,
    );
    assert.equal(entries.length, 2);

    const duplicate = await request(
      `/api/admin/transactions/${foodTransactionId}`,
      {
        method: "PATCH",
        token: adminToken,
        body: { status: "LEDGER_POSTED" },
      },
    );
    assert.equal(duplicate.status, 409);
    assert.equal(
      (await Merchant.findById(merchant._id)).payableBalanceMinor,
      1250,
    );
  });

  it("searches transactions by customer and merchant details", async () => {
    const byCustomer = await request(
      "/api/admin/transactions?search=Test%20Customer",
      { token: adminToken },
    );
    const byMerchant = await request(
      "/api/admin/transactions?search=Test%20Merchant%20Shop",
      { token: adminToken },
    );
    const customerDirectory = await request(
      "/api/admin/customers?search=Test%20Customer",
      { token: adminToken },
    );
    const merchantDirectory = await request(
      "/api/admin/merchants?search=Test%20Merchant%20Shop",
      { token: adminToken },
    );
    assert.equal(byCustomer.status, 200);
    assert.equal(byMerchant.status, 200);
    assert.equal(customerDirectory.status, 200);
    assert.equal(merchantDirectory.status, 200);
    assert.equal(byCustomer.body.data.pagination.total, 2);
    assert.equal(byMerchant.body.data.pagination.total, 2);
    assert.equal(customerDirectory.body.data.pagination.total, 1);
    assert.equal(merchantDirectory.body.data.pagination.total, 1);
  });

  it("settles posted payments once and reconciles the ledger", async () => {
    const first = await request("/api/admin/settlements", {
      method: "POST",
      token: adminToken,
      body: {},
    });
    const duplicate = await request("/api/admin/settlements", {
      method: "POST",
      token: adminToken,
      body: {},
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.data.count, 1);
    assert.equal(
      first.body.data.batches[0].status,
      "SETTLEMENT_SIMULATED_ONLY",
    );
    assert.equal(duplicate.status, 201);
    assert.equal(duplicate.body.data.count, 0);
    assert.equal(
      (await Merchant.findById(merchant._id)).payableBalanceMinor,
      0,
    );

    const reconciliation = await request("/api/admin/reconciliation", {
      method: "POST",
      token: adminToken,
      body: {},
    });
    assert.equal(reconciliation.status, 201);
    assert.equal(reconciliation.body.data.status, "MATCHED");
  });
});
