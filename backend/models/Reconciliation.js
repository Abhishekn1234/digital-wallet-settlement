const mongoose = require("mongoose");

const reconciliationSchema = new mongoose.Schema(
  {
    reconciliationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    settlement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Settlement",
      default: null,
    },

    merchant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Merchant",
      default: null,
    },

    totalTransactions: {
      type: Number,
      default: 0,
    },

    totalLedgerEntries: {
      type: Number,
      default: 0,
    },

    transactionAmountMinor: {
      type: Number,
      default: 0,
    },

    ledgerDebitMinor: {
      type: Number,
      default: 0,
    },

    ledgerCreditMinor: {
      type: Number,
      default: 0,
    },

    settlementAmountMinor: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["MATCHED", "MISMATCHED", "PENDING"],
      default: "PENDING",
    },

    discrepancies: [
      {
        type: String,
      },
    ],

    checkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true, versionKey: false },
);

const Reconciliation = mongoose.model("Reconciliation", reconciliationSchema);

module.exports = Reconciliation;
