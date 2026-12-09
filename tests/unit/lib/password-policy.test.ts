import { describe, expect, it } from "vitest";

import { getPasswordErrors } from "@/lib/password-policy";

describe("getPasswordErrors", () => {
  it.each([
    ["fewer than 8 characters", "Ab1!xyz", "at least 8 characters"],
    ["missing uppercase", "abcdef1!", "uppercase letter"],
    ["missing number", "Abcdefg!", "number"],
    ["missing special character", "Abcdefg1", "special character"],
    ["space instead of punctuation", "Abcdef1 ", "special character"],
  ])("rejects %s", (_name, password, expectedMessage) => {
    const errors = getPasswordErrors(password);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(expectedMessage);
  });

  it("reports all missing requirements for an empty password", () => {
    const message = getPasswordErrors("").join(" ");

    expect(message).toContain("at least 8 characters");
    expect(message).toContain("uppercase letter");
    expect(message).toContain("number");
    expect(message).toContain("special character");
  });

  it.each([
    ["exactly 8 characters", "Abcdef1!"],
    ["more than 8 characters", "Abcdefg1!"],
    ["no lowercase letters", "ABCDEF1!"],
    ["underscore as punctuation", "Abcdef1_"],
    ["exactly 72 UTF-8 bytes", "A1!" + "a".repeat(69)],
  ])("accepts %s", (_name, password) => {
    expect(getPasswordErrors(password)).toEqual([]);
  });

  it("rejects passwords exceeding 72 UTF-8 bytes", () => {
    expect(getPasswordErrors("A1!" + "a".repeat(70))).toEqual([
      "Password must be 72 UTF-8 bytes or fewer.",
    ]);
  });

  it("measures the byte limit correctly for Unicode", () => {
    // 38 characters, but 73 UTF-8 bytes.
    const password = "A1!" + "é".repeat(35);

    expect(getPasswordErrors(password)).toEqual([
      "Password must be 72 UTF-8 bytes or fewer.",
    ]);
  });

  it("counts Unicode code points for the minimum length", () => {
    // Seven code points, even though JavaScript .length returns eight.
    const password = "Ab1!xy😀";

    expect(getPasswordErrors(password).join(" ")).toContain(
      "at least 8 characters",
    );
  });
});