import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AuthField } from "@/components/auth/auth-field";

describe("AuthField password visibility", () => {
  it("shows and hides the password without submitting or changing it", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <AuthField
          id="password"
          label="Password"
          name="password"
          type="password"
        />
      </form>,
    );

    const input = screen.getByLabelText("Password");
    await user.type(input, "Longpassword1!");

    expect(input).toHaveAttribute("type", "password");

    await user.click(
      screen.getByRole("button", { name: "Show password" }),
    );

    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("Longpassword1!");

    await user.click(
      screen.getByRole("button", { name: "Hide password" }),
    );

    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveValue("Longpassword1!");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("toggles each password field independently", async () => {
    const user = userEvent.setup();

    render(
      <>
        <AuthField
          id="password"
          label="Password"
          name="password"
          type="password"
        />
        <AuthField
          id="confirm-password"
          label="Confirm password"
          name="confirmPassword"
          type="password"
        />
      </>,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Show confirm password",
      }),
    );

    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "type",
      "text",
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("does not display a visibility toggle for other input types", () => {
    render(
      <AuthField
        id="email"
        label="Email"
        name="email"
        type="email"
      />,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "type",
      "email",
    );
  });
});