const mongoose = require("mongoose");

const ledgerSchema = new mongoose.Schema(
  {
    entryId: {
      type: String,
      required: true,
      unique: true,
    },

    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      default: null,
    },

    walletCredit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WalletCredit",
      default: null,
    },

    accountType: {
      type: String,
      enum: [
        "CUSTOMER_WALLET",
        "MERCHANT_PAYABLE",
        "SETTLEMENT_CLEARING",
        "WALLET_FUNDING",
      ],
      required: true,
    },

    account: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    entryType: {
      type: String,
      enum: ["DEBIT", "CREDIT"],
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

    description: {
      type: String,
      default: "",
    },
  },
  { timestamps: true, versionKey: false },
);

ledgerSchema.pre("validate", function validateSource() {
  if (Boolean(this.transaction) === Boolean(this.walletCredit))
    this.invalidate("transaction", "A ledger entry needs exactly one source");
});

ledgerSchema.index(
  { transaction: 1, accountType: 1, entryType: 1 },
  {
    name: "ledger_transaction_entry_unique",
    unique: true,
    partialFilterExpression: { transaction: { $type: "objectId" } },
  },
);

ledgerSchema.index(
  { walletCredit: 1, accountType: 1, entryType: 1 },
  {
    name: "ledger_wallet_credit_entry_unique",
    unique: true,
    partialFilterExpression: { walletCredit: { $type: "objectId" } },
  },
);

const Ledger = mongoose.model("Ledger", ledgerSchema);

module.exports = Ledger;
