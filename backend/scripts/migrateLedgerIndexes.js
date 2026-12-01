require("dotenv").config();
const mongoose = require("mongoose");
mongoose.set("autoIndex", false);
const connectDB = require("../config/db");
const Ledger = require("../models/Ledger");

async function migrate() {
  await connectDB({ autoIndex: false });
  const indexes = await Ledger.collection.indexes();
  const oldIndex = indexes.find(
    (index) =>
      index.unique &&
      !index.partialFilterExpression &&
      index.key.transaction === 1 &&
      index.key.accountType === 1 &&
      index.key.entryType === 1,
  );
  if (oldIndex) await Ledger.collection.dropIndex(oldIndex.name);
  await Ledger.createIndexes();
  console.log("Ledger indexes are ready for transaction and wallet credits.");
}

migrate()
  .catch((error) => {
    console.error("Ledger index migration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
