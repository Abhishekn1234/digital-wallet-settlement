const express = require("express");
const controller = require("../controllers/merchantController");
const { protect, authorize } = require("../middleware/authMiddleware");
const router = express.Router();
router.use(protect, authorize("MERCHANT"));
router.get("/profile", controller.getProfile);
router.get("/transactions", controller.getTransactions);
router.get("/settlements", controller.getSettlements);
module.exports = router;
