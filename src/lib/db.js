import "server-only";
import mongoose from "mongoose";

const cache = (globalThis.krishiGuideMongo ??= { pending: null });

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error("Set MONGODB_URI to connect to MongoDB.");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  cache.pending ??= mongoose
    .connect(uri, { serverSelectionTimeoutMS: 5000 })
    .then(({ connection }) => connection)
    .finally(() => {
      cache.pending = null;
    });

  return cache.pending;
}
