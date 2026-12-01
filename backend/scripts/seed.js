require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");
const Wallet = require("../models/Wallet");

async function ensureUser(identifier, password, role, displayName) {
  let user = await User.findOne({ identifier });
  if (!user)
    user = await User.create({ identifier, displayName, password, role });
  else {
    user.displayName = displayName;
    user.password = password;
    user.role = role;
    user.isActive = true;
    await user.save();
  }
  return user;
}

async function seed() {
  await connectDB();
  const customerUser = await ensureUser(
    "231770000001",
    "1234",
    "CUSTOMER",
    "Alex Morgan",
  );
  const customer = await Customer.findOneAndUpdate(
    { user: customerUser._id },
    {
      $set: {
        name: "Alex Morgan",
        email: "alex.morgan@example.test",
        mobile: "231770000001",
        address: "Monrovia",
        status: "ACTIVE",
      },
      $setOnInsert: { user: customerUser._id },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
  const wallet = await Wallet.findOne({ customer: customer._id });
  if (!wallet)
    await Wallet.create({
      customer: customer._id,
      walletId: "WALLET_DEMO_001",
      balanceMinor: 2500000,
      currency: "LRD",
    });

  const merchantUser = await ensureUser(
    "mer_demo_001",
    "1234",
    "MERCHANT",
    "Harbor Market",
  );
  await Merchant.findOneAndUpdate(
    { user: merchantUser._id },
    {
      $set: {
        merchantId: "mer_demo_001",
        name: "Harbor Market",
        businessName: "Harbor Market",
        phone: "231770000002",
        category: "RETAIL",
        status: "ACTIVE",
        posStatus: "ONLINE",
      },
      $setOnInsert: { user: merchantUser._id },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
  await ensureUser("admin", "admin123", "ADMIN", "Operations Admin");
  console.log("Demo accounts ready:");
  console.log(
    "Customer: Alex Morgan | email alex.morgan@example.test | account ID 231770000001 | mobile 231770000001 | password 1234 | wallet WALLET_DEMO_001",
  );
  console.log(
    "Merchant: Harbor Market | merchant ID mer_demo_001 | phone 231770000002 | category RETAIL | password 1234",
  );
  console.log("Operations: Operations Admin | login admin | password admin123");
}

seed()
  .catch((error) => {
    console.error("Demo seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
