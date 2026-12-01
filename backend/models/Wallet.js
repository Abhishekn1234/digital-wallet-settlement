const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true,
    },

    walletId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    balanceMinor: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    currency: {
      type: String,
      default: "LRD",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "FROZEN", "CLOSED"],
      default: "ACTIVE",
    },
  },
  { timestamps: true, versionKey: false },
);

const Wallet = mongoose.model("Wallet", walletSchema);

module.exports = Wallet;
