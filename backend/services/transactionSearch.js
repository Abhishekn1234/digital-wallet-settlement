const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");
const { escapeRegex } = require("../utils/validation");

async function transactionSearchFilter(search) {
  const value = typeof search === "string" ? search.trim() : "";
  if (!value) return {};
  const expression = new RegExp(escapeRegex(value), "i");
  const [customers, merchants] = await Promise.all([
    Customer.find({
      $or: [
        { name: expression },
        { email: expression },
        { mobile: expression },
      ],
    })
      .select("_id")
      .lean(),
    Merchant.find({
      $or: [
        { name: expression },
        { businessName: expression },
        { merchantId: expression },
      ],
    })
      .select("_id")
      .lean(),
  ]);
  const matches = [{ transactionId: expression }, { purpose: expression }];
  if (customers.length)
    matches.push({
      customer: { $in: customers.map((customer) => customer._id) },
    });
  if (merchants.length)
    matches.push({
      merchant: { $in: merchants.map((merchant) => merchant._id) },
    });
  return { $or: matches };
}

module.exports = { transactionSearchFilter };
