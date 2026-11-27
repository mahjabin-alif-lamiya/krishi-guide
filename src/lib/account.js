import "server-only";
import { createHash, randomBytes } from "node:crypto";
import User from "../models/User";
import Session from "../models/Session";
import AccountAttempt from "../models/AccountAttempt";
import { connectToDatabase } from "./db";
import { getSessionCookie } from "better-auth/cookies";
import { authIsConfigured, getAuth } from "./better-auth";

export const cookieName = "krishi-session";
const sessionAge = 7 * 24 * 60 * 60;
const windowMs = 15 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

const digest = (value) => createHash("sha256").update(value).digest("hex");
const validToken = (token) => typeof token === "string" && /^[a-f0-9]{64}$/.test(token);

export async function createSession(userId, previousToken) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + sessionAge * 1000);
  await revokeSession(previousToken);
  await Session.create({ _id: digest(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function revokeSession(token) {
  if (validToken(token)) await Session.deleteOne({ _id: digest(token) });
}

export async function getAccount(token) {
  if (!validToken(token)) return null;
  await connectToDatabase();
  const session = await Session.findOne({ _id: digest(token), expiresAt: { $gt: new Date() } });
  return session ? User.findById(session.userId).select("name email role") : null;
}

export async function getRequestAccount(request) {
  if (authIsConfigured() && getSessionCookie(request)) {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    return session ? User.findById(session.user.id).select("name email role") : null;
  }
  return getAccount(request.cookies.get(cookieName)?.value);
}

export async function allowAccountAttempt(action, email, ip) {
  const bucket = Math.floor(Date.now() / windowMs);
  const expiresAt = new Date((bucket + 1) * windowMs);
  const keys = [[`email:${email}`, 5]];
  if (ip) keys.push([`ip:${ip}`, 30]);

  for (const [key, limit] of keys) {
    const _id = digest(`${action}:${bucket}:${key}`);
    const attempt = await AccountAttempt.findOneAndUpdate(
      { _id },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: false },
    );
    if (attempt.count > limit) return false;
  }
  return true;
}
