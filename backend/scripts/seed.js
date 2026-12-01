require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");
const Wallet = require("../models/Wallet");

async function ensureUser(identifier, password, role) {
  let user = await User.findOne({ identifier });
  if (!user) user = await User.create({ identifier, password, role });
  else {
    user.password = password;
    user.role = role;
    user.isActive = true;
    await user.save();
  }
  return user;
}

async function seed() {
  await connectDB();
  const customerUser = await ensureUser("231770000001", "1234", "CUSTOMER");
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

  const merchantUser = await ensureUser("mer_demo_001", "1234", "MERCHANT");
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
  await ensureUser("admin", "admin123", "ADMIN");
  console.log(
    "Demo accounts ready: customer 231770000001 / 1234; merchant mer_demo_001 / 1234; admin / admin123",
  );
}

seed()
  .catch((error) => {
    console.error("Demo seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
