import { NextResponse } from "next/server";

import { parseRorUniversities } from "@/lib/universities";

/**
 * University lookup for the "current university" dropdown.
 *
 * Uses ROR (Research Organization Registry, https://ror.org), the official,
 * free registry of universities, so users pick real schools with their full
 * official names. Only education organizations in the United States are returned.
 */
const ROR_URL = "https://api.ror.org/v2/organizations";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (query.length < 2) {
    return NextResponse.json({ universities: [] });
  }

  const url = new URL(ROR_URL);
  url.searchParams.set("query", query);
  // US colleges and universities only.
  url.searchParams.set(
    "filter",
    "types:education,locations.geonames_details.country_code:US",
  );

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      // Same search again within a day is served from cache.
      next: { revalidate: 60 * 60 * 24 },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Unable to search universities." },
        { status: 502 },
      );
    }

    const data: unknown = await response.json();
    return NextResponse.json({ universities: parseRorUniversities(data) });
  } catch {
    return NextResponse.json(
      { error: "Unable to search universities." },
      { status: 502 },
    );
  }
}
