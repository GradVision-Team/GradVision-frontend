"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type AuthFieldProps = {
  id: string;
  label: string;
} & Pick<
  InputHTMLAttributes<HTMLInputElement>,
  | "name"
  | "type"
  | "autoComplete"
  | "required"
  | "minLength"
  | "placeholder"
  | "value"
  | "defaultValue"
  | "onChange"
  | "min"
  | "max"
  | "inputMode"
  | "aria-describedby"
  | "aria-invalid"
>;

export const authInputClassName = cn(
  "h-12 w-full rounded-[12px] border border-[var(--blue)] bg-[var(--white)] px-4 text-base text-[var(--blue)]",
  "outline-none placeholder:text-[color-mix(in_srgb,var(--blue)_55%,transparent)]",
  "focus-visible:ring-2 focus-visible:ring-[var(--blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cream)]",
);

export function AuthField({
  id,
  label,
  type,
  required = true,
  ...inputProps
}: AuthFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  const inputType = isPassword
    ? showPassword
      ? "text"
      : "password"
    : type;

  const toggleLabel = `${
    showPassword ? "Hide" : "Show"
  } ${label.toLowerCase()}`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-base font-medium">
        {label}
      </label>

      <div className="relative">
        <input
          {...inputProps}
          id={id}
          type={inputType}
          required={required}
          className={cn(
            authInputClassName,
            isPassword && "pr-12",
          )}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={toggleLabel}
            aria-controls={id}
            title={toggleLabel}
            className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-[var(--blue)] hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
          >
            {showPassword ? (
              <EyeOff className="size-5" aria-hidden="true" />
            ) : (
              <Eye className="size-5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}