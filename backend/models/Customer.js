const mongoose = require("mongoose");
const { isValidEmail } = require("../utils/validation");

const customerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      validate: {
        validator: (value) => value == null || isValidEmail(value),
        message: "Enter a valid email address",
      },
    },
    mobile: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\+?\d{7,15}$/, "Enter a valid mobile number"],
    },
    address: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
      index: true,
    },
  },
  { timestamps: true, versionKey: false },
);

customerSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } },
);

module.exports = mongoose.model("Customer", customerSchema);
