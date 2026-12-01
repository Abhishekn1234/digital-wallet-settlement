const mongoose = require("mongoose");

let connectionPromise;

const connectDB = async ({ autoIndex = true } = {}) => {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  connectionPromise = mongoose
    .connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      autoIndex,
    })
    .then((connection) => {
      connectionPromise = undefined;
      return connection;
    })
    .catch((error) => {
      connectionPromise = undefined;
      throw error;
    });

  const connection = await connectionPromise;
  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
};

module.exports = connectDB;
