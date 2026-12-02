import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api";
import { getBackendAuth } from "@/lib/server/backend-auth";

export async function GET(request: Request) {
  const auth = await getBackendAuth();

  if (!auth) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const query = new URL(request.url).searchParams.toString();

  try {
    const response = await fetch(
      `${getApiBaseUrl()}/search/programs?${query}`,
      {
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to search programs." },
      { status: 503 },
    );
  }
}