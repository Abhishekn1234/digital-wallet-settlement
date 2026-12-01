require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const port = Number(process.env.PORT) || 5000;
let server;

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error(
      "JWT_SECRET must be configured with at least 32 characters",
    );
  }
  await connectDB();
  server = app.listen(port, () => {
    console.log("API listening on http://localhost:" + port);
    console.log("Environment: " + (process.env.NODE_ENV || "development"));
  });
}

async function shutdown(signal) {
  console.log(signal + " received; closing server");
  if (server) await new Promise((resolve) => server.close(resolve));
  const mongoose = require("mongoose");
  await mongoose.disconnect();
  process.exit(0);
}

if (process.env.VERCEL) {
  module.exports = app;
} else {
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  start().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  });
}
