const Merchant = require("../models/Merchant");
const Transaction = require("../models/Transaction");
const Settlement = require("../models/Settlement");
const { httpError, pagination } = require("../utils/http");
const { transactionSearchFilter } = require("./transactionSearch");

async function getMerchant(userId) {
  const merchant = await Merchant.findOne({ user: userId });
  if (!merchant) throw httpError("Merchant profile not found", 404);
  return merchant;
}
async function profile(userId) {
  return getMerchant(userId);
}
async function transactions(userId, query) {
  const merchant = await getMerchant(userId);
  const { page, limit, skip } = pagination(query);
  const filter = {
    merchant: merchant._id,
    ...(await transactionSearchFilter(query.search)),
  };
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
async function settlements(userId, query) {
  const merchant = await getMerchant(userId);
  const { page, limit, skip } = pagination(query);
  const filter = { merchant: merchant._id };
  const [items, total] = await Promise.all([
    Settlement.find(filter)
      .populate("transactions", "transactionId amountMinor purpose createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Settlement.countDocuments(filter),
  ]);
  return {
    settlements: items,
    payableBalanceMinor: merchant.payableBalanceMinor,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
module.exports = { getMerchant, profile, transactions, settlements };
