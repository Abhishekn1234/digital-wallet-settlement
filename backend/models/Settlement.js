const mongoose = require("mongoose");

const settlementSchema = new mongoose.Schema(
  {
    settlementId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    merchant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Merchant",
      required: true,
    },

    transactions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Transaction",
        required: true,
      },
    ],

    totalAmountMinor: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: "LRD",
    },

    status: {
      type: String,
      enum: ["CREATED", "SETTLEMENT_SIMULATED_ONLY", "FAILED"],
      default: "CREATED",
    },

    processedAt: {
      type: Date,
      default: null,
    },

    description: {
      type: String,
      default: "",
    },
  },
  { timestamps: true, versionKey: false },
);

settlementSchema.index({ merchant: 1, createdAt: -1 });

const Settlement = mongoose.model("Settlement", settlementSchema);

module.exports = Settlement;
