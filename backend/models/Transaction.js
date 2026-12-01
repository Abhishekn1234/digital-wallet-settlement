const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    merchant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Merchant",
      required: true,
    },

    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
      required: true,
    },

    amountMinor: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: "LRD",
    },

    purpose: {
      type: String,
      enum: ["FOOD", "WATER"],
      required: true,
    },

    status: {
      type: String,
      enum: ["PROVIDER_PENDING", "FAILED", "LEDGER_POSTED"],
      default: "PROVIDER_PENDING",
    },

    failureReason: {
      type: String,
      default: null,
    },

    ledgerPostedAt: {
      type: Date,
      default: null,
    },

    settlement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Settlement",
      default: null,
    },
  },
  { timestamps: true, versionKey: false },
);

transactionSchema.index({ customer: 1, createdAt: -1 });
transactionSchema.index({ merchant: 1, createdAt: -1 });
transactionSchema.index({ status: 1, createdAt: -1 });
transactionSchema.index({ merchant: 1, settlement: 1, status: 1 });

const Transaction = mongoose.model("Transaction", transactionSchema);

module.exports = Transaction;
