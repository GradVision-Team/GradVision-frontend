import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api";

/**
 * Proxies a GET to the FastAPI backend and returns its JSON body.
 * Surfaces backend status/body when possible instead of a blind 503.
 */
export async function proxyBackendGet(
  pathWithQuery: string,
  fallbackError: string,
): Promise<NextResponse> {
  const url = `${getApiBaseUrl()}${pathWithQuery.startsWith("/") ? "" : "/"}${pathWithQuery}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const text = await response.text();
    let data: unknown = null;

    if (text) {
      try {
        data = JSON.parse(text) as unknown;
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: text.slice(0, 300) || fallbackError,
          },
          { status: response.ok ? 502 : response.status },
        );
      }
    }

    return NextResponse.json(data ?? {}, {
      status: response.status,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : fallbackError;

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 503 },
    );
  }
}
