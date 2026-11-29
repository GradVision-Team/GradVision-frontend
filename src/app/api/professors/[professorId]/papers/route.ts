import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api";

type RouteContext = {
  params: Promise<{
    professorId: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  const { professorId } = await context.params;

  try {
    const response = await fetch(
      `${getApiBaseUrl()}/professors/${professorId}/papers`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to load papers.",
      },
      { status: 503 },
    );
  }
}
