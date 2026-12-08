import { AuthField, authInputClassName } from "@/components/auth/auth-field";
import { Combobox } from "@/components/combobox";
import { searchMajors } from "@/lib/majors";
import {
  getGraduationYearBounds,
  type OnboardingDraft,
} from "@/lib/onboarding";
import { searchUniversities } from "@/lib/universities";

type StepAboutYouProps = {
  draft: OnboardingDraft;
  errorId?: string;
  invalid?: boolean;
  onChange: (patch: Partial<OnboardingDraft>) => void;
};

export function StepAboutYou({
  draft,
  errorId,
  invalid,
  onChange,
}: StepAboutYouProps) {
  const { minYear, maxYear } = getGraduationYearBounds();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-serif text-2xl font-bold sm:text-3xl">About You</h2>
        <p className="mt-2 text-base sm:text-lg">
          Tell us about your current academic path.
        </p>
      </div>

      <Combobox
        id="onboarding-university"
        label="Current university"
        placeholder="Start typing, e.g. San Diego State"
        value={draft.universityName}
        onChange={(universityName) => onChange({ universityName })}
        loadOptions={searchUniversities}
        minQueryLength={2}
        emptyMessage="No universities found. Try the full name."
        inputClassName={authInputClassName}
        aria-describedby={errorId}
        aria-invalid={invalid}
      />

      <Combobox
        id="onboarding-major"
        label="Current major"
        placeholder="Start typing, e.g. Computer Engineering"
        value={draft.major}
        onChange={(major) => onChange({ major })}
        loadOptions={searchMajors}
        emptyMessage="No matching major. Try a broader name."
        inputClassName={authInputClassName}
        aria-describedby={errorId}
        aria-invalid={invalid}
      />

      <AuthField
        id="onboarding-graduation-year"
        label="Expected graduation year"
        name="expectedGraduationYear"
        type="number"
        inputMode="numeric"
        min={minYear}
        max={maxYear}
        placeholder={String(minYear + 1)}
        value={
          draft.expectedGraduationYear === null
            ? ""
            : String(draft.expectedGraduationYear)
        }
        onChange={(event) => {
          const raw = event.target.value.trim();
          if (!raw) {
            onChange({ expectedGraduationYear: null });
            return;
          }
          const year = Number.parseInt(raw, 10);
          onChange({
            expectedGraduationYear: Number.isNaN(year) ? null : year,
          });
        }}
        aria-describedby={errorId}
        aria-invalid={invalid}
      />
    </div>
  );
}
