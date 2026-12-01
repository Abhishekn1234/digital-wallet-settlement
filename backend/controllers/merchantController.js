const service = require("../services/merchantService");
const { asyncHandler, success } = require("../utils/http");

const getProfile = asyncHandler(async (req, res) =>
  success(res, await service.profile(req.user._id)),
);
const getTransactions = asyncHandler(async (req, res) =>
  success(res, await service.transactions(req.user._id, req.query)),
);
const getSettlements = asyncHandler(async (req, res) =>
  success(res, await service.settlements(req.user._id, req.query)),
);
module.exports = { getProfile, getTransactions, getSettlements };
