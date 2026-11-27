import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { Types } from "mongoose";
import { connectToDatabase } from "./db";
import { hashPassword, verifyPassword } from "./password";
import User from "../models/User";

let authPromise;
const authAccountsCollection = "authAccounts";

export async function hasGoogleAccount(userId) {
  if (!googleIsConfigured()) return false;
  const connection = await connectToDatabase();
  return Boolean(await connection.db.collection(authAccountsCollection).findOne(
    { userId: new Types.ObjectId(String(userId)), providerId: "google" },
    { projection: { _id: 1 } },
  ));
}

export function authIsConfigured() {
  return Boolean(process.env.BETTER_AUTH_URL && process.env.BETTER_AUTH_SECRET?.length >= 32);
}

export function googleIsConfigured() {
  return authIsConfigured() && Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

async function configureAuth() {
  const connection = await connectToDatabase();
  await User.init();

  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: mongodbAdapter(connection.db, { client: connection.getClient() }),
    user: { modelName: User.collection.name },
    account: {
      modelName: authAccountsCollection,
      accountLinking: { disableImplicitLinking: true },
    },
    session: {
      modelName: "authSessions",
      expiresIn: 7 * 24 * 60 * 60,
      disableSessionRefresh: true,
    },
    verification: { modelName: "authVerifications" },
    rateLimit: { enabled: true, storage: "database", modelName: "authRateLimits" },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      password: {
        hash: hashPassword,
        verify: ({ password, hash }) => verifyPassword(password, hash),
      },
    },
    socialProviders: googleIsConfigured() ? {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      },
    } : {},
  });
}

export function getAuth() {
  if (!authIsConfigured()) throw new Error("Set BETTER_AUTH_URL and BETTER_AUTH_SECRET.");
  authPromise ??= configureAuth().catch((error) => {
    authPromise = undefined;
    throw error;
  });
  return authPromise;
}

export async function migratePassword(email, password) {
  const existing = await User.findOne({ email }).select("+passwordHash");
  if (!existing?.passwordHash || !await verifyPassword(password, existing.passwordHash)) return false;

  const connection = await connectToDatabase();
  const now = new Date();

  // Use a stable document ID so concurrent first sign-ins cannot duplicate the credential.
  await connection.db.collection(authAccountsCollection).updateOne(
    { _id: existing._id },
    { $setOnInsert: {
      accountId: existing.id,
      providerId: "credential",
      userId: existing._id,
      password: existing.passwordHash,
      createdAt: now,
      updatedAt: now,
    } },
    { upsert: true },
  );
  return true;
}
