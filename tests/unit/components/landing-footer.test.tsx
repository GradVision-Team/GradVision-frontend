import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LandingFooter } from "@/components/landing/landing-footer";

describe("LandingFooter", () => {
  function footerLink(name: string) {
    const nav = screen.getByRole("navigation", { name: "Footer" });
    return within(nav).getByRole("link", { name });
  }

  it("links to sign up and login", () => {
    render(<LandingFooter />);
    expect(footerLink("Create an account")).toHaveAttribute("href", "/signup");
    expect(footerLink("Login")).toHaveAttribute("href", "/login");
  });

  it("links to the homepage sections and the app pages", () => {
    render(<LandingFooter />);
    expect(footerLink("Features")).toHaveAttribute("href", "#features");
    expect(footerLink("How it works")).toHaveAttribute("href", "#how-it-works");
    expect(footerLink("Dashboard")).toHaveAttribute("href", "/dashboard");
    expect(footerLink("Explore programs")).toHaveAttribute("href", "/explore");
    expect(footerLink("My Vision")).toHaveAttribute("href", "/my-vision");
  });

  it("has a back-to-top link and the current year", () => {
    render(<LandingFooter />);
    expect(screen.getByRole("link", { name: /Back to top/ })).toHaveAttribute("href", "#top");
    expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()} GradVision`))).toBeInTheDocument();
  });
});
