const mongoose = require("mongoose");

const walletCreditSchema = new mongoose.Schema(
  {
    creditId: { type: String, required: true, unique: true, trim: true },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
      required: true,
    },
    amountMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "LRD" },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    memo: { type: String, default: "", trim: true, maxlength: 160 },
  },
  { timestamps: true, versionKey: false },
);

walletCreditSchema.index({ customer: 1, createdAt: -1 });

module.exports = mongoose.model("WalletCredit", walletCreditSchema);
