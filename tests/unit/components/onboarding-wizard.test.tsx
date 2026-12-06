import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { ONBOARDING_STORAGE_KEY } from "@/lib/onboarding";

const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function reply(status: number, body?: unknown) {
  return new Response(body === undefined ? "" : JSON.stringify(body), { status });
}

const nextYear = String(new Date().getFullYear() + 1);

beforeEach(() => {
  router.replace.mockClear();
  router.refresh.mockClear();
  window.sessionStorage.clear();
});

// Fills in each step of the survey.
async function fillStep1() {
  await userEvent.type(screen.getByLabelText("Current university"), "SDSU");
  await userEvent.type(screen.getByLabelText("Current major"), "Computer Engineering");
  await userEvent.type(screen.getByLabelText("Expected graduation year"), nextYear);
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
}

async function fillStep2() {
  await userEvent.click(screen.getByLabelText("Computer Engineering"));
  await userEvent.click(screen.getByLabelText("PhD"));
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
}

async function fillStep3() {
  await userEvent.click(screen.getByLabelText("Funding"));
  await userEvent.type(screen.getByLabelText("Academic or career goals"), "Become a professor");
  await userEvent.click(screen.getByRole("button", { name: "Build my GradVision" }));
}

describe("OnboardingWizard", () => {
  it("shows an error if the university is only spaces", async () => {
    render(<OnboardingWizard />);

    // The browser stops a fully empty form, so type spaces to reach our own check.
    await userEvent.type(screen.getByLabelText("Current university"), "   ");
    await userEvent.type(screen.getByLabelText("Current major"), "CompE");
    await userEvent.type(screen.getByLabelText("Expected graduation year"), nextYear);
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("Enter your current university.")).toBeInTheDocument();
  });

  it("goes through all 3 steps, saves the profile and opens the dashboard", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { success: true }));
    vi.stubGlobal("fetch", fetchMock);
    render(<OnboardingWizard />);

    await fillStep1();
    await fillStep2();
    await fillStep3();

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/users/me");
    expect(JSON.parse(options.body)).toMatchObject({
      research_interests: ["Computer Engineering"],
      program_interests: ["PhD"],
      career_goals: ["Funding"],
      personal_statement: "Become a professor",
    });
    expect(router.replace).toHaveBeenCalledWith("/dashboard");
    expect(window.sessionStorage.getItem(ONBOARDING_STORAGE_KEY)).toBeNull();
  });

  it("can go back a step", async () => {
    render(<OnboardingWizard />);

    await fillStep1();
    expect(screen.getByText("Degree path")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Current university")).toHaveValue("SDSU");
  });

  it("remembers progress after a reload", async () => {
    window.sessionStorage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({ step: 2, draft: { universityName: "SDSU", major: "CompE", expectedGraduationYear: 2027 } }),
    );

    render(<OnboardingWizard />);

    expect(await screen.findByText("Degree path")).toBeInTheDocument();
  });

  it("shows the backend error if saving fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(400, { success: false, error: "Invalid data." })));
    render(<OnboardingWizard />);

    await fillStep1();
    await fillStep2();
    await fillStep3();

    expect(await screen.findByText("Invalid data.")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("refreshes the login and tries again when the session expired", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(401, { success: false, error: "Expired" })) // first save
      .mockResolvedValueOnce(reply(200, { success: true })) // refresh
      .mockResolvedValueOnce(reply(200, { success: true })); // second save
    vi.stubGlobal("fetch", fetchMock);
    render(<OnboardingWizard />);

    await fillStep1();
    await fillStep2();
    await fillStep3();

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      "/api/users/me",
      "/api/auth/refresh",
      "/api/users/me",
    ]);
    expect(router.replace).toHaveBeenCalledWith("/dashboard");
  });

  it("sends the user to login if the session can't be refreshed", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(401, { success: false, error: "Expired" }))
      .mockResolvedValueOnce(reply(401));
    vi.stubGlobal("fetch", fetchMock);
    render(<OnboardingWizard />);

    await fillStep1();
    await fillStep2();
    await fillStep3();

    expect(router.replace).toHaveBeenCalledWith("/login");
  });

  it("shows a message when the server is down during refresh", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(401, { success: false, error: "Expired" }))
      .mockResolvedValueOnce(reply(503, { error: "Server is down." }));
    vi.stubGlobal("fetch", fetchMock);
    render(<OnboardingWizard />);

    await fillStep1();
    await fillStep2();
    await fillStep3();

    expect(await screen.findByText("Server is down.")).toBeInTheDocument();
  });
});
