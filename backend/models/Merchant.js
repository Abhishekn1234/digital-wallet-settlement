const mongoose = require("mongoose");

const merchantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    merchantId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    businessName: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^\+?\d{7,15}$/, "Enter a valid phone number"],
    },

    category: {
      type: String,
      default: "GENERAL",
    },

    payableBalanceMinor: {
      type: Number,
      default: 0,
      min: 0,
    },

    posStatus: {
      type: String,
      enum: ["ONLINE", "OFFLINE", "MAINTENANCE"],
      default: "ONLINE",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },
  },
  { timestamps: true, versionKey: false },
);

merchantSchema.index({ status: 1, businessName: 1 });

const Merchant = mongoose.model("Merchant", merchantSchema);

module.exports = Merchant;
