const mongoose = require("mongoose");
const User = require("../models/User");
const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");
const Transaction = require("../models/Transaction");
const Ledger = require("../models/Ledger");
const Settlement = require("../models/Settlement");
const Reconciliation = require("../models/Reconciliation");
const Wallet = require("../models/Wallet");
const Counter = require("../models/Counter");
const WalletCredit = require("../models/WalletCredit");
const { httpError, pagination } = require("../utils/http");
const { escapeRegex } = require("../utils/validation");
const {
  normalizeEmail,
  isValidEmail,
  normalizePhone,
} = require("../utils/validation");

function toMinorUnits(value) {
  const amount = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(amount))
    throw httpError("Enter an amount with no more than two decimal places");
  const [whole, fraction = ""] = amount.split(".");
  const minorUnits = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(minorUnits) || minorUnits < 1)
    throw httpError("Enter a wallet credit greater than zero");
  return minorUnits;
}

async function addCustomerWalletCredit(customerId, input, adminId) {
  if (!mongoose.isValidObjectId(customerId))
    throw httpError("Customer account was not found", 404);
  const amountMinor = toMinorUnits(input?.amount);
  const memo = typeof input?.memo === "string" ? input.memo.trim() : "";
  if (memo.length > 160)
    throw httpError("The credit note must be 160 characters or fewer");

  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const customer = await Customer.findOne({
        _id: customerId,
        status: "ACTIVE",
      }).session(session);
      if (!customer)
        throw httpError("Active customer account was not found", 404);
      const wallet = await Wallet.findOne({
        customer: customer._id,
        status: "ACTIVE",
      }).session(session);
      if (!wallet) throw httpError("Active customer wallet was not found", 409);
      if (!Number.isSafeInteger(wallet.balanceMinor + amountMinor))
        throw httpError("Wallet balance exceeds the supported limit", 409);

      const creditId = `WCR_${new mongoose.Types.ObjectId().toString().toUpperCase()}`;
      const [credit] = await WalletCredit.create(
        [
          {
            creditId,
            customer: customer._id,
            wallet: wallet._id,
            amountMinor,
            currency: wallet.currency,
            createdBy: adminId,
            memo,
          },
        ],
        { session },
      );
      const walletUpdate = await Wallet.updateOne(
        { _id: wallet._id, status: "ACTIVE" },
        { $inc: { balanceMinor: amountMinor } },
        { session },
      );
      if (walletUpdate.modifiedCount !== 1)
        throw httpError("Wallet changed while applying the credit", 409);

      await Ledger.create(
        [
          {
            entryId: `LEDGER_${creditId}_FUNDING_D`,
            walletCredit: credit._id,
            accountType: "WALLET_FUNDING",
            account: credit._id,
            entryType: "DEBIT",
            amountMinor,
            currency: wallet.currency,
            description: memo || "Simulated wallet funding source",
          },
          {
            entryId: `LEDGER_${creditId}_CUSTOMER_C`,
            walletCredit: credit._id,
            accountType: "CUSTOMER_WALLET",
            account: customer._id,
            entryType: "CREDIT",
            amountMinor,
            currency: wallet.currency,
            description: memo || "Simulated customer wallet credit",
          },
        ],
        { session, ordered: true },
      );
      const updatedWallet = await Wallet.findById(wallet._id).session(session);
      result = { credit, wallet: updatedWallet };
    });
  } finally {
    await session.endSession();
  }
  return result;
}

