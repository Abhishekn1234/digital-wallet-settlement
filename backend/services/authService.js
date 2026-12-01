const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Customer = require("../models/Customer");
const Wallet = require("../models/Wallet");
const { httpError } = require("../utils/http");
const {
  normalizeEmail,
  isValidEmail,
  normalizePhone,
} = require("../utils/validation");

const safeUser = (user, email) => ({
  id: user._id,
  displayName: user.displayName || "",
  ...(user.role === "CUSTOMER"
    ? { email: email || user.identifier }
    : { identifier: user.identifier }),
  role: user.role,
});

function issueToken(user) {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    issuer: "pocketpay-api",
    audience: "pocketpay-client",
  });
}

async function login({ email, identifier, password }) {
  const loginValue = typeof email === "string" ? email : identifier;
  if (
    typeof loginValue !== "string" ||
    typeof password !== "string" ||
    !loginValue.trim() ||
    !password
  ) {
    throw httpError("Email or account identifier and password are required");
  }
  const normalizedValue = loginValue.trim().toLowerCase();
  if (
    (typeof email === "string" || normalizedValue.includes("@")) &&
    !isValidEmail(normalizedValue)
  )
    throw httpError("Enter a valid email address");
  let user = await User.findOne({ identifier: normalizedValue }).select(
    "+password",
  );
  if (!user && normalizedValue.includes("@")) {
    const customer = await Customer.findOne({ email: normalizedValue }).select(
      "user",
    );
    if (customer) user = await User.findById(customer.user).select("+password");
  }
  if (!user || !(await user.comparePassword(password)))
    throw httpError("Invalid credentials", 401);
  if (!user.isActive) throw httpError("Account is inactive", 403);
  const customer =
    user.role === "CUSTOMER"
      ? await Customer.findOne({ user: user._id }).select("email").lean()
      : null;
  return { token: issueToken(user), user: safeUser(user, customer?.email) };
}

async function registerCustomer(input) {
  const { name, email, password, mobile, address = "" } = input;
  const normalizedEmail = normalizeEmail(email);
  const normalizedMobile = normalizePhone(mobile);
  if (
    ![name, normalizedEmail, password, mobile].every(
      (v) => typeof v === "string" && v.trim(),
    )
  ) {
    throw httpError("Name, email, password, and mobile are required");
  }
  if (!isValidEmail(normalizedEmail))
    throw httpError("Enter a valid email address");
  if (!normalizedMobile)
    throw httpError("Enter a valid mobile number with 7 to 15 digits");
  if (password.length < 4)
    throw httpError("Password must contain at least 4 characters");
  const [existingUser, existingEmail, existingMobile] = await Promise.all([
    User.findOne({ identifier: normalizedEmail }),
    Customer.findOne({ email: normalizedEmail }),
    Customer.findOne({ mobile: normalizedMobile }),
  ]);
  if (existingUser || existingEmail)
    throw httpError("Email already exists", 409);
  if (existingMobile) throw httpError("Mobile number already exists", 409);

  const session = await User.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const [user] = await User.create(
        [
          {
            identifier: normalizedEmail,
            displayName: name.trim(),
            password,
            role: "CUSTOMER",
          },
        ],
        { session },
      );
      const [customer] = await Customer.create(
        [
          {
            user: user._id,
            name: name.trim(),
            email: normalizedEmail,
            mobile: normalizedMobile,
            address: address.trim(),
          },
        ],
        { session },
      );
      const [wallet] = await Wallet.create(
        [
          {
            customer: customer._id,
            walletId: `WALLET_${user._id}`,
            balanceMinor: 0,
          },
        ],
        { session },
      );
      result = {
        token: issueToken(user),
        user: safeUser(user, normalizedEmail),
        customer,
        wallet,
      };
    });
  } finally {
    await session.endSession();
  }
  return result;
}

module.exports = { login, registerCustomer, issueToken, safeUser };
