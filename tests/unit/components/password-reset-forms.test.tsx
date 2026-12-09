import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  FORGOT_PASSWORD_CONFIRMATION,
  ForgotPasswordForm,
} from "@/components/auth/forgot-password-form";
import { LoginForm } from "@/components/auth/login-form";
import {
  INVALID_RESET_LINK,
  ResetPasswordForm,
} from "@/components/auth/reset-password-form";

// Fake router so we can check where the forms send the user.
const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function reply(status: number, body?: unknown) {
  return new Response(body === undefined ? "" : JSON.stringify(body), {
    status,
  });
}

beforeEach(() => {
  router.replace.mockClear();
});

describe("ForgotPasswordForm", () => {
  async function submit(email: string) {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Email"), email);
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
  }

  it("starts with an email field and no messages", () => {
    render(<ForgotPasswordForm />);

    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText(FORGOT_PASSWORD_CONFIRMATION)).not.toBeInTheDocument();
  });

  it("sends the email and shows the same confirmation", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { success: true }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ForgotPasswordForm />);

    await submit("  lika@sdsu.edu ");

    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/forgot-password");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      email: "lika@sdsu.edu",
    });
    expect(await screen.findByText(FORGOT_PASSWORD_CONFIRMATION)).toBeInTheDocument();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });

  it("disables the button while sending", async () => {
    let finish: (value: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn().mockReturnValue(new Promise<Response>((resolve) => (finish = resolve))),
    );
    render(<ForgotPasswordForm />);

    await submit("lika@sdsu.edu");

    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    finish(reply(200, { success: true }));
    expect(await screen.findByText(FORGOT_PASSWORD_CONFIRMATION)).toBeInTheDocument();
  });

  it("shows an error and keeps the form when the server fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(reply(503, { success: false, error: "Unable to reach the server." })),
    );
    render(<ForgotPasswordForm />);

    await submit("lika@sdsu.edu");

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to reach the server.");
    expect(screen.getByRole("button", { name: "Send reset link" })).toBeEnabled();
  });

  it("does not send anything if the email is empty", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ForgotPasswordForm />);

    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("ResetPasswordForm", () => {
  async function submit(password: string, confirmPassword = password) {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("New password"), password);
    await user.type(screen.getByLabelText("Confirm new password"), confirmPassword);
    await user.click(screen.getByRole("button", { name: "Update password" }));
  }

  it("updates the password and goes to login", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { success: true }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ResetPasswordForm token="abc123" />);

    await submit("Newpassword1!");

    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/reset-password");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      token: "abc123",
      new_password: "Newpassword1!",
    });
    expect(router.replace).toHaveBeenCalledWith("/login?reset=1");
  });

  it("stops when the passwords do not match", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ResetPasswordForm token="abc123" />);

    await submit("Newpassword1!", "Different1!");

    expect(await screen.findByRole("alert")).toHaveTextContent("Passwords do not match.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stops when the password is too weak", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ResetPasswordForm token="abc123" />);

    await submit("weakpass");

    expect(await screen.findByRole("alert")).toHaveTextContent("Password must contain");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the invalid link message when the token is rejected", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(reply(400, { success: false, error: INVALID_RESET_LINK })),
    );
    render(<ResetPasswordForm token="expired" />);

    await submit("Newpassword1!");

    expect(await screen.findByText(INVALID_RESET_LINK)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /request a new reset link/i })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("shows the invalid link message when there is no token", () => {
    render(<ResetPasswordForm token="" />);

    expect(screen.getByText(INVALID_RESET_LINK)).toBeInTheDocument();
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  });
});

describe("LoginForm password reset links", () => {
  it("links to the forgot password page", () => {
    render(<LoginForm />);

    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
  });

  it("shows a message after the password is updated", () => {
    render(<LoginForm showPasswordResetMessage />);

    expect(
      screen.getByText("Password updated. Please sign in with your new password."),
    ).toBeInTheDocument();
  });
});