async function createCustomer(input) {
  const { email, password, name, mobile, address = "" } = input || {};
  const normalizedEmail = normalizeEmail(email);
  const normalizedMobile = normalizePhone(mobile);
  if (
    ![normalizedEmail, password, name, mobile].every(
      (value) => typeof value === "string" && value.trim(),
    )
  )
    throw httpError("Email, password, name, and mobile are required");
  if (!isValidEmail(normalizedEmail))
    throw httpError("Enter a valid email address");
  if (!normalizedMobile)
    throw httpError("Enter a valid mobile number with 7 to 15 digits");
  if (password.length < 4)
    throw httpError("Password must contain at least 4 characters");
  const [existingUser, existingCustomer, existingMobile] = await Promise.all([
    User.exists({ identifier: normalizedEmail }),
    Customer.exists({ email: normalizedEmail }),
    Customer.exists({ mobile: normalizedMobile }),
  ]);
  if (existingUser || existingCustomer)
    throw httpError("Email already exists", 409);
  if (existingMobile) throw httpError("Mobile number already exists", 409);

  const session = await mongoose.startSession();
  let customer;
  try {
    await session.withTransaction(async () => {
      const [user] = await User.create(
        [
          {
            identifier: normalizedEmail,
            displayName: name.trim(),
            password,
            role: "CUSTOMER",
          },
        ],
        { session },
      );
      [customer] = await Customer.create(
        [
          {
            user: user._id,
            name: name.trim(),
            email: normalizedEmail,
            mobile: normalizedMobile,
            address: typeof address === "string" ? address.trim() : "",
          },
        ],
        { session },
      );
      await Wallet.create(
        [
          {
            customer: customer._id,
            walletId: `WALLET_${user._id}`,
            balanceMinor: 0,
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  return customer;
}

async function createMerchant(input) {
  const {
    password,
    name,
    businessName,
    phone,
    category = "GENERAL",
  } = input || {};
  const normalizedPhone = normalizePhone(phone);
  if (
    ![password, name, businessName, phone].every(
      (value) => typeof value === "string" && value.trim(),
    )
  )
    throw httpError(
      "Password, contact name, business name, and phone are required",
    );
  if (!normalizedPhone)
    throw httpError("Enter a valid phone number with 7 to 15 digits");
  if (password.length < 4)
    throw httpError("Password must contain at least 4 characters");
  const session = await mongoose.startSession();
  let merchant;
  try {
    await session.withTransaction(async () => {
      const numberedMerchants = await Merchant.find({
        merchantId: /^mer_demo_\d+$/,
      })
        .select("merchantId")
        .session(session)
        .lean();
      const highestSequence = numberedMerchants.reduce((highest, item) => {
        const sequence = Number(item.merchantId.slice("mer_demo_".length));
        return Number.isFinite(sequence)
          ? Math.max(highest, sequence)
          : highest;
      }, 0);
      await Counter.updateOne(
        { _id: "merchant" },
        { $max: { sequence: highestSequence } },
        { upsert: true, session },
      );
      const counter = await Counter.findOneAndUpdate(
        { _id: "merchant" },
        { $inc: { sequence: 1 } },
        { returnDocument: "after", session },
      );
      const merchantId =
        "mer_demo_" + String(counter.sequence).padStart(3, "0");
      const [user] = await User.create(
        [
          {
            identifier: merchantId,
            displayName: businessName.trim(),
            password,
            role: "MERCHANT",
          },
        ],
        { session },
      );
      [merchant] = await Merchant.create(
        [
          {
            user: user._id,
            merchantId: merchantId.trim(),
            name: name.trim(),
            businessName: businessName.trim(),
            phone: normalizedPhone,
            category:
              typeof category === "string" && category.trim()
                ? category.trim()
                : "GENERAL",
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  return merchant;
}

async function dashboard(user) {
  const [
    customers,
    merchants,
    transactionCount,
    successful,
    pending,
    recentTransactions,
    recentSettlements,
    settlementCount,
    settlementTotal,
  ] = await Promise.all([
    Customer.countDocuments(),
    Merchant.countDocuments(),
    Transaction.countDocuments(),
    Transaction.countDocuments({ status: "LEDGER_POSTED" }),
    Transaction.countDocuments({ status: "PROVIDER_PENDING" }),
    Transaction.find()
      .populate("customer", "name mobile")
      .populate("merchant", "name businessName merchantId")
      .populate("settlement", "settlementId status processedAt")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Settlement.find()
      .populate("merchant", "merchantId businessName name")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Settlement.countDocuments(),
    Settlement.aggregate([
      { $group: { _id: null, total: { $sum: "$totalAmountMinor" } } },
    ]),
  ]);
  return {
    profile: { name: "Operations team", identifier: user.identifier },
    balanceMinor: settlementTotal[0]?.total || 0,
    stats: [
      {
        label: "Total customers",
        value: customers,
        helper: "Registered accounts",
      },
      {
        label: "Total merchants",
        value: merchants,
        helper: "Registered businesses",
      },
      {
        label: "Total transactions",
        value: transactionCount,
        helper: `${pending} awaiting review`,
      },
      {
        label: "Successful transactions",
        value: successful,
        helper: "Posted to ledger",
      },
      {
        label: "Settlements processed",
        value: settlementCount,
        helper: "Simulated batches",
      },
      {
        label: "Settlement total",
        value: settlementTotal[0]?.total || 0,
        money: true,
        helper: "No real transfer made",
      },
    ],
    transactions: recentTransactions,
    settlements: recentSettlements,
  };
}

async function customers(query) {
  const { page, limit, skip } = pagination(query);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const filter = search
    ? {
        $or: [
          { name: new RegExp(escapeRegex(search), "i") },
          { email: new RegExp(escapeRegex(search), "i") },
          { mobile: new RegExp(escapeRegex(search), "i") },
        ],
      }
    : {};
  if (search) {
    const matchingUsers = await User.find({
      identifier: new RegExp(escapeRegex(search), "i"),
      role: "CUSTOMER",
    })
      .select("_id")
      .lean();
    if (matchingUsers.length)
      filter.$or.push({ user: { $in: matchingUsers.map((user) => user._id) } });
  }
  const [items, total] = await Promise.all([
    Customer.find(filter)
      .populate("user", "identifier isActive")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Customer.countDocuments(filter),
  ]);
  const wallets = await Wallet.find({
    customer: { $in: items.map((customer) => customer._id) },
  })
    .select("customer walletId balanceMinor currency status")
    .lean();
  const walletByCustomer = new Map(
    wallets.map((wallet) => [String(wallet.customer), wallet]),
  );
  return {
    customers: items.map((customer) => ({
      ...customer,
      wallet: walletByCustomer.get(String(customer._id)) || null,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
async function merchants(query) {
  const { page, limit, skip } = pagination(query);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const filter = search
    ? {
        $or: [
          { name: new RegExp(escapeRegex(search), "i") },
          { businessName: new RegExp(escapeRegex(search), "i") },
          { merchantId: new RegExp(escapeRegex(search), "i") },
          { phone: new RegExp(escapeRegex(search), "i") },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    Merchant.find(filter)
      .populate("user", "identifier isActive")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Merchant.countDocuments(filter),
  ]);
  return {
    merchants: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
async function users(query) {
  const { page, limit, skip } = pagination(query);
  const filter = {};
  if (["CUSTOMER", "MERCHANT", "ADMIN"].includes(query.role))
    filter.role = query.role;
  const [items, total] = await Promise.all([
    User.find(filter)
      .select("identifier role isActive createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  return {
    users: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
async function ledger(query) {
  const { page, limit, skip } = pagination(query);
  const [items, total] = await Promise.all([
    Ledger.find()
      .populate("transaction", "transactionId")
      .populate("walletCredit", "creditId")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Ledger.countDocuments(),
  ]);
  return {
    entries: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
async function settlements(query) {
  const { page, limit, skip } = pagination(query);
  const [items, total] = await Promise.all([
    Settlement.find()
      .populate("merchant", "merchantId businessName name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Settlement.countDocuments(),
  ]);
  return {
    settlements: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function processSettlementBatch() {
  const session = await mongoose.startSession();
  const batches = [];
  try {
    await session.withTransaction(async () => {
      batches.length = 0;
      const merchants = await Merchant.find({
        status: "ACTIVE",
        payableBalanceMinor: { $gt: 0 },
      }).session(session);
      for (const merchant of merchants) {
        const pending = await Transaction.find({
          merchant: merchant._id,
          status: "LEDGER_POSTED",
          settlement: null,
        }).session(session);
        if (!pending.length) continue;
        const total = pending.reduce((sum, tx) => sum + tx.amountMinor, 0);
        if (merchant.payableBalanceMinor < total)
          throw httpError(
            `Merchant payable balance mismatch for ${merchant.merchantId}`,
            409,
          );
        const settlementId = `STL_${new mongoose.Types.ObjectId().toString().toUpperCase()}`;
        const [batch] = await Settlement.create(
          [
            {
              settlementId,
              merchant: merchant._id,
              transactions: pending.map((tx) => tx._id),
              totalAmountMinor: total,
              currency: pending[0].currency,
              status: "SETTLEMENT_SIMULATED_ONLY",
              processedAt: new Date(),
              description:
                "Simulated settlement batch; no external transfer made",
            },
          ],
          { session },
        );
        const settlementEntries = pending.flatMap((tx) => [
          {
            entryId: `LEDGER_${tx.transactionId}_SETTLEMENT_D`,
            transaction: tx._id,
            accountType: "MERCHANT_PAYABLE",
            account: merchant._id,
            entryType: "DEBIT",
            amountMinor: tx.amountMinor,
            currency: tx.currency,
            description: `Payable included in ${settlementId}`,
          },
          {
            entryId: `LEDGER_${tx.transactionId}_SETTLEMENT_C`,
            transaction: tx._id,
            accountType: "SETTLEMENT_CLEARING",
            account: batch._id,
            entryType: "CREDIT",
            amountMinor: tx.amountMinor,
            currency: tx.currency,
            description: `Simulated settlement clearing for ${settlementId}`,
          },
        ]);
        await Ledger.create(settlementEntries, { session, ordered: true });
        const payableUpdate = await Merchant.updateOne(
          { _id: merchant._id, payableBalanceMinor: { $gte: total } },
          { $inc: { payableBalanceMinor: -total } },
          { session },
        );
        if (payableUpdate.modifiedCount !== 1)
          throw httpError(
            "Merchant payable balance changed; retry settlement",
            409,
          );
        const txUpdate = await Transaction.updateMany(
          { _id: { $in: pending.map((tx) => tx._id) }, settlement: null },
          { $set: { settlement: batch._id } },
          { session },
        );
        if (txUpdate.modifiedCount !== pending.length)
          throw httpError("Transactions changed; retry settlement", 409);
        batches.push(batch);
      }
    });
  } finally {
    await session.endSession();
  }
  return { batches, count: batches.length };
}

async function reconcile() {
  const session = await mongoose.startSession();
  let reconciliation;
  try {
    await session.withTransaction(async () => {
      const entries = await Ledger.aggregate([
        {
          $group: {
            _id: { accountType: "$accountType", entryType: "$entryType" },
            total: { $sum: "$amountMinor" },
          },
        },
      ]).session(session);
      const postedPayments = await Ledger.aggregate([
        { $match: { accountType: "CUSTOMER_WALLET", entryType: "DEBIT" } },
        { $group: { _id: null, total: { $sum: "$amountMinor" } } },
      ]).session(session);
      const settlementTotals = await Settlement.aggregate([
        { $group: { _id: null, total: { $sum: "$totalAmountMinor" } } },
      ]).session(session);
      const settledTransactions = await Transaction.find({
        settlement: { $ne: null },
      })
        .select("amountMinor settlement")
        .session(session)
        .lean();
      const payableAccounts = await Ledger.aggregate([
        { $match: { accountType: "MERCHANT_PAYABLE" } },
        {
          $group: {
            _id: { account: "$account", entryType: "$entryType" },
            total: { $sum: "$amountMinor" },
          },
        },
      ]).session(session);
      const ledgerCount = await Ledger.countDocuments().session(session);
      const postedCount = await Transaction.countDocuments({
        status: "LEDGER_POSTED",
      }).session(session);
      const merchants = await Merchant.find()
        .select("_id payableBalanceMinor")
        .session(session)
        .lean();

      const totalFor = (accountType, entryType) =>
        entries.find(
          (entry) =>
            entry._id.accountType === accountType &&
            entry._id.entryType === entryType,
        )?.total || 0;
      const debit = entries
        .filter((entry) => entry._id.entryType === "DEBIT")
        .reduce((sum, entry) => sum + entry.total, 0);
      const credit = entries
        .filter((entry) => entry._id.entryType === "CREDIT")
        .reduce((sum, entry) => sum + entry.total, 0);
      const settledTotal = settledTransactions.reduce(
        (sum, tx) => sum + tx.amountMinor,
        0,
      );
      const settlementTotal = settlementTotals[0]?.total || 0;
      const postedAmount = postedPayments[0]?.total || 0;
      const payableDebits = totalFor("MERCHANT_PAYABLE", "DEBIT");
      const clearingCredits = totalFor("SETTLEMENT_CLEARING", "CREDIT");
      const discrepancies = [];

      if (debit !== credit)
        discrepancies.push("Ledger debits and credits do not balance");
      if (
        totalFor("WALLET_FUNDING", "DEBIT") !==
        totalFor("CUSTOMER_WALLET", "CREDIT")
      )
        discrepancies.push(
          "Wallet funding debits do not match customer wallet credits",
        );
      if (settledTotal !== settlementTotal)
        discrepancies.push(
          "Settlement batch totals do not match linked transactions",
        );
      if (postedAmount !== totalFor("MERCHANT_PAYABLE", "CREDIT"))
        discrepancies.push(
          "Customer wallet debits do not match merchant payable credits",
        );
      if (
        payableDebits !== clearingCredits ||
        payableDebits !== settlementTotal
      )
        discrepancies.push(
          "Settlement ledger entries do not match settlement batches",
        );

      const payableByMerchant = new Map();
      for (const entry of payableAccounts) {
        const key = String(entry._id.account);
        const previous = payableByMerchant.get(key) || 0;
        payableByMerchant.set(
          key,
          previous +
            (entry._id.entryType === "CREDIT" ? entry.total : -entry.total),
        );
      }
      if (
        merchants.some(
          (merchant) =>
            (payableByMerchant.get(String(merchant._id)) || 0) !==
            merchant.payableBalanceMinor,
        )
      ) {
        discrepancies.push(
          "Merchant payable balances do not match ledger account balances",
        );
      }

      [reconciliation] = await Reconciliation.create(
        [
          {
            reconciliationId: `REC_${new mongoose.Types.ObjectId().toString().toUpperCase()}`,
            totalTransactions: postedCount,
            totalLedgerEntries: ledgerCount,
            transactionAmountMinor: postedAmount,
            ledgerDebitMinor: debit,
            ledgerCreditMinor: credit,
            settlementAmountMinor: settlementTotal,
            status: discrepancies.length ? "MISMATCHED" : "MATCHED",
            discrepancies,
            checkedAt: new Date(),
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  return reconciliation;
}
async function reconciliationHistory(query) {
  const { page, limit, skip } = pagination(query);
  const [items, total] = await Promise.all([
    Reconciliation.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Reconciliation.countDocuments(),
  ]);
  return {
    reconciliations: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

module.exports = {
  dashboard,
  addCustomerWalletCredit,
  createCustomer,
  createMerchant,
  customers,
  merchants,
  users,
  ledger,
  settlements,
  processSettlementBatch,
  reconcile,
  reconciliationHistory,
};
