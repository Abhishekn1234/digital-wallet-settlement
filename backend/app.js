const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const customerRoutes = require("./routes/customerRoutes");
const merchantRoutes = require("./routes/merchantRoutes");
const adminRoutes = require("./routes/adminRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const merchantDirectoryRoutes = require("./routes/merchantDirectoryRoutes");
const notFound = require("./middleware/notfoundMiddleware");
const errorHandler = require("./middleware/errorMiddleware");

const app = express();
const allowedOrigins = new Set([
  "http://localhost:5173",
  "https://digital-wallet-settlement-kiby.vercel.app",
  ...(process.env.CLIENT_URL || "").split(","),
].map((origin) => origin.trim()).filter(Boolean));

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin))
        return callback(null, true);
      return callback(
        Object.assign(new Error("Origin is not allowed by CORS"), {
          statusCode: 403,
        }),
      );
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: false, limit: "32kb" }));
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.get("/", (req, res) =>
  res.json({
    success: true,
    message: "Digital Wallet & Settlement API is running",
  }),
);
app.get("/api/health", (req, res) => {
  const database = mongoose.connection.readyState === 1;
  return res.status(database ? 200 : 503).json({
    success: database,
    database: database ? "connected" : "disconnected",
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/merchants", merchantDirectoryRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/merchant", merchantRoutes);
app.use("/api/admin", adminRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
