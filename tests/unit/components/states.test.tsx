import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EmptyState } from "@/components/states/empty-state";
import { ErrorState, FormError } from "@/components/states/error-state";
import { ListSkeleton, PageSkeleton, Spinner } from "@/components/states/loading-state";

describe("EmptyState", () => {
  it("shows the message", () => {
    render(<EmptyState text="No tasks yet." />);
    expect(screen.getByText("No tasks yet.")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows a link when one is given", () => {
    render(<EmptyState text="No saved programs." href="/explore" linkLabel="Explore programs" />);
    expect(screen.getByRole("link", { name: "Explore programs" })).toHaveAttribute("href", "/explore");
  });
});

describe("ErrorState", () => {
  it("shows a default title and the message", () => {
    render(<ErrorState message="Could not load your applications." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getByText("Could not load your applications.")).toBeInTheDocument();
  });

  it("has no Try again button when there is nothing to retry", () => {
    render(<ErrorState message="Error" />);
    expect(screen.queryByRole("button", { name: /try again/i })).not.toBeInTheDocument();
  });

  it("calls onRetry when Try again is clicked", async () => {
    const onRetry = vi.fn();
    render(<ErrorState title="Oops" message="Error" onRetry={onRetry} />);

    await userEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Oops")).toBeInTheDocument();
  });
});

describe("FormError", () => {
  it("shows nothing when there is no message", () => {
    const { container } = render(<FormError message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the message", () => {
    render(<FormError message="Email is required." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Email is required.");
  });
});

describe("loading states", () => {
  it("Spinner shows default and custom text", () => {
    const { rerender } = render(<Spinner />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");

    rerender(<Spinner label="Saving…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Saving…");
  });

  it("ListSkeleton shows the number of rows asked for", () => {
    render(<ListSkeleton rows={5} />);
    expect(screen.getByRole("status", { name: "Loading" }).children).toHaveLength(5);
  });

  it("PageSkeleton is labeled for screen readers", () => {
    render(<PageSkeleton />);
    expect(screen.getByRole("status", { name: "Loading page" })).toBeInTheDocument();
  });
});
