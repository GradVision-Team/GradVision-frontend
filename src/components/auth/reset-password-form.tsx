"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AuthField } from "@/components/auth/auth-field";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthFormAlert } from "@/components/auth/auth-form-alert";
import { AuthSubmitButton } from "@/components/auth/auth-submit-button";
import { ApiRequestError, resetPassword } from "@/lib/api";
import { getPasswordErrors } from "@/lib/password-policy";

export const INVALID_RESET_LINK =
  "This reset link is invalid or has expired. Please request a new one.";

type ResetPasswordFormProps = {
  token?: string;
};

function RequestNewLink() {
  return (
    <p className="text-center text-sm sm:text-base">
      <Link
        href="/forgot-password"
        className="inline-flex items-center gap-1 font-medium hover:opacity-80"
      >
        Request a new reset link
        <ArrowRight className="size-4 shrink-0" aria-hidden />
      </Link>
    </p>
  );
}

export function ResetPasswordForm({ token = "" }: ResetPasswordFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLinkInvalid, setIsLinkInvalid] = useState(!token.trim());

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const form = event.currentTarget;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    const passwordErrors = getPasswordErrors(password);

    if (passwordErrors.length > 0) {
      setErrorMessage(passwordErrors.join(" "));
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await resetPassword({ token: token.trim(), new_password: password });
      router.replace("/login?reset=1");
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 400) {
        setIsLinkInvalid(true);
        return;
      }

      const message =
        error instanceof ApiRequestError
          ? error.message
          : "Something went wrong. Please try again.";
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLinkInvalid) {
    return (
      <div className="flex flex-col gap-6">
        <AuthFormAlert variant="error">{INVALID_RESET_LINK}</AuthFormAlert>
        <RequestNewLink />
      </div>
    );
  }

  return (
    <AuthForm onSubmit={handleSubmit}>
      {errorMessage ? (
        <AuthFormAlert variant="error">{errorMessage}</AuthFormAlert>
      ) : null}

      <AuthField
        id="reset-password"
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="Create a new password"
        aria-describedby="reset-password-help"
      />
      <p id="reset-password-help" className="-mt-4 text-sm">
        At least 8 characters, with an uppercase letter, a number and a special
        character.
      </p>

      <AuthField
        id="reset-confirm-password"
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder="Confirm your new password"
      />

      <AuthSubmitButton disabled={isSubmitting}>
        {isSubmitting ? "Updating…" : "Update password"}
      </AuthSubmitButton>
    </AuthForm>
  );
}
