"use client";

import { X } from "lucide-react";

type FilterChipProps = {
  label: string;
  onRemove: () => void;
};

export function FilterChip({ label, onRemove }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      className="flex items-center gap-3 rounded-xl bg-[var(--burgundy)] px-1.5 py-1 text-sm text-[var(--white)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
    >
      <span aria-hidden>{label}</span>
      <X className="size-4" aria-hidden />
    </button>
  );
}
