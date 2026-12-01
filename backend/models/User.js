const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    identifier: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    displayName: { type: String, trim: true, default: "" },
    password: { type: String, required: true, minlength: 4, select: false },
    role: {
      type: String,
      enum: ["CUSTOMER", "MERCHANT", "ADMIN"],
      required: true,
      index: true,
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, versionKey: false },
);

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});
userSchema.methods.comparePassword = function comparePassword(plainText) {
  return bcrypt.compare(plainText, this.password);
};
userSchema.set("toJSON", {
  transform: (doc, value) => {
    delete value.password;
    return value;
  },
});

module.exports = mongoose.model("User", userSchema);
