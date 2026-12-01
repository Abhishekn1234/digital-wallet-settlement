const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const Ledger = require("../models/Ledger");
const { httpError, pagination } = require("../utils/http");
const { transactionSearchFilter } = require("./transactionSearch");

function toMinorUnits(value) {
  const amount = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(amount))
    throw httpError(
      "Enter a valid payment amount with no more than two decimal places",
    );
  const [whole, fraction = ""] = amount.split(".");
  const minorUnits = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(minorUnits) || minorUnits < 1)
    throw httpError("Enter a valid payment amount");
  return minorUnits;
}

async function createPayment(userId, input) {
  const { merchant: merchantId, purpose } = input;
  const amountMinor = toMinorUnits(input.amount);
  if (!mongoose.isValidObjectId(merchantId))
    throw httpError("Choose an active registered merchant");
  if (!["FOOD", "WATER"].includes(purpose))
    throw httpError("Choose Food or Water as the payment category");
  const customer = await Customer.findOne({ user: userId, status: "ACTIVE" });
  const merchant = await Merchant.findOne({
    _id: merchantId,
    status: "ACTIVE",
  });
  if (!customer) throw httpError("Customer profile not found", 404);
  if (!merchant) throw httpError("Choose an active registered merchant");
  const wallet = await Wallet.findOne({
    customer: customer._id,
    status: "ACTIVE",
  });
  if (!wallet) throw httpError("Wallet is unavailable", 409);
  if (wallet.balanceMinor < amountMinor)
    throw httpError("Insufficient wallet balance", 409);

  return Transaction.create({
    transactionId: `TXN_${new mongoose.Types.ObjectId().toString().toUpperCase()}`,
    customer: customer._id,
    merchant: merchant._id,
    wallet: wallet._id,
    amountMinor,
    currency: wallet.currency,
    purpose,
    status: "PROVIDER_PENDING",
  });
}

async function postResult(transactionId, status) {
  if (!["LEDGER_POSTED", "FAILED"].includes(status))
    throw httpError("Status must be LEDGER_POSTED or FAILED");
  if (!mongoose.isValidObjectId(transactionId))
    throw httpError("Transaction not found", 404);
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({
        _id: transactionId,
        status: "PROVIDER_PENDING",
      }).session(session);
      if (!transaction) {
        const found = await Transaction.exists({ _id: transactionId }).session(
          session,
        );
        throw httpError(
          found
            ? "Only pending payments can be processed"
            : "Transaction not found",
          found ? 409 : 404,
        );
      }
      if (status === "LEDGER_POSTED") {
        const wallet = await Wallet.findOneAndUpdate(
          {
            _id: transaction.wallet,
            status: "ACTIVE",
            balanceMinor: { $gte: transaction.amountMinor },
          },
          { $inc: { balanceMinor: -transaction.amountMinor } },
          { returnDocument: "after", session },
        );
        if (!wallet)
          throw httpError(
            "Insufficient wallet balance to post this payment",
            409,
          );
        const merchant = await Merchant.findOneAndUpdate(
          { _id: transaction.merchant, status: "ACTIVE" },
          { $inc: { payableBalanceMinor: transaction.amountMinor } },
          { returnDocument: "after", session },
        );
        if (!merchant) throw httpError("Merchant account is unavailable", 409);
        await Ledger.create(
          [
            {
              entryId: `LEDGER_${transaction.transactionId}_D`,
              transaction: transaction._id,
              accountType: "CUSTOMER_WALLET",
              account: transaction.customer,
              entryType: "DEBIT",
              amountMinor: transaction.amountMinor,
              currency: transaction.currency,
              description: "Customer payment debit",
            },
            {
              entryId: `LEDGER_${transaction.transactionId}_C`,
              transaction: transaction._id,
              accountType: "MERCHANT_PAYABLE",
              account: transaction.merchant,
              entryType: "CREDIT",
              amountMinor: transaction.amountMinor,
              currency: transaction.currency,
              description: "Merchant payable credit",
            },
          ],
          { session, ordered: true },
        );
        transaction.ledgerPostedAt = new Date();
      } else {
        transaction.failureReason = "Payment marked failed by operations";
      }
      transaction.status = status;
      await transaction.save({ session });
      updated = transaction;
    });
  } finally {
    await session.endSession();
  }
  return updated;
}

async function listAllTransactions(query) {
  const { page, limit, skip } = pagination(query);
  const filter = await transactionSearchFilter(query.search);
  if (
    query.status &&
    !["PROVIDER_PENDING", "LEDGER_POSTED", "FAILED"].includes(query.status)
  ) {
    throw httpError("Unsupported transaction status filter");
  }
  if (
    query.status &&
    ["PROVIDER_PENDING", "LEDGER_POSTED", "FAILED"].includes(query.status)
  )
    filter.status = query.status;
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate("customer", "name mobile")
      .populate("merchant", "name businessName merchantId")
      .populate("settlement", "settlementId status processedAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);
  return {
    transactions: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

module.exports = { createPayment, postResult, listAllTransactions };
