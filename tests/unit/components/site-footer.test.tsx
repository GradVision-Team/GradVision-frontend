import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SiteFooter } from "@/components/site-footer";

// next/font only works inside a Next.js build, so give the test a stand-in.
vi.mock("@/lib/fonts", () => ({
  inter: { variable: "font-inter" },
  lora: { variable: "font-lora" },
}));

describe("SiteFooter", () => {
  function footerLink(name: string) {
    const nav = screen.getByRole("navigation", { name: "Footer" });
    return within(nav).getByRole("link", { name });
  }

  it("links to sign up and login", () => {
    render(<SiteFooter />);
    expect(footerLink("Create an account")).toHaveAttribute("href", "/signup");
    expect(footerLink("Login")).toHaveAttribute("href", "/login");
  });

  it("links to the homepage sections and the app pages", () => {
    render(<SiteFooter />);
    expect(footerLink("Features")).toHaveAttribute("href", "/#features");
    expect(footerLink("How it works")).toHaveAttribute("href", "/#how-it-works");
    expect(footerLink("Dashboard")).toHaveAttribute("href", "/dashboard");
    expect(footerLink("Explore programs")).toHaveAttribute("href", "/explore");
    expect(footerLink("My Vision")).toHaveAttribute("href", "/my-vision");
  });

  it("has a back-to-top link and the current year", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: /Back to top/ })).toHaveAttribute("href", "#");
    expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()} GradVision`))).toBeInTheDocument();
  });

  it("links home from any page", () => {
    render(<SiteFooter />);
    expect(footerLink("Home")).toHaveAttribute("href", "/");
  });

  it("leaves out sign up and login for signed-in pages", () => {
    render(<SiteFooter variant="app" />);
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(within(nav).queryByRole("link", { name: "Create an account" })).toBeNull();
    expect(within(nav).queryByRole("link", { name: "Login" })).toBeNull();
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
  });
});
