import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ApplicationProgress,
  SavedResearch,
  UpcomingDeadlines,
} from "@/components/dashboard/dashboard-sections";
import { MyApplications } from "@/components/dashboard/my-applications";
import { SavedProgramsList } from "@/components/dashboard/saved-programs-list";
import { SAMPLE_DASHBOARD_DATA, type DashboardData } from "@/lib/dashboard";

// The saved programs list calls router.refresh(), so give it a fake router.
const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

const empty: DashboardData = { applications: [], tasks: [], savedPrograms: [], events: [] };

// Freeze "today" so the sample deadlines count as upcoming.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 20)); // Nov 20, 2026
  refresh.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ApplicationProgress", () => {
  it("shows a progress bar and percent for each application", () => {
    render(<ApplicationProgress data={SAMPLE_DASHBOARD_DATA} />);

    expect(screen.getByRole("progressbar", { name: "University of Chicago progress" })).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument(); // 3 of 4 steps done
    expect(screen.getByText("25%")).toBeInTheDocument(); // UCLA: 1 of 4
  });

  it("shows an empty message with a link when there are no applications", () => {
    render(<ApplicationProgress data={empty} />);
    expect(screen.getByText(/no applications yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find programs" })).toHaveAttribute("href", "/explore");
  });
});

describe("UpcomingDeadlines", () => {
  it("shows the next 4 deadlines with the school name", () => {
    render(<UpcomingDeadlines data={SAMPLE_DASHBOARD_DATA} />);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent("Statement review");
    expect(items[0]).toHaveTextContent("University of Chicago");
    expect(items[0]).toHaveTextContent("Nov 25");
  });

  it("shows an empty message when nothing is coming up", () => {
    render(<UpcomingDeadlines data={empty} />);
    expect(screen.getByText(/no upcoming deadlines/i)).toBeInTheDocument();
  });
});

describe("SavedResearch", () => {
  it("counts saved programs", () => {
    render(<SavedResearch data={SAMPLE_DASHBOARD_DATA} />);

    const programs = screen.getByText("Programs").closest("li")!;
    expect(within(programs).getByText("4")).toBeInTheDocument();
  });

  it("says when nothing is saved", () => {
    render(<SavedResearch data={empty} />);
    expect(screen.getByText(/no saved programs yet/i)).toBeInTheDocument();
  });
});

describe("SavedProgramsList", () => {
  const { savedPrograms, applications } = SAMPLE_DASHBOARD_DATA;

  it("marks programs that already have an application", () => {
    render(<SavedProgramsList savedPrograms={savedPrograms} applications={applications} />);

    const stanford = screen.getByText("Stanford").closest("li")!;
    const uchicago = screen.getByText("University of Chicago").closest("li")!;
    expect(within(stanford).getByRole("button", { name: "Start application" })).toBeInTheDocument();
    expect(within(uchicago).getByText("In applications")).toBeInTheDocument();
  });

  it("starts an application and refreshes the page", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<SavedProgramsList savedPrograms={savedPrograms} applications={applications} />);

    await user.click(screen.getByRole("button", { name: "Start application" }));

    const stanford = screen.getByText("Stanford").closest("li")!;
    expect(await within(stanford).findByText("In applications")).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ program_id: 4 });
    expect(refresh).toHaveBeenCalled();
  });

  it("shows an error if starting fails", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 500 })));
    render(<SavedProgramsList savedPrograms={savedPrograms} applications={applications} />);

    await user.click(screen.getByRole("button", { name: "Start application" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to start application.");
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("MyApplications", () => {
  it("shows a card for each application with status and next step", () => {
    render(
      <MyApplications
        applications={SAMPLE_DASHBOARD_DATA.applications}
        events={SAMPLE_DASHBOARD_DATA.events}
      />,
    );

    const ucla = screen.getByRole("heading", { name: "UCLA" }).closest("li")!;
    expect(within(ucla).getByText("Not started")).toBeInTheDocument();
    expect(within(ucla).getByText(/Next: Finish recommendations/)).toBeInTheDocument();
    expect(within(ucla).getByText("Application deadline")).toBeInTheDocument();
    expect(within(ucla).getByText("Dec 01")).toBeInTheDocument();
  });

  it("opens and closes the checklist", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <MyApplications
        applications={[SAMPLE_DASHBOARD_DATA.applications[2]]}
        events={[]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Checklist" }));
    expect(screen.getByText("Transcripts")).toBeInTheDocument();
    expect(screen.getByText("(done)")).toBeInTheDocument();
    expect(screen.getAllByText("(not done)")).toHaveLength(3);
    expect(screen.getByText("Not set")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hide checklist" }));
    expect(screen.queryByText("Transcripts")).not.toBeInTheDocument();
  });

  it("shows an empty message when there are no applications", () => {
    render(<MyApplications applications={[]} events={[]} />);
    expect(screen.getByText(/haven't started any applications/i)).toBeInTheDocument();
  });
});
