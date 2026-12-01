const Customer = require("../models/Customer");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const Merchant = require("../models/Merchant");
const { httpError, pagination } = require("../utils/http");
const { transactionSearchFilter } = require("./transactionSearch");

async function getCustomer(userId) {
  const customer = await Customer.findOne({ user: userId, status: "ACTIVE" });
  if (!customer) throw httpError("Customer profile not found", 404);
  return customer;
}
async function profile(user) {
  const customer = await getCustomer(user._id);
  return {
    ...customer.toObject(),
    email: customer.email || user.identifier,
    role: user.role,
  };
}
async function wallet(userId) {
  const customer = await getCustomer(userId);
  const result = await Wallet.findOne({ customer: customer._id });
  if (!result) throw httpError("Wallet not found", 404);
  return result;
}
async function merchants() {
  return Merchant.find({ status: "ACTIVE" })
    .select("merchantId name businessName category")
    .sort({ businessName: 1 })
    .lean();
}
async function transactions(userId, query) {
  const customer = await getCustomer(userId);
  const { page, limit, skip } = pagination(query);
  const filter = {
    customer: customer._id,
    ...(await transactionSearchFilter(query.search)),
  };
  if (
    query.status &&
    !["PROVIDER_PENDING", "LEDGER_POSTED", "FAILED"].includes(query.status)
  ) {
    throw httpError("Unsupported transaction status filter");
  }
  if (query.status) filter.status = query.status;
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate("merchant", "merchantId businessName name")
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
async function transaction(userId, id) {
  const customer = await getCustomer(userId);
  const item = await Transaction.findOne({ _id: id, customer: customer._id })
    .populate("merchant", "merchantId businessName name")
    .lean();
  if (!item) throw httpError("Transaction not found", 404);
  return item;
}

module.exports = {
  getCustomer,
  profile,
  wallet,
  merchants,
  transactions,
  transaction,
};
