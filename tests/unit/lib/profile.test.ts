import { describe, expect, it } from "vitest";

import {
  formatEducationLine,
  goalsFromString,
  goalsToString,
  isValidStatementUrl,
  normalizeProfile,
  normalizeStatementUrl,
  primaryEducationIndex,
  statementTitle,
  withPrimaryEducation,
  type EducationPayload,
} from "@/lib/profile";

function school(name: string, current: boolean, major: string | null = "CompE"): EducationPayload {
  return {
    university_name: name,
    major,
    degree: "Undergraduate",
    year_started: 2022,
    year_ended: 2026,
    currently_attending: current,
  };
}

describe("normalizeProfile", () => {
  it("cleans up the user object from the backend", () => {
    const profile = normalizeProfile({
      first_name: "Lika",
      last_name: "Surguladze",
      past_education: [{ university_name: "SDSU", major: "Computer Engineering" }, "junk", { major: "no school" }],
      research_interests: ["Robotics", 3],
      program_interests: null,
      personal_statement: "- Get into a PhD\n• Become a professor\n\n",
    });

    expect(profile.firstName).toBe("Lika");
    expect(profile.education).toHaveLength(1);
    expect(profile.education[0]).toMatchObject({
      university_name: "SDSU",
      major: "Computer Engineering",
      degree: "Undergraduate",
      currently_attending: true,
    });
    expect(profile.researchInterests).toEqual(["Robotics"]);
    expect(profile.programInterests).toEqual([]);
    expect(profile.goals).toEqual(["Get into a PhD", "Become a professor"]);
  });

  it("returns empty lists when nothing is filled in", () => {
    const profile = normalizeProfile({ first_name: "A", last_name: "B" });
    expect(profile.education).toEqual([]);
    expect(profile.goals).toEqual([]);
  });
});

describe("education helpers", () => {
  it("picks the school the user attends now", () => {
    expect(primaryEducationIndex([school("GTU", false), school("SDSU", true)])).toBe(1);
  });

  it("picks the last school if none is current", () => {
    expect(primaryEducationIndex([school("A", false), school("B", false)])).toBe(1);
    expect(primaryEducationIndex([])).toBe(-1);
  });

  it("formats 'major • school'", () => {
    expect(formatEducationLine([school("SDSU", true, "Computer Engineering")])).toBe("Computer Engineering • SDSU");
    expect(formatEducationLine([school("SDSU", true, null)])).toBe("SDSU");
    expect(formatEducationLine([])).toBe("");
  });

  it("updates only the current school", () => {
    const list = [school("GTU", false), school("SDSU", true)];
    const updated = withPrimaryEducation(list, { university_name: " UCSD ", major: " " });

    expect(updated[0]).toEqual(list[0]);
    expect(updated[1].university_name).toBe("UCSD");
    expect(updated[1].major).toBeNull();
  });

  it("creates a school entry when there is none yet", () => {
    const updated = withPrimaryEducation([], { university_name: "SDSU", major: "CompE" }, new Date(2026, 5, 1));
    expect(updated).toEqual([
      {
        university_name: "SDSU",
        major: "CompE",
        degree: "Undergraduate",
        year_started: 2022,
        year_ended: 2026,
        currently_attending: true,
      },
    ]);
  });
});

describe("goals", () => {
  it("splits on new lines and removes bullets", () => {
    expect(goalsFromString("* one\r\n- two\nthree")).toEqual(["one", "two", "three"]);
    expect(goalsFromString(null)).toEqual([]);
  });

  it("joins goals back with new lines", () => {
    expect(goalsToString(["one", "two"])).toBe("one\ntwo");
  });
});

describe("statement links", () => {
  it("accepts http and https links", () => {
    expect(normalizeStatementUrl("  https://docs.google.com/doc  ")).toBe("https://docs.google.com/doc");
    expect(isValidStatementUrl("http://example.com")).toBe(true);
  });

  it("rejects unsafe or broken links", () => {
    expect(normalizeStatementUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeStatementUrl("data:text/html,hi")).toBeNull();
    expect(normalizeStatementUrl("not a link")).toBeNull();
    expect(normalizeStatementUrl("")).toBeNull();
    expect(normalizeStatementUrl(`https://a.com/${"x".repeat(2100)}`)).toBeNull();
  });

  it("builds the statement title", () => {
    expect(statementTitle({ university_name: "UCLA" })).toBe("Statement of Purpose - UCLA");
  });
});
