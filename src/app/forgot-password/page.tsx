import type { Metadata } from "next";

import { AuthPageShell } from "@/components/auth/auth-page-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a link to reset your GradVision password.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthPageShell tagline="Forgot your password? We'll help you get back in">
      <ForgotPasswordForm />
    </AuthPageShell>
  );
}
