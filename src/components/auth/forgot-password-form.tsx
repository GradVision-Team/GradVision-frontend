"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthField } from "@/components/auth/auth-field";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthFormAlert } from "@/components/auth/auth-form-alert";
import { AuthSubmitButton } from "@/components/auth/auth-submit-button";
import { ApiRequestError, requestPasswordReset } from "@/lib/api";

export const FORGOT_PASSWORD_CONFIRMATION =
  "If an account exists for that email, we've sent a reset link. Check your inbox.";

export function ForgotPasswordForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

    const email = String(new FormData(form).get("email") ?? "").trim();

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await requestPasswordReset(email);
      setIsSent(true);
    } catch (error) {
      const message =
        error instanceof ApiRequestError
          ? error.message
          : "Something went wrong. Please try again.";
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const backToLogin = (
    <p className="text-center text-sm sm:text-base">
      <Link
        href="/login"
        className="inline-flex items-center gap-1 font-medium hover:opacity-80"
      >
        Back to login
        <ArrowRight className="size-4 shrink-0" aria-hidden />
      </Link>
    </p>
  );

  if (isSent) {
    return (
      <div className="flex flex-col gap-6">
        <AuthFormAlert variant="success">
          {FORGOT_PASSWORD_CONFIRMATION}
        </AuthFormAlert>
        {backToLogin}
      </div>
    );
  }

  return (
    <AuthForm onSubmit={handleSubmit}>
      <p className="text-sm sm:text-base">
        Enter the email you signed up with and we&apos;ll send you a link to
        reset your password.
      </p>

      {errorMessage ? (
        <AuthFormAlert variant="error">{errorMessage}</AuthFormAlert>
      ) : null}

      <AuthField
        id="forgot-email"
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
      />

      <AuthSubmitButton disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send reset link"}
      </AuthSubmitButton>

      {backToLogin}
    </AuthForm>
  );
}
