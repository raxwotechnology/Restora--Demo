const mongoose = require("mongoose");

const { ensurePermanentUsers } = require("./permanentUsers");

// Cache the connection across invocations. On Vercel (serverless) the module
// stays loaded between requests on a warm instance, so we reuse one connection.
let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    await mongoose.connect(process.env.MONGO_URI, {
      maxPoolSize: 10, // Prevent uncontrolled connection accumulation
      minPoolSize: process.env.VERCEL ? 0 : 2,
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
    });
    console.log("MongoDB connected successfully");
    // Ensure permanent login accounts are always present in the database
    await ensurePermanentUsers();
    return mongoose.connection;
  })().catch((err) => {
    connectionPromise = null; // allow a retry on the next request
    console.error("MongoDB connection error:", err.message);
    if (!process.env.VERCEL) process.exit(1); // Exit process with failure (non-serverless only)
    throw err;
  });

  return connectionPromise;
};

module.exports = connectDB;
