import { NextResponse } from "next/server";

import { proxyAuthPost, readJsonBody } from "@/lib/server/proxy-auth-post";
import { clearAuthCookies } from "@/lib/auth-cookies";

/**
 * BFF for "reset password".
 *
 * Proxies to: POST {API_URL}/auth/reset-password { token, new_password }
 * Backend answers 200 on success, or 400 for an invalid, expired or used token.
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  const newPassword =
    typeof body?.new_password === "string" ? body.new_password : "";

  if (!token || !newPassword) {
    return NextResponse.json(
      { success: false, error: "Reset token and new password are required." },
      { status: 400 },
    );
  }

  const response = await proxyAuthPost(
    "/auth/reset-password",
    { token, new_password: newPassword },
    {
      400: "This reset link is invalid or has expired. Please request a new one.",
    },
  );

  if (response.ok) {
    clearAuthCookies(response); // a successful reset should clear auth cookies
  }

  return response;
}
