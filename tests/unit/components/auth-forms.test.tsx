import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/components/auth/login-form";
import { SignupForm } from "@/components/auth/signup-form";

// Fake router so we can check where the forms send the user.
const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function reply(status: number, body?: unknown) {
  return new Response(body === undefined ? "" : JSON.stringify(body), { status });
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  router.refresh.mockClear();
});

describe("LoginForm", () => {
  async function fillIn(email: string, password: string) {
    await userEvent.type(screen.getByLabelText("Email"), email);
    await userEvent.type(screen.getByLabelText("Password"), password);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  }

  it("logs in and goes to onboarding", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { success: true }));
    vi.stubGlobal("fetch", fetchMock);
    render(<LoginForm />);

    await fillIn("  lika@sdsu.edu ", "secret123");

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      email: "lika@sdsu.edu",
      password: "secret123",
    });
    expect(router.replace).toHaveBeenCalledWith("/onboarding");
    expect(router.refresh).toHaveBeenCalled();
  });

  it("shows the error when login fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(401, { success: false, error: "Invalid email or password." })));
    render(<LoginForm />);

    await fillIn("lika@sdsu.edu", "wrong");

    expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("does not send anything if the fields are empty", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<LoginForm />);

    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a success message after sign up", () => {
    render(<LoginForm showRegisteredMessage />);
    expect(screen.getByText("Account created. Please sign in.")).toBeInTheDocument();
  });
});

describe("SignupForm", () => {

  async function fillIn(
    first: string,
    last: string,
    password = "Longpassword1!",
    confirmPassword = password,
  ) {
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("First name"), first);
    await user.type(screen.getByLabelText("Last name"), last);
    await user.type(screen.getByLabelText("Email"), "lika@sdsu.edu");
    await user.type(screen.getByLabelText("Password"), password);
    await user.type(
      screen.getByLabelText("Confirm password"),
      confirmPassword,
    );
    await user.click(
      screen.getByRole("button", { name: "Create account" }),
    );

    return user;
  }

  it("creates the account and goes to the login page", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(201, { user_id: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<SignupForm />);

    await fillIn(" Lika ", "Surguladze");

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      first_name: "Lika",
      last_name: "Surguladze",
      email: "lika@sdsu.edu",
      password: "Longpassword1!",
    });
    expect(router.push).toHaveBeenCalledWith("/login?registered=1");
  });

  it("stops names that are only spaces", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<SignupForm />);

    await fillIn("   ", "Surguladze");

    expect(screen.getByText("First and last name cannot be empty.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the error when the email is already used", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(400, { success: false, error: "Email already registered." })));
    render(<SignupForm />);

    await fillIn("Lika", "Surguladze");

    expect(await screen.findByText("Email already registered.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("rejects mismatched passwords without sending a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<SignupForm />);

    // Both passwords satisfy the policy, isolating the mismatch check.
    await fillIn(
      "Lika",
      "Surguladze",
      "Longpassword1!",
      "DifferentPassword1!",
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Passwords do not match.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).toBeEnabled();
  });

  it.each([
    ["too short", "Ab1!xyz", "at least 8 characters"],
    ["no uppercase", "abcdef1!", "uppercase letter"],
    ["no number", "Abcdefg!", "number"],
    ["no special character", "Abcdefg1", "special character"],
  ])(
    "rejects a weak password: %s",
    async (_name, password, expectedMessage) => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      render(<SignupForm />);

      // Confirmation matches, isolating password-policy validation.
      await fillIn("Lika", "Surguladze", password, password);

      expect(screen.getByRole("alert")).toHaveTextContent(
        expectedMessage,
      );
      expect(fetchMock).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
      expect(
        screen.getByRole("button", { name: "Create account" }),
      ).toBeEnabled();
    },
  );

  it("allows submission after correcting a mismatch", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      reply(201, { success: true }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<SignupForm />);

    const user = await fillIn(
      "Lika",
      "Surguladze",
      "Longpassword1!",
      "DifferentPassword1!",
    );

    expect(fetchMock).not.toHaveBeenCalled();

    const confirmation = screen.getByLabelText("Confirm password");
    await user.clear(confirmation);
    await user.type(confirmation, "Longpassword1!");
    await user.click(
      screen.getByRole("button", { name: "Create account" }),
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith("/login?registered=1");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
