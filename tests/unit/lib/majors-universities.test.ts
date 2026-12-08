import { describe, expect, it } from "vitest";

import { MAJORS, isKnownMajor, searchMajors } from "@/lib/majors";
import { parseRorUniversities } from "@/lib/universities";

describe("majors", () => {
  it("has no duplicates and is sorted", () => {
    expect(new Set(MAJORS).size).toBe(MAJORS.length);
    expect([...MAJORS].sort((a, b) => a.localeCompare(b))).toEqual(MAJORS);
  });

  it("knows real majors and rejects made-up ones", () => {
    expect(isKnownMajor("Computer Engineering")).toBe(true);
    expect(isKnownMajor("  computer engineering ")).toBe(true);
    expect(isKnownMajor("comp sci lol")).toBe(false);
    expect(isKnownMajor("")).toBe(false);
  });

  it("puts majors that start with the search first", () => {
    const labels = searchMajors("comp").map((option) => option.label);
    expect(labels[0]).toBe("Comparative Literature");
    expect(labels).toContain("Computer Science");
    expect(labels).toContain("Computational Biology");
  });

  it("matches words inside a major name", () => {
    expect(searchMajors("engineering").map((o) => o.label)).toContain(
      "Mechanical Engineering",
    );
  });
});

describe("parseRorUniversities", () => {
  const rorItem = (id: string, display: string, city = "San Diego") => ({
    id,
    names: [
      { value: "SDSU", types: ["acronym"] },
      { value: display, types: ["ror_display", "label"] },
    ],
    locations: [
      {
        geonames_details: {
          name: city,
          country_subdivision_name: "California",
          country_name: "United States",
        },
      },
    ],
  });

  it("uses the full official name, not the acronym", () => {
    const [option] = parseRorUniversities({
      items: [
        rorItem("https://ror.org/0264fdx42", "San Diego State University"),
      ],
    });
    expect(option).toEqual({
      id: "https://ror.org/0264fdx42",
      label: "San Diego State University",
      detail: "San Diego, California",
    });
  });

  it("skips duplicates and broken items", () => {
    const options = parseRorUniversities({
      items: [
        rorItem("a", "University of California, San Diego"),
        rorItem("b", "University of California, San Diego"),
        { id: "c" },
        null,
      ],
    });
    expect(options.map((o) => o.id)).toEqual(["a"]);
  });

  it("falls back to the country when the state is missing", () => {
    const [option] = parseRorUniversities({
      items: [
        {
          id: "x",
          names: [{ value: "Some College", types: ["ror_display"] }],
          locations: [
            {
              geonames_details: {
                name: "Boston",
                country_name: "United States",
              },
            },
          ],
        },
      ],
    });
    expect(option.detail).toBe("Boston, United States");
  });

  it("leaves out K-12 school districts", () => {
    const options = parseRorUniversities({
      items: [
        rorItem("a", "San Diego State University"),
        rorItem("b", "San Diego Unified School District"),
      ],
    });
    expect(options.map((o) => o.label)).toEqual(["San Diego State University"]);
  });

  it("returns nothing for an unexpected response", () => {
    expect(parseRorUniversities(null)).toEqual([]);
    expect(parseRorUniversities({ items: "nope" })).toEqual([]);
  });
});
