import { NextResponse } from "next/server";
import User from "../../../models/User";
import { connectToDatabase } from "../../../lib/db";
import { allowAccountAttempt, cookieName, cookieOptions, createSession, getRequestAccount, revokeSession } from "../../../lib/account";
import { authIsConfigured, getAuth, hasGoogleAccount, migratePassword } from "../../../lib/better-auth";
import { getSessionCookie } from "better-auth/cookies";
import { hashPassword, verifyPassword } from "../../../lib/password";

const reply = (data, status = 200) => NextResponse.json(data, {
  status,
  headers: { "Cache-Control": "no-store" },
});

const tokenFrom = (request) => request.cookies.get(cookieName)?.value;
const publicAccount = async ({ _id, id, name, email }) => ({
  id: String(_id ?? id),
  name,
  email,
  googleLinked: await hasGoogleAccount(_id ?? id),
});

function forwardCookies(target, source) {
  for (const cookie of source.headers.getSetCookie()) target.headers.append("Set-Cookie", cookie);
  return target;
}

async function authenticate(request, { register, name, email, password }) {
  const auth = await getAuth();
  const options = { headers: request.headers, body: { email, password }, asResponse: true };
  let result = register
    ? await auth.api.signUpEmail({ ...options, body: { ...options.body, name } })
    : await auth.api.signInEmail(options);

  if (!register && result.status === 401 && await migratePassword(email, password)) {
    result = await auth.api.signInEmail(options);
  }

  const data = await result.json();
  if (!result.ok) {
    if (result.status === 429) return reply({ code: "limited" }, 429);
    if (register && (result.status === 409 || data.code?.startsWith("USER_ALREADY_EXISTS"))) {
      return reply({ code: "exists" }, 409);
    }
    if (result.status === 401) return reply({ code: "credentials" }, 401);
    if (result.status < 500) return reply({ code: "invalid" }, 400);
    return reply({ code: "unavailable" }, 503);
  }

  const response = reply({ account: await publicAccount(data.user) }, register ? 201 : 200);
  if (tokenFrom(request)) {
    await revokeSession(tokenFrom(request));
    response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
  }
  return forwardCookies(response, result);
}

export async function GET(request) {
  try {
    const account = await getRequestAccount(request);
    return reply({ account: account ? await publicAccount(account) : null });
  } catch (error) {
    console.error("Could not load account", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return reply({ code: "invalid" }, 403);
  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object") return reply({ code: "invalid" }, 400);

  try {
    if (input.action === "sign-out") {
      const token = tokenFrom(request);
      if (token) {
        await connectToDatabase();
        await revokeSession(token);
      }
      const response = reply({ account: null });
      response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
      if (authIsConfigured() && getSessionCookie(request)) {
        const auth = await getAuth();
        const result = await auth.api.signOut({ headers: request.headers, asResponse: true });
        if (!result.ok) return reply({ code: "unavailable" }, 503);
        return forwardCookies(response, result);
      }
      return response;
    }

    const { action, password } = input;
    const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    const name = typeof input.name === "string" ? input.name.trim() : "";
    const register = action === "register";

    if ((!register && action !== "sign-in") ||
        email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== "string" || password.length < 8 || password.length > 128 ||
        (register && (!name || name.length > 80))) {
      return reply({ code: "invalid" }, 400);
    }

    await connectToDatabase();
    const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
    if (!await allowAccountAttempt(action, email, ip)) return reply({ code: "limited" }, 429);

    if (authIsConfigured()) return await authenticate(request, { register, name, email, password });

    let account;
    if (register) {
      await User.init();
      const passwordHash = await hashPassword(password);
      account = await User.create({ name, email, passwordHash });
    } else {
      account = await User.findOne({ email }).select("+passwordHash");
      if (!await verifyPassword(password, account?.passwordHash)) return reply({ code: "credentials" }, 401);
    }

    const { token, expiresAt } = await createSession(account._id, tokenFrom(request));
    const response = reply({ account: await publicAccount(account) }, register ? 201 : 200);
    response.cookies.set(cookieName, token, { ...cookieOptions, expires: expiresAt });
    return response;
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) return reply({ code: "exists" }, 409);
    console.error("Account request failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}
