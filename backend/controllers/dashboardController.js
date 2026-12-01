const dashboardService = require("../services/dashboardService");
const { asyncHandler, success } = require("../utils/http");
module.exports = {
  getDashboard: asyncHandler(async (req, res) =>
    success(res, await dashboardService.dashboard(req.user)),
  ),
};
