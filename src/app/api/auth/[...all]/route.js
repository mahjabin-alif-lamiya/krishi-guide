import { NextResponse } from "next/server";
import { getAuth, googleIsConfigured } from "../../../../lib/better-auth";

async function handle(request) {
  const path = request.nextUrl.pathname;
  const supported = request.method === "GET"
    ? path === "/api/auth/callback/google"
    : path === "/api/auth/sign-in/social" || path === "/api/auth/link-social";
  if (!supported) return NextResponse.json({ code: "missing" }, { status: 404 });
  const isCallback = request.method === "GET";
  const failure = () => isCallback
    ? NextResponse.redirect(new URL("/account?google=failed", request.url))
    : NextResponse.json({ code: "unavailable" }, { status: 503 });

  if (!googleIsConfigured()) return failure();
  if (isCallback && !request.nextUrl.searchParams.has("state")) return failure();

  try {
    const auth = await getAuth();
    return await auth.handler(request);
  } catch (error) {
    console.error("Authentication request failed", error.name);
    return failure();
  }
}

export { handle as GET, handle as POST };
