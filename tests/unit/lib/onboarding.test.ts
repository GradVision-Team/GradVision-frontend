import { describe, expect, it } from "vitest";

import {
  asStringArray,
  createEmptyOnboardingDraft,
  getGraduationYearBounds,
  isOnboardingComplete,
  isOnboardingStep,
  mapDraftToUserUpdate,
  parsePersistedOnboardingState,
  validateOnboardingStep,
  type OnboardingDraft,
} from "@/lib/onboarding";

const thisYear = new Date().getFullYear();

// A fully filled-in survey. Tests remove parts of it to check the errors.
function fullDraft(changes: Partial<OnboardingDraft> = {}): OnboardingDraft {
  return {
    universityName: " SDSU ",
    major: " Computer Engineering ",
    expectedGraduationYear: thisYear + 1,
    researchInterests: ["Computer Science"],
    programInterest: "PhD",
    careerGoals: ["Funding"],
    personalStatement: " Become a professor ",
    ...changes,
  };
}

describe("validateOnboardingStep", () => {
  it("accepts a complete survey on every step", () => {
    expect(validateOnboardingStep(1, fullDraft())).toBeNull();
    expect(validateOnboardingStep(2, fullDraft())).toBeNull();
    expect(validateOnboardingStep(3, fullDraft())).toBeNull();
  });

  it("step 1 asks for university, major and graduation year", () => {
    expect(validateOnboardingStep(1, fullDraft({ universityName: "  " }))).toBe(
      "Pick your current university from the list.",
    );
    expect(validateOnboardingStep(1, fullDraft({ major: "" }))).toBe(
      "Pick your current major from the list.",
    );
    expect(validateOnboardingStep(1, fullDraft({ major: "comp sci lol" }))).toBe(
      "Pick your current major from the list.",
    );
    expect(validateOnboardingStep(1, fullDraft({ expectedGraduationYear: null }))).toBe(
      "Enter your expected graduation year.",
    );
  });

  it("step 1 rejects a graduation year that is too early or too late", () => {
    const { minYear, maxYear } = getGraduationYearBounds();
    const message = `Enter a graduation year between ${minYear} and ${maxYear}.`;

    expect(validateOnboardingStep(1, fullDraft({ expectedGraduationYear: minYear - 1 }))).toBe(message);
    expect(validateOnboardingStep(1, fullDraft({ expectedGraduationYear: maxYear + 1 }))).toBe(message);
    expect(validateOnboardingStep(1, fullDraft({ expectedGraduationYear: 2027.5 }))).toBe(message);
  });

  it("step 2 asks for an interest and a degree path", () => {
    expect(validateOnboardingStep(2, fullDraft({ researchInterests: [] }))).toBe(
      "Select at least one area of study or interest.",
    );
    expect(validateOnboardingStep(2, fullDraft({ programInterest: null }))).toBe("Select a degree path.");
  });

  it("step 3 asks for goals and a short statement", () => {
    expect(validateOnboardingStep(3, fullDraft({ careerGoals: [] }))).toBe(
      "Select at least one thing that matters to you.",
    );
    expect(validateOnboardingStep(3, fullDraft({ personalStatement: "   " }))).toBe(
      "Describe your academic or career goals.",
    );
  });
});

describe("getGraduationYearBounds", () => {
  it("allows this year up to 10 years from now", () => {
    expect(getGraduationYearBounds(new Date(2026, 0, 1))).toEqual({ minYear: 2026, maxYear: 2036 });
  });
});

describe("mapDraftToUserUpdate", () => {
  it("turns the survey into the body the backend expects", () => {
    const body = mapDraftToUserUpdate(fullDraft({ expectedGraduationYear: 2027 }));

    expect(body).toEqual({
      past_education: [
        {
          university_name: "SDSU",
          major: "Computer Engineering",
          degree: "Undergraduate",
          year_started: 2023,
          year_ended: 2027,
          currently_attending: true,
        },
      ],
      research_interests: ["Computer Science"],
      program_interests: ["PhD"],
      career_goals: ["Funding"],
      personal_statement: "Become a professor",
    });
  });

  it("throws if the survey is not finished", () => {
    expect(() => mapDraftToUserUpdate(createEmptyOnboardingDraft())).toThrow("Onboarding draft is incomplete.");
  });
});

describe("isOnboardingComplete", () => {
  const done = {
    past_education: [{ university_name: "SDSU" }],
    research_interests: ["Data Science"],
    program_interests: ["Master's"],
    career_goals: ["Location"],
    personal_statement: "Work in industry",
  };

  it("is true when every part is filled in", () => {
    expect(isOnboardingComplete(done)).toBe(true);
  });

  it("is false when any part is missing or empty", () => {
    expect(isOnboardingComplete({ ...done, past_education: [] })).toBe(false);
    expect(isOnboardingComplete({ ...done, research_interests: null })).toBe(false);
    expect(isOnboardingComplete({ ...done, career_goals: [] })).toBe(false);
    expect(isOnboardingComplete({ ...done, personal_statement: "  " })).toBe(false);
  });
});

describe("small helpers", () => {
  it("asStringArray keeps only strings", () => {
    expect(asStringArray(["a", 1, null, "b"])).toEqual(["a", "b"]);
    expect(asStringArray("not a list")).toEqual([]);
  });

  it("isOnboardingStep only allows 1, 2 and 3", () => {
    expect(isOnboardingStep(1)).toBe(true);
    expect(isOnboardingStep(3)).toBe(true);
    expect(isOnboardingStep(0)).toBe(false);
    expect(isOnboardingStep("2")).toBe(false);
  });
});

describe("parsePersistedOnboardingState", () => {
  it("returns null for missing or broken saved data", () => {
    expect(parsePersistedOnboardingState(null)).toBeNull();
    expect(parsePersistedOnboardingState("{not json")).toBeNull();
    expect(parsePersistedOnboardingState("42")).toBeNull();
    expect(parsePersistedOnboardingState(JSON.stringify({ step: 9, draft: {} }))).toBeNull();
  });

  it("restores a saved survey", () => {
    const saved = { step: 2, draft: fullDraft({ expectedGraduationYear: 2028 }) };
    const result = parsePersistedOnboardingState(JSON.stringify(saved));

    expect(result?.step).toBe(2);
    expect(result?.draft.major).toBe(" Computer Engineering ");
    expect(result?.draft.expectedGraduationYear).toBe(2028);
    expect(result?.draft.programInterest).toBe("PhD");
  });

  it("drops values that are the wrong type", () => {
    const saved = {
      step: 1,
      draft: { universityName: 5, expectedGraduationYear: "2027", programInterest: "MBA", researchInterests: "CS" },
    };
    const result = parsePersistedOnboardingState(JSON.stringify(saved));

    expect(result?.draft.universityName).toBe("");
    expect(result?.draft.expectedGraduationYear).toBeNull();
    expect(result?.draft.programInterest).toBeNull();
    expect(result?.draft.researchInterests).toEqual([]);
  });
});
