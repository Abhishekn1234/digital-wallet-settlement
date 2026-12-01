const service = require("../services/customerService");
const payments = require("../services/paymentService");
const { asyncHandler, success } = require("../utils/http");

const getProfile = asyncHandler(async (req, res) =>
  success(res, await service.profile(req.user)),
);
const getWallet = asyncHandler(async (req, res) =>
  success(res, await service.wallet(req.user._id)),
);
const getTransactions = asyncHandler(async (req, res) =>
  success(res, await service.transactions(req.user._id, req.query)),
);
const getTransaction = asyncHandler(async (req, res) =>
  success(res, await service.transaction(req.user._id, req.params.id)),
);
const getMerchants = asyncHandler(async (req, res) =>
  success(res, await service.merchants()),
);
const createPayment = asyncHandler(async (req, res) =>
  success(
    res,
    await payments.createPayment(req.user._id, req.body),
    201,
    "Payment created and awaiting provider review",
  ),
);

module.exports = {
  getProfile,
  getWallet,
  getTransactions,
  getTransaction,
  getMerchants,
  createPayment,
};
