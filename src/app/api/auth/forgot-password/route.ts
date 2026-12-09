import { NextResponse } from "next/server";

import { proxyAuthPost, readJsonBody } from "@/lib/server/proxy-auth-post";

/**
 * BFF for "forgot password".
 *
 * Proxies to: POST {API_URL}/auth/forgot-password { email }
 * The backend always answers 200, so the reply never shows whether the email exists.
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  const email = typeof body?.email === "string" ? body.email.trim() : "";

  if (!email) {
    return NextResponse.json(
      { success: false, error: "Email is required." },
      { status: 400 },
    );
  }

  return proxyAuthPost("/auth/forgot-password", { email });
}
