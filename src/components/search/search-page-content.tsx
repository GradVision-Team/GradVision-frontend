"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Heart, Search } from "lucide-react";

import { FilterChip } from "@/components/search/filter-chip";
import {
  createApplication,
  getApplicationProgramIds,
  getProfessorPapers,
  getSavedProgramIds,
  saveProgram,
  searchPrograms,
  unsaveProgram,
  type DegreeType,
  type Paper,
  type SearchProgramResult,
} from "@/lib/api";

type ProgramResultCardProps = {
  result: SearchProgramResult;
  saved?: boolean;
  onSave?: (programId: number) => void | Promise<void>;
  started?: boolean;
  starting?: boolean;
  onStartApplication?: (programId: number) => void | Promise<void>;

  expandedProfessorId: number | null;
  papersByProfessor: Record<number, Paper[]>;
  loadingProfessorId: number | null;
  onProfessorClick: (professorId: number) => void;
};

const DEGREE_OPTIONS: {
  value: DegreeType;
  label: string;
}[] = [
  { value: "Masters", label: "Master's" },
  { value: "PhD", label: "PhD" },
  { value: "Combined", label: "Combined Degree" },
];

const LOCATION_OPTIONS = [
  "San Diego",
  "Stanford",
  "Cambridge",
];

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]";

/** Secondary text on cream cards — darkened for WCAG AA on #fff3c5 */
const secondaryOnCream = "text-[#4a5f73]";

