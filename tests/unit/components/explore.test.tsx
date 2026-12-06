import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SearchPageContent } from "@/components/search/search-page-content";
import * as api from "@/lib/api";
import type { SearchProgramResult } from "@/lib/api";

// Replace the backend calls with fakes. Each test decides what they return.
vi.mock("@/lib/api", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...real,
    searchPrograms: vi.fn(),
    getSavedProgramIds: vi.fn(),
    getApplicationProgramIds: vi.fn(),
    saveProgram: vi.fn(),
    unsaveProgram: vi.fn(),
    createApplication: vi.fn(),
    getProfessorPapers: vi.fn(),
  };
});

const mocked = vi.mocked(api);

function program(id: number, name: string, changes: Partial<SearchProgramResult> = {}): SearchProgramResult {
  return {
    program_id: id,
    program_name: name,
    degree_type: "PhD",
    field: "Computer Science",
    price: null,
    funding_available: true,
    program_start: 2027,
    program_end: 2032,
    match_score: 80,
    next_deadline: null,
    university: { university_id: 1, university_name: `University ${id}`, location: "San Diego" },
    professors: [],
    ...changes,
  };
}

const professor = {
  professor_id: 5,
  name: "Dr. Smith",
  department: "ECE",
  university_id: 1,
  research_interests: ["Robotics", "Control"],
};

beforeEach(() => {
  vi.clearAllMocks();
  mocked.searchPrograms.mockResolvedValue([
    program(1, "PhD Robotics", { professors: [professor] }),
    program(2, "MS Data Science", { match_score: null }),
  ]);
  mocked.getSavedProgramIds.mockResolvedValue([2]);
  mocked.getApplicationProgramIds.mockResolvedValue([]);
  mocked.saveProgram.mockResolvedValue();
  mocked.unsaveProgram.mockResolvedValue();
  mocked.createApplication.mockResolvedValue();
  mocked.getProfessorPapers.mockResolvedValue([]);
});

// Finds the card for one program by its name.
async function card(name: string) {
  const title = await screen.findByText(name);
  return title.closest("article")!;
}

describe("Explore page", () => {
  it("loads programs when it opens", async () => {
    render(<SearchPageContent />);

    expect(await screen.findByText("PhD Robotics")).toBeInTheDocument();
    expect(screen.getByText("80% Match")).toBeInTheDocument();
    expect(screen.getByText("Match unavailable")).toBeInTheDocument();
    expect(mocked.searchPrograms).toHaveBeenCalledWith({
      search: undefined,
      location: undefined,
      degreeType: undefined,
    });
  });

  it("searches with the typed text", async () => {
    render(<SearchPageContent />);
    await screen.findByText("PhD Robotics");

    await userEvent.type(screen.getByPlaceholderText("Search Programs..."), "  robotics ");
    await userEvent.click(screen.getByRole("button", { name: "Search programs" }));

    await waitFor(() =>
      expect(mocked.searchPrograms).toHaveBeenLastCalledWith(expect.objectContaining({ search: "robotics" })),
    );
  });

  it("filters by degree and location, and removes a filter with its chip", async () => {
    render(<SearchPageContent />);
    await screen.findByText("PhD Robotics");

    await userEvent.click(screen.getByRole("checkbox", { name: "PhD" }));
    await waitFor(() =>
      expect(mocked.searchPrograms).toHaveBeenLastCalledWith(expect.objectContaining({ degreeType: ["PhD"] })),
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "Stanford" }));
    await waitFor(() =>
      expect(mocked.searchPrograms).toHaveBeenLastCalledWith(
        expect.objectContaining({ degreeType: ["PhD"], location: ["Stanford"] }),
      ),
    );

    await userEvent.click(screen.getByRole("button", { name: "Remove filter PhD" }));
    await waitFor(() =>
      expect(mocked.searchPrograms).toHaveBeenLastCalledWith(
        expect.objectContaining({ degreeType: undefined, location: ["Stanford"] }),
      ),
    );
  });

  it("says when nothing is found", async () => {
    mocked.searchPrograms.mockResolvedValue([]);
    render(<SearchPageContent />);

    expect(await screen.findByText("No programs found.")).toBeInTheDocument();
  });

  it("shows an error when search fails", async () => {
    mocked.searchPrograms.mockRejectedValue(new Error("Unable to search programs."));
    render(<SearchPageContent />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to search programs.");
  });

  it("saves and unsaves programs", async () => {
    render(<SearchPageContent />);

    const robotics = await card("PhD Robotics");
    await userEvent.click(within(robotics).getByRole("button", { name: "Save program" }));
    expect(mocked.saveProgram).toHaveBeenCalledWith(1);
    expect(await within(robotics).findByRole("button", { name: "Remove saved program" })).toBeInTheDocument();

    const dataScience = await card("MS Data Science");
    await userEvent.click(within(dataScience).getByRole("button", { name: "Remove saved program" }));
    expect(mocked.unsaveProgram).toHaveBeenCalledWith(2);
  });

  it("shows an error if saving fails", async () => {
    mocked.saveProgram.mockRejectedValue(new Error("Unable to save program."));
    render(<SearchPageContent />);

    const robotics = await card("PhD Robotics");
    await userEvent.click(within(robotics).getByRole("button", { name: "Save program" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to save program.");
  });

  it("starts an application once", async () => {
    render(<SearchPageContent />);

    const robotics = await card("PhD Robotics");
    await userEvent.click(within(robotics).getByRole("button", { name: "Start application" }));

    expect(mocked.createApplication).toHaveBeenCalledWith(1);
    expect(await within(robotics).findByRole("button", { name: "Started" })).toBeInTheDocument();
  });

  it("shows an error if starting an application fails", async () => {
    mocked.createApplication.mockRejectedValue(new Error("Unable to start application."));
    render(<SearchPageContent />);

    const robotics = await card("PhD Robotics");
    await userEvent.click(within(robotics).getByRole("button", { name: "Start application" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to start application.");
  });

  it("opens a professor's papers and closes them again", async () => {
    mocked.getProfessorPapers.mockResolvedValue([
      {
        paper_id: 1,
        title: "Walking Robots",
        authors: ["Smith"],
        professor_ids: [5],
        topics: [],
        abstract: null,
        publication_date: "2025-01-01",
        external_id_openalex: null,
        link: "https://example.com/paper",
      },
    ]);
    render(<SearchPageContent />);

    expect(await screen.findByText(/Robotics, Control/)).toBeInTheDocument();
    const name = screen.getByRole("button", { name: "Dr. Smith" });

    await userEvent.click(name);
    expect(await screen.findByText("Walking Robots")).toBeInTheDocument();
    expect(mocked.getProfessorPapers).toHaveBeenCalledWith(5);

    await userEvent.click(name);
    expect(screen.queryByText("Walking Robots")).not.toBeInTheDocument();

    // Opening again uses the papers already loaded.
    await userEvent.click(name);
    expect(await screen.findByText("Walking Robots")).toBeInTheDocument();
    expect(mocked.getProfessorPapers).toHaveBeenCalledTimes(1);
  });

  it("says when a professor has no papers", async () => {
    render(<SearchPageContent />);

    await userEvent.click(await screen.findByRole("button", { name: "Dr. Smith" }));

    expect(await screen.findByText("No papers found.")).toBeInTheDocument();
  });

  it("shows an error if papers fail to load", async () => {
    mocked.getProfessorPapers.mockRejectedValue(new Error("Unable to load papers."));
    render(<SearchPageContent />);

    await userEvent.click(await screen.findByRole("button", { name: "Dr. Smith" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load papers.");
  });
});
