import { NextResponse } from "next/server";

import { getApiBaseUrl, getApiErrorMessage } from "@/lib/api";

/**
 * Sends a JSON POST to the FastAPI backend and returns its reply in the
 * BFF format ({ success: true } or { success: false, error }).
 */
export async function proxyAuthPost(
  path: string,
  body: unknown,
  errorMessages: Partial<Record<number, string>> = {},
) {
  let apiBaseUrl: string;

  try {
    apiBaseUrl = getApiBaseUrl();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "API URL is not configured. Set API_URL in .env.local.",
      },
      { status: 500 },
    );
  }

  let backendResponse: Response;

  try {
    backendResponse = await fetch(`${apiBaseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error:
          "Unable to reach the server. Check your connection and try again.",
      },
      { status: 503 },
    );
  }

  if (backendResponse.ok) {
    return NextResponse.json({ success: true });
  }

  // Prefer the backend's own message; fall back to a friendly one per status.
  let message =
    errorMessages[backendResponse.status] ??
    "Something went wrong. Please try again.";

  try {
    const data: unknown = await backendResponse.json();
    message = getApiErrorMessage(data, message);
  } catch {
    // Non-JSON or empty body — keep the fallback message.
  }

  return NextResponse.json(
    { success: false, error: message },
    { status: backendResponse.status },
  );
}

export async function readJsonBody(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