export function SearchPageContent() {
  const [query, setQuery] = useState("");

  const [degreeType, setDegreeType] = useState<
    DegreeType[]
  >([]);

  const [location, setLocation] = useState<string[]>([]);

  const [programs, setPrograms] = useState<
    SearchProgramResult[]
  >([]);

  const [savedProgramIds, setSavedProgramIds] = useState<
    number[]
  >([]);

  const [applicationProgramIds, setApplicationProgramIds] =
    useState<number[]>([]);

  const [startingProgramId, setStartingProgramId] = useState<
    number | null
  >(null);

  const [expandedProfessorId, setExpandedProfessorId] =
    useState<number | null>(null);

  const [papersByProfessor, setPapersByProfessor] =
    useState<Record<number, Paper[]>>({});

  const [loadingProfessorId, setLoadingProfessorId] =
    useState<number | null>(null);

  // Starts as true because the page loads programs as soon as it opens.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Gets the programs plus which ones are saved or already applied to.
  async function fetchResults(
    searchText: string,
    degreeTypes: DegreeType[],
    locations: string[],
  ) {
    const results = await searchPrograms({
      search: searchText.trim() || undefined,
      location: locations.length > 0 ? locations : undefined,
      degreeType: degreeTypes.length > 0 ? degreeTypes : undefined,
    });

    const [savedIds, applicationIds] = await Promise.all([
      getSavedProgramIds(),
      getApplicationProgramIds(),
    ]);

    return { results, savedIds, applicationIds };
  }

  function showResults(data: Awaited<ReturnType<typeof fetchResults>>) {
    setSavedProgramIds(data.savedIds);
    setApplicationProgramIds(data.applicationIds);
    setPrograms(data.results);
  }

  function showError(err: unknown) {
    setError(err instanceof Error ? err.message : "Unable to search programs.");
  }

  async function runSearch(
    nextDegreeTypes = degreeType,
    nextLocations = location,
  ) {
    setLoading(true);
    setError(null);

    try {
      showResults(await fetchResults(query, nextDegreeTypes, nextLocations));
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  // Load all programs once when the page opens.
  // State is only set after the data comes back, and is skipped if the user
  // already left the page.
  useEffect(() => {
    let left = false;

    fetchResults("", [], [])
      .then((data) => {
        if (!left) showResults(data);
      })
      .catch((err) => {
        if (!left) showError(err);
      })
      .finally(() => {
        if (!left) setLoading(false);
      });

    return () => {
      left = true;
    };
    // Only on first load. Later searches go through runSearch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    await runSearch();
  }

  async function handleSaveProgram(programId: number) {
    const isCurrentlySaved =
      savedProgramIds.includes(programId);

    try {
      if (isCurrentlySaved) {
        await unsaveProgram(programId);

        setSavedProgramIds((currentIds) =>
          currentIds.filter((id) => id !== programId),
        );
      } else {
        await saveProgram(programId);

        setSavedProgramIds((currentIds) => [
          ...currentIds,
          programId,
        ]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update saved program.",
      );
    }
  }

  async function handleStartApplication(programId: number) {
    if (applicationProgramIds.includes(programId)) {
      return;
    }

    setStartingProgramId(programId);
    setError(null);

    try {
      await createApplication(programId);
      setApplicationProgramIds((currentIds) => [
        ...currentIds,
        programId,
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start application.",
      );
    } finally {
      setStartingProgramId(null);
    }
  }

  async function handleProfessorClick(
    professorId: number,
  ) {
    if (expandedProfessorId === professorId) {
      setExpandedProfessorId(null);
      return;
    }

    setExpandedProfessorId(professorId);
    setError(null);

    if (papersByProfessor[professorId]) {
      return;
    }

    setLoadingProfessorId(professorId);

    try {
      const professorPapers =
        await getProfessorPapers(professorId);

      setPapersByProfessor((currentPapers) => ({
        ...currentPapers,
        [professorId]: professorPapers,
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load professor papers.",
      );
    } finally {
      setLoadingProfessorId(null);
    }
  }

  function toggleDegreeType(degree: DegreeType) {
    const nextDegreeTypes = degreeType.includes(degree)
      ? degreeType.filter(
          (currentDegree) => currentDegree !== degree,
        )
      : [...degreeType, degree];

    setDegreeType(nextDegreeTypes);

    void runSearch(nextDegreeTypes, location);
  }

  function toggleLocation(locationValue: string) {
    const nextLocations = location.includes(locationValue)
      ? location.filter(
          (currentLocation) =>
            currentLocation !== locationValue,
        )
      : [...location, locationValue];

    setLocation(nextLocations);

    void runSearch(degreeType, nextLocations);
  }

  return (
    <section className="space-y-5 p-4 md:p-6">
      <form
        onSubmit={handleSearch}
        className="flex w-full items-center gap-3"
      >
        <div className="relative flex-1">
          <label htmlFor="program-search" className="sr-only">
            Search programs
          </label>
          <input
            id="program-search"
            value={query}
            onChange={(event) =>
              setQuery(event.target.value)
            }
            placeholder="Search Programs..."
            className={`w-full rounded-full border border-[var(--blue)] bg-transparent px-5 py-2 pr-12 text-[var(--blue)] outline-none ${focusRing}`}
          />

          <button
            type="submit"
            disabled={loading}
            aria-label="Search programs"
            className={`absolute right-3 top-1/2 -translate-y-1/2 rounded-full text-[var(--blue)] ${focusRing}`}
          >
            <Search className="size-5" aria-hidden />
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-[175px_minmax(0,1fr)]">
        <aside className="h-fit bg-[#fff3c5] text-[var(--blue)]">
          <h2 className="bg-[#dfc35d] px-2 py-1 text-xl">
            Filters
          </h2>

          <div className="space-y-4 px-2 py-4">
            <fieldset>
              <legend className="mb-2 text-xl">
                Program Type
              </legend>

              {DEGREE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2 py-1 text-base"
                >
                  <input
                    type="checkbox"
                    checked={degreeType.includes(
                      option.value,
                    )}
                    onChange={() =>
                      toggleDegreeType(option.value)
                    }
                    className="size-3 accent-[var(--blue)]"
                  />

                  <span>{option.label}</span>
                </label>
              ))}
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-xl">
                Location
              </legend>

              {LOCATION_OPTIONS.map((locationOption) => (
                <label
                  key={locationOption}
                  className="flex cursor-pointer items-center gap-2 py-1 text-base"
                >
                  <input
                    type="checkbox"
                    checked={location.includes(
                      locationOption,
                    )}
                    onChange={() =>
                      toggleLocation(locationOption)
                    }
                    className="size-3 accent-[var(--blue)]"
                  />

                  <span>{locationOption}</span>
                </label>
              ))}
            </fieldset>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap gap-3">
            {degreeType.map((selectedDegree) => {
              const option = DEGREE_OPTIONS.find(
                (degreeOption) =>
                  degreeOption.value === selectedDegree,
              );

              return (
                <FilterChip
                  key={selectedDegree}
                  label={
                    option?.label ?? selectedDegree
                  }
                  onRemove={() =>
                    toggleDegreeType(selectedDegree)
                  }
                />
              );
            })}

            {location.map((selectedLocation) => (
              <FilterChip
                key={selectedLocation}
                label={selectedLocation}
                onRemove={() =>
                  toggleLocation(selectedLocation)
                }
              />
            ))}
          </div>

          {error && (
            <p className="mb-4 text-red-600" role="alert">
              {error}
            </p>
          )}

          {!loading &&
            !error &&
            programs.length === 0 && (
              <p className="text-[var(--blue)]">
                No programs found.
              </p>
            )}

          <div className="space-y-4">
            {programs.map((program) => (
              <ProgramResultCard
                key={program.program_id}
                result={program}
                saved={savedProgramIds.includes(
                  program.program_id,
                )}
                onSave={handleSaveProgram}
                started={applicationProgramIds.includes(
                  program.program_id,
                )}
                starting={
                  startingProgramId === program.program_id
                }
                onStartApplication={handleStartApplication}
                expandedProfessorId={
                  expandedProfessorId
                }
                papersByProfessor={papersByProfessor}
                loadingProfessorId={loadingProfessorId}
                onProfessorClick={handleProfessorClick}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProgramResultCard({
  result,
  saved = false,
  onSave,
  started = false,
  starting = false,
  onStartApplication,
  expandedProfessorId,
  papersByProfessor,
  loadingProfessorId,
  onProfessorClick,
}: ProgramResultCardProps) {
  const duration =
    result.program_start !== null &&
    result.program_end !== null
      ? result.program_end - result.program_start
      : null;

  return (
    <article className="min-h-[150px] border-l-4 border-[var(--gold)] bg-[#fff3c5] px-4 py-3 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif text-xl leading-tight text-[var(--blue)] sm:text-2xl">
            {result.university.university_name}
          </h2>

          <p className="mt-1 text-base text-[var(--blue)] sm:text-xl">
            <em>
              {result.university.location ??
                "Location unavailable"}
            </em>

            <span className="ml-4 sm:ml-8">
              {result.degree_type}
              {duration !== null
                ? ` - ${duration} Years`
                : ""}
            </span>
          </p>

          <p className="mt-2 text-base text-[var(--blue)] sm:text-xl">
            {result.program_name}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => {
              void onSave?.(result.program_id);
            }}
            aria-label={
              saved ? "Remove saved program" : "Save program"
            }
            className={`flex size-10 items-center justify-center rounded-full bg-[var(--burgundy)] text-[var(--white)] hover:opacity-90 ${focusRing}`}
          >
            <Heart
              className="size-6"
              fill={saved ? "currentColor" : "none"}
              strokeWidth={2}
              aria-hidden
            />
          </button>

          <p className="text-right text-base text-[var(--blue)] sm:text-xl">
            {result.match_score === null
              ? "Match unavailable"
              : `${result.match_score}% Match`}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        {result.professors.length === 0 && (
          <p className={`text-lg ${secondaryOnCream}`}>
            No professors found.
          </p>
        )}

        {result.professors.slice(0, 3).map((professor) => {
          const isExpanded =
            expandedProfessorId ===
            professor.professor_id;

          const papers =
            papersByProfessor[
              professor.professor_id
            ] ?? [];

          const papersPanelId = `professor-papers-${professor.professor_id}`;

          return (
            <div
              key={professor.professor_id}
              className="grid grid-cols-1 gap-x-6 gap-y-1 text-base sm:grid-cols-[minmax(0,220px)_1fr] sm:text-lg"
            >
              <button
                type="button"
                onClick={() =>
                  onProfessorClick(
                    professor.professor_id,
                  )
                }
                aria-expanded={isExpanded}
                aria-controls={papersPanelId}
                className={`text-left font-bold text-[var(--blue)] underline-offset-2 hover:underline ${focusRing}`}
              >
                {professor.name}
              </button>

              <span className={secondaryOnCream}>
                Research:{" "}
                {professor.research_interests?.join(
                  ", ",
                ) ||
                  "Research information unavailable"}
              </span>

              {isExpanded && (
                <div
                  id={papersPanelId}
                  className="col-span-full max-h-48 overflow-y-auto rounded border border-[var(--blue)] bg-[#fff3c5] p-3 text-base"
                >
                  {loadingProfessorId ===
                    professor.professor_id && (
                    <p className="text-[var(--blue)]">
                      Loading papers...
                    </p>
                  )}

                  {loadingProfessorId !==
                    professor.professor_id &&
                    papers.length === 0 && (
                      <p>No papers found.</p>
                    )}

                  {papers.map((paper) => (
                    <div
                      key={paper.paper_id}
                      className="border-b py-2 last:border-b-0"
                    >
                      <p className="font-semibold text-[var(--blue)]">
                        {paper.title}
                      </p>

                      {paper.publication_date && (
                        <p className={`text-sm ${secondaryOnCream}`}>
                          Published:{" "}
                          {paper.publication_date}
                        </p>
                      )}

                      {paper.link && (
                        <a
                          href={paper.link}
                          target="_blank"
                          rel="noreferrer"
                          className={`text-sm text-[var(--blue)] underline ${focusRing}`}
                        >
                          View paper
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4">
        <button
          type="button"
          disabled={started || starting}
          onClick={() => {
            void onStartApplication?.(result.program_id);
          }}
          className={`rounded-md bg-[var(--blue)] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-50 ${focusRing}`}
        >
          {started
            ? "Started"
            : starting
              ? "Starting…"
              : "Start application"}
        </button>
      </div>
    </article>
  );
}
