const service = require("../services/adminService");
const payments = require("../services/paymentService");
const { asyncHandler, success } = require("../utils/http");

const listCustomers = asyncHandler(async (req, res) =>
  success(res, await service.customers(req.query)),
);
const createCustomer = asyncHandler(async (req, res) =>
  success(res, await service.createCustomer(req.body), 201, "Customer created"),
);
const creditCustomerWallet = asyncHandler(async (req, res) =>
  success(
    res,
    await service.addCustomerWalletCredit(
      req.params.id,
      req.body,
      req.user._id,
    ),
    201,
    "Wallet balance credited",
  ),
);
const listMerchants = asyncHandler(async (req, res) =>
  success(res, await service.merchants(req.query)),
);
const createMerchant = asyncHandler(async (req, res) =>
  success(res, await service.createMerchant(req.body), 201, "Merchant created"),
);
const listUsers = asyncHandler(async (req, res) =>
  success(res, await service.users(req.query)),
);
const listTransactions = asyncHandler(async (req, res) =>
  success(res, await payments.listAllTransactions(req.query)),
);
const updateTransaction = asyncHandler(async (req, res) =>
  success(
    res,
    await payments.postResult(req.params.id, req.body.status),
    200,
    "Payment status updated",
  ),
);
const listLedger = asyncHandler(async (req, res) =>
  success(res, await service.ledger(req.query)),
);
const listSettlements = asyncHandler(async (req, res) =>
  success(res, await service.settlements(req.query)),
);
const processSettlements = asyncHandler(async (req, res) =>
  success(
    res,
    await service.processSettlementBatch(),
    201,
    "Settlement batch processed",
  ),
);
const reconcile = asyncHandler(async (req, res) =>
  success(res, await service.reconcile(), 201, "Reconciliation completed"),
);
const reconciliationHistory = asyncHandler(async (req, res) =>
  success(res, await service.reconciliationHistory(req.query)),
);

module.exports = {
  listCustomers,
  createCustomer,
  creditCustomerWallet,
  listMerchants,
  createMerchant,
  listUsers,
  listTransactions,
  updateTransaction,
  listLedger,
  listSettlements,
  processSettlements,
  reconcile,
  reconciliationHistory,
};
