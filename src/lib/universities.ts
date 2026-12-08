import type { ComboboxOption } from "@/components/combobox";

const MAX_RESULTS = 10;

// ROR files K-12 school districts under "education" too; users want colleges.
const NOT_A_UNIVERSITY =
  /\b(school district|unified school|high school|elementary school)\b/i;

type RorName = { value?: unknown; types?: unknown };
type RorLocation = {
  geonames_details?: {
    name?: unknown;
    country_subdivision_name?: unknown;
    country_name?: unknown;
  };
};
type RorItem = {
  id?: unknown;
  names?: unknown;
  locations?: unknown;
};

function displayName(names: RorName[]): string | null {
  const official =
    names.find(
      (name) => Array.isArray(name.types) && name.types.includes("ror_display"),
    ) ??
    names.find(
      (name) => Array.isArray(name.types) && name.types.includes("label"),
    );
  return typeof official?.value === "string" ? official.value : null;
}

function placeName(locations: RorLocation[]): string | undefined {
  const details = locations[0]?.geonames_details;
  // "San Diego, California"; falls back to the country if the state is missing.
  const region = details?.country_subdivision_name ?? details?.country_name;
  const parts = [details?.name, region].filter(
    (part): part is string => typeof part === "string" && part.length > 0,
  );
  return parts.length > 0 ? parts.join(", ") : undefined;
}

/** Turn a ROR v2 search response into dropdown options with full official names. */
export function parseRorUniversities(data: unknown): ComboboxOption[] {
  if (!data || typeof data !== "object" || !("items" in data)) return [];
  const items = (data as { items: unknown }).items;
  if (!Array.isArray(items)) return [];

  const options: ComboboxOption[] = [];
  const seen = new Set<string>();

  for (const raw of items as RorItem[]) {
    if (typeof raw?.id !== "string" || !Array.isArray(raw.names)) continue;
    const label = displayName(raw.names as RorName[]);
    if (!label || seen.has(label) || NOT_A_UNIVERSITY.test(label)) continue;
    seen.add(label);
    options.push({
      id: raw.id,
      label,
      detail: Array.isArray(raw.locations)
        ? placeName(raw.locations as RorLocation[])
        : undefined,
    });
    if (options.length >= MAX_RESULTS) break;
  }

  return options;
}

/** Client-side helper used by the university dropdown. */
export async function searchUniversities(
  query: string,
): Promise<ComboboxOption[]> {
  const response = await fetch(
    `/api/universities?q=${encodeURIComponent(query)}`,
  );
  if (!response.ok) throw new Error("Unable to search universities.");
  const data = (await response.json()) as { universities?: ComboboxOption[] };
  return data.universities ?? [];
}
