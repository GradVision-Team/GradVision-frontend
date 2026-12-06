import { afterEach, describe, expect, it, vi } from "vitest";

import {
  SAMPLE_DASHBOARD_DATA,
  applicationProgress,
  formatShortDate,
  nextEventForProgram,
  nextStep,
  parseDate,
  progressTone,
  statusBadge,
  universityByProgram,
  upcomingEvents,
  type Application,
  type CalendarEvent,
} from "@/lib/dashboard";

// A blank application. Each test changes only what it needs.
function makeApp(changes: Partial<Application> = {}): Application {
  return {
    application_id: 1,
    user_id: 1,
    program_id: 1,
    program_name: "Computer Science",
    university_name: "SDSU",
    status: "not started",
    transcripts_done: false,
    recommendations_done: false,
    statement_done: false,
    test_scores_done: false,
    notes: null,
    created_at: "2026-01-01",
    updated_at: "2026-01-01",
    ...changes,
  };
}

function makeEvent(id: number, programId: number, date: string, label = "Deadline"): CalendarEvent {
  return { event_id: id, program_id: programId, label, event_type: "deadline", event_date: date };
}

describe("applicationProgress", () => {
  it("is 0 when nothing is done", () => {
    expect(applicationProgress(makeApp())).toBe(0);
  });

  it("counts each finished checklist item as 25%", () => {
    expect(applicationProgress(makeApp({ transcripts_done: true }))).toBe(25);
    expect(
      applicationProgress(makeApp({ transcripts_done: true, statement_done: true, test_scores_done: true })),
    ).toBe(75);
  });

  it("is 100 when everything is done", () => {
    const app = makeApp({
      transcripts_done: true,
      recommendations_done: true,
      statement_done: true,
      test_scores_done: true,
    });
    expect(applicationProgress(app)).toBe(100);
  });
});

describe("nextStep", () => {
  it("points to the first unfinished item", () => {
    expect(nextStep(makeApp())).toBe("Finish transcripts");
    expect(nextStep(makeApp({ transcripts_done: true }))).toBe("Finish recommendations");
  });

  it("says to submit when every item is done", () => {
    const app = makeApp({
      transcripts_done: true,
      recommendations_done: true,
      statement_done: true,
      test_scores_done: true,
    });
    expect(nextStep(app)).toBe("Submit your application");
  });

  it("has its own message for submitted, accepted and rejected", () => {
    expect(nextStep(makeApp({ status: "submitted" }))).toBe("Wait for a decision");
    expect(nextStep(makeApp({ status: "accepted" }))).toBe("Review your offer");
    expect(nextStep(makeApp({ status: "rejected" }))).toBe("Look at other programs");
  });
});

describe("statusBadge", () => {
  it("gives every status a label and a color", () => {
    expect(statusBadge("submitted")).toEqual({ label: "Submitted", tone: "green" });
    expect(statusBadge("accepted")).toEqual({ label: "Accepted", tone: "green" });
    expect(statusBadge("rejected")).toEqual({ label: "Rejected", tone: "red" });
    expect(statusBadge("in progress")).toEqual({ label: "In progress", tone: "blue" });
    expect(statusBadge("not started")).toEqual({ label: "Not started", tone: "gold" });
  });
});

describe("progressTone", () => {
  it("is gold when behind, blue in the middle, green when almost done", () => {
    expect(progressTone(0)).toBe("gold");
    expect(progressTone(39)).toBe("gold");
    expect(progressTone(40)).toBe("blue");
    expect(progressTone(74)).toBe("blue");
    expect(progressTone(75)).toBe("green");
    expect(progressTone(100)).toBe("green");
  });
});

describe("dates", () => {
  it("reads a date as a local calendar day, with or without a time", () => {
    const a = parseDate("2026-12-01");
    const b = parseDate("2026-12-01T00:00:00");
    expect(a.getFullYear()).toBe(2026);
    expect(a.getMonth()).toBe(11); // December
    expect(a.getDate()).toBe(1);
    expect(b.getTime()).toBe(a.getTime());
  });

  it("formats a short date like 'Dec 01'", () => {
    expect(formatShortDate("2026-12-01")).toBe("Dec 01");
  });
});

describe("upcoming events", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("drops past events and sorts the rest soonest first", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3)); // Dec 3, 2026

    const events = [
      makeEvent(1, 1, "2026-12-20"),
      makeEvent(2, 1, "2026-11-30"), // already passed
      makeEvent(3, 1, "2026-12-03"), // today still counts
      makeEvent(4, 1, "2026-12-10"),
    ];

    expect(upcomingEvents(events).map((e) => e.event_id)).toEqual([3, 4, 1]);
  });

  it("prefers the application deadline for a program", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3));

    const events = [
      makeEvent(1, 7, "2026-12-05", "Info session"),
      makeEvent(2, 7, "2026-12-15", "Application deadline"),
      makeEvent(3, 8, "2026-12-04", "Application deadline"),
    ];

    expect(nextEventForProgram(events, 7)?.event_id).toBe(2);
  });

  it("falls back to the soonest event when there is no application deadline", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3));

    const events = [makeEvent(1, 7, "2026-12-09", "Interview"), makeEvent(2, 7, "2026-12-05", "Info session")];

    expect(nextEventForProgram(events, 7)?.event_id).toBe(2);
    expect(nextEventForProgram(events, 99)).toBeUndefined();
  });
});

describe("universityByProgram", () => {
  it("maps program ids to university names from saved programs and applications", () => {
    const map = universityByProgram(SAMPLE_DASHBOARD_DATA);
    expect(map.get(4)).toBe("Stanford");
    expect(map.get(2)).toBe("UC San Diego");
  });
});
