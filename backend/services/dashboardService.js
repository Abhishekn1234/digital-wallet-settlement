const Transaction = require("../models/Transaction");
const Settlement = require("../models/Settlement");
const customerService = require("./customerService");
const merchantService = require("./merchantService");
const adminService = require("./adminService");

async function customerDashboard(user) {
  const customer = await customerService.getCustomer(user._id);
  const filter = { customer: customer._id };
  const [wallet, recent, total, successful, pending] = await Promise.all([
    customerService.wallet(user._id),
    Transaction.find(filter)
      .populate("merchant", "merchantId businessName name")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Transaction.countDocuments(filter),
    Transaction.countDocuments({ ...filter, status: "LEDGER_POSTED" }),
    Transaction.countDocuments({ ...filter, status: "PROVIDER_PENDING" }),
  ]);
  return {
    profile: {
      name: customer.name,
      email: customer.email || user.identifier,
      mobile: customer.mobile,
      walletId: wallet.walletId,
    },
    balanceMinor: wallet.balanceMinor,
    stats: [
      {
        label: "Wallet balance",
        value: wallet.balanceMinor,
        money: true,
        helper: "Available balance",
      },
      { label: "Transactions", value: total, helper: "All time" },
      {
        label: "Successful payments",
        value: successful,
        helper: "Posted to ledger",
      },
      { label: "Pending payments", value: pending, helper: "Awaiting review" },
    ],
    transactions: recent,
  };
}
async function merchantDashboard(user) {
  const merchant = await merchantService.getMerchant(user._id);
  const filter = { merchant: merchant._id };
  const [transactions, settlements, total, pending, posted, payable] =
    await Promise.all([
      Transaction.find(filter)
        .populate("customer", "name mobile")
        .populate("settlement", "settlementId status processedAt")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Settlement.find(filter).sort({ createdAt: -1 }).limit(8).lean(),
      Transaction.countDocuments(filter),
      Transaction.countDocuments({ ...filter, status: "PROVIDER_PENDING" }),
      Transaction.countDocuments({ ...filter, status: "LEDGER_POSTED" }),
      Transaction.aggregate([
        { $match: { ...filter, status: "PROVIDER_PENDING" } },
        { $group: { _id: null, total: { $sum: "$amountMinor" } } },
      ]),
    ]);
  return {
    profile: {
      name: merchant.businessName,
      identifier: merchant.merchantId,
      posStatus: merchant.posStatus,
    },
    balanceMinor: merchant.payableBalanceMinor,
    stats: [
      { label: "Incoming payments", value: total, helper: "All time" },
      {
        label: "Total payable",
        value: merchant.payableBalanceMinor,
        money: true,
        helper: "Ready for settlement",
      },
      {
        label: "Pending payments",
        value: pending,
        helper: "Pending amount " + (payable[0]?.total || 0),
      },
      {
        label: "Successful payments",
        value: posted,
        helper: "Posted to ledger",
      },
    ],
    transactions,
    settlements,
  };
}
async function dashboard(user) {
  if (user.role === "CUSTOMER") return customerDashboard(user);
  if (user.role === "MERCHANT") return merchantDashboard(user);
  return adminService.dashboard(user);
}
module.exports = { dashboard };
