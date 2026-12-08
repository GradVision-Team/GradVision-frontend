"use client";

import { Check, ChevronDown, Loader2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

export type ComboboxOption = {
  /** Unique key for the option. */
  id: string;
  /** The value that gets saved, e.g. "San Diego State University". */
  label: string;
  /** Optional small grey text under the label, e.g. "San Diego, United States". */
  detail?: string;
};

type ComboboxProps = {
  id: string;
  label: string;
  /** The chosen value. Empty string means nothing has been picked yet. */
  value: string;
  /** Called with the picked label, or "" when the user clears or starts typing again. */
  onChange: (value: string) => void;
  /** Returns the options that match what the user typed. */
  loadOptions: (query: string) => Promise<ComboboxOption[]> | ComboboxOption[];
  placeholder?: string;
  /** Show options only after this many characters (use 2+ for remote search). */
  minQueryLength?: number;
  emptyMessage?: string;
  inputClassName?: string;
  labelClassName?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
};

/**
 * A type-to-search dropdown. The user can only end up with a value that came
 * from the list: typing changes the search, and the value is set only when an
 * option is picked.
 */
export function Combobox({
  id,
  label,
  value,
  onChange,
  loadOptions,
  placeholder,
  minQueryLength = 0,
  emptyMessage = "No matches. Try a different spelling.",
  inputClassName,
  labelClassName,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: ComboboxProps) {
  const listId = useId();
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ComboboxOption[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);

  // Keep the text box in sync when the saved value changes from outside.
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value) setQuery(value);
  }

  // Load matching options while the list is open (debounced for remote search).
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    // Too short to search: the list is hidden, so there is nothing to load.
    if (trimmed.length < minQueryLength) return;

    const requestId = ++requestRef.current;
    const delay = minQueryLength > 0 ? 250 : 0;
    const timer = setTimeout(async () => {
      setLoading(true);
      setLoadFailed(false);
      try {
        const result = await loadOptions(trimmed);
        if (requestId === requestRef.current) {
          setOptions(result);
          setActiveIndex(result.length > 0 ? 0 : -1);
        }
      } catch {
        if (requestId === requestRef.current) {
          setOptions([]);
          setLoadFailed(true);
        }
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [open, query, minQueryLength, loadOptions]);

  // Close when clicking outside; put back the last picked value.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery(value);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, value]);

  function pick(option: ComboboxOption) {
    onChange(option.label);
    setQuery(option.label);
    setOpen(false);
  }

  function clear() {
    onChange("");
    setQuery("");
    setOpen(true);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      if (open && activeIndex >= 0 && options[activeIndex]) {
        event.preventDefault();
        pick(options[activeIndex]);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
      setQuery(value);
    }
  }

  const tooShort = query.trim().length < minQueryLength;
  const showList = open && !tooShort;
  const activeId =
    showList && activeIndex >= 0 && options[activeIndex]
      ? `${listId}-option-${activeIndex}`
      : undefined;

  return (
    <div ref={wrapperRef} className="flex flex-col gap-2">
      <label htmlFor={id} className={labelClassName ?? "text-base font-medium"}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          placeholder={placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            // Typed text is not a valid pick until an option is chosen.
            if (value) onChange("");
          }}
          onKeyDown={onKeyDown}
          className={cn(inputClassName, "pr-16")}
        />
        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[var(--blue)]">
          {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {query ? (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear selection"
              className="rounded p-0.5 hover:opacity-70"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : (
            <ChevronDown className="size-4" aria-hidden />
          )}
        </div>

        {showList ? (
          <ul
            id={listId}
            role="listbox"
            aria-label="Suggestions"
            className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-[12px] border border-[var(--blue)] bg-[var(--white)] py-1 text-[var(--blue)] shadow-lg"
          >
            {options.map((option, index) => (
              <li
                key={option.id}
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={option.label === value}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => pick(option)}
                onMouseEnter={() => setActiveIndex(index)}
                className={cn(
                  "flex cursor-pointer items-start gap-2 px-4 py-2",
                  index === activeIndex &&
                    "bg-[color-mix(in_srgb,var(--blue)_10%,transparent)]",
                )}
              >
                <Check
                  className={cn(
                    "mt-0.5 size-4 shrink-0",
                    option.label === value ? "opacity-100" : "opacity-0",
                  )}
                  aria-hidden
                />
                <span className="flex flex-col">
                  <span>{option.label}</span>
                  {option.detail ? (
                    <span className="text-xs opacity-70">{option.detail}</span>
                  ) : null}
                </span>
              </li>
            ))}
            {!loading && options.length === 0 ? (
              <li className="px-4 py-2 text-sm opacity-70">
                {loadFailed ? "Could not load options. Please try again." : emptyMessage}
              </li>
            ) : null}
          </ul>
        ) : null}
      </div>
      {open && tooShort && minQueryLength > 0 ? (
        <p className="text-sm opacity-70">Type at least {minQueryLength} letters to search.</p>
      ) : null}
    </div>
  );
}
