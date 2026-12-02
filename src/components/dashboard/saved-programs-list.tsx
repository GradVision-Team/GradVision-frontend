"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { muted, primaryButton } from "@/components/dashboard/dashboard-ui";
import { createApplication } from "@/lib/api";
import type { Application, SavedProgram } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

export function SavedProgramsList({
  savedPrograms,
  applications,
}: {
  savedPrograms: SavedProgram[];
  applications: Application[];
}) {
  const router = useRouter();
  const [startedIds, setStartedIds] = useState(() =>
    new Set(applications.map((app) => app.program_id)),
  );
  const [startingId, setStartingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (savedPrograms.length === 0) {
    return (
      <p className={cn("mt-4 text-[11px]", muted)}>
        No saved programs yet. Heart a program in Explore to bookmark it here.
      </p>
    );
  }

  async function handleStart(programId: number) {
    if (startedIds.has(programId) || startingId !== null) {
      return;
    }

    setStartingId(programId);
    setError(null);

    try {
      await createApplication(programId);
      setStartedIds((current) => new Set(current).add(programId));
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start application.",
      );
    } finally {
      setStartingId(null);
    }
  }

  return (
    <div className="mt-4">
      <h3 className="text-[12px] font-extrabold text-[var(--blue)]">
        Saved programs
      </h3>
      {error && (
        <p className="mt-2 text-[11px] text-red-600" role="alert">
          {error}
        </p>
      )}
      <ul className="mt-2 flex flex-col gap-2">
        {savedPrograms.map((program) => {
          const started = startedIds.has(program.program_id);
          const starting = startingId === program.program_id;

          return (
            <li
              key={program.program_id}
              className="flex items-center justify-between gap-3 rounded-[10px] border border-(--blue) bg-[var(--cream)] px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">
                  {program.university_name}
                </p>
                <p className={cn("truncate text-[10px]", muted)}>
                  {program.program_name}
                </p>
              </div>
              {started ? (
                <span className={cn("shrink-0 text-[10px] font-bold", muted)}>
                  In applications
                </span>
              ) : (
                <button
                  type="button"
                  disabled={starting}
                  className={cn(primaryButton, "shrink-0")}
                  onClick={() => {
                    void handleStart(program.program_id);
                  }}
                >
                  {starting ? "Starting…" : "Start application"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
