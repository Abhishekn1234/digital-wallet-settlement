const authService = require("../services/authService");
const { asyncHandler, success } = require("../utils/http");

const register = asyncHandler(async (req, res) =>
  success(
    res,
    await authService.registerCustomer(req.body),
    201,
    "Customer registered successfully",
  ),
);
const login = asyncHandler(async (req, res) =>
  success(res, await authService.login(req.body), 200, "Login successful"),
);
const me = asyncHandler(async (req, res) =>
  success(res, {
    id: req.user._id,
    identifier: req.user.identifier,
    displayName: req.user.displayName,
    role: req.user.role,
  }),
);

module.exports = { register, login, me };
