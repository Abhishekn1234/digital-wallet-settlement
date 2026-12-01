const express = require("express");
const { getMerchants } = require("../controllers/customerController");
const { protect, authorize } = require("../middleware/authMiddleware");
const router = express.Router();
router.get("/", protect, authorize("CUSTOMER"), getMerchants);
module.exports = router;
