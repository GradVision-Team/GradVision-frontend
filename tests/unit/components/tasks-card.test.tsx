import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TasksCard } from "@/components/dashboard/tasks-card";
import type { Task } from "@/lib/dashboard";

function task(id: number, title: string, changes: Partial<Task> = {}): Task {
  return { task_id: id, user_id: 1, application_id: null, title, due_date: null, completed: false, ...changes };
}

function reply(status: number, body?: unknown) {
  return new Response(body === undefined ? "" : JSON.stringify(body), { status });
}

describe("TasksCard", () => {
  it("shows example tasks when the user has none", () => {
    render(<TasksCard initialTasks={[]} isSample={false} />);

    expect(screen.getByText("Example tasks")).toBeInTheDocument();
    expect(screen.getByText("Draft statement of purpose")).toBeInTheDocument();
  });

  it("lists open tasks first, sorted by due date, and shows at most 5", () => {
    const tasks = [
      task(1, "Done task", { completed: true, due_date: "2026-12-01" }),
      task(2, "Later", { due_date: "2026-12-20" }),
      task(3, "Sooner", { due_date: "2026-12-05" }),
      task(4, "No date"),
      task(5, "Five", { due_date: "2026-12-25" }),
      task(6, "Six", { due_date: "2026-12-26" }),
    ];
    render(<TasksCard initialTasks={tasks} isSample={false} />);

    const titles = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(titles).toHaveLength(5);
    expect(titles[0]).toContain("Sooner");
    expect(titles[1]).toContain("Later");
    expect(titles[0]).toContain("Due Dec 05");
    expect(titles.join()).not.toContain("Done task");
  });

  it("checks off a task and saves it to the backend", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { success: true }));
    vi.stubGlobal("fetch", fetchMock);
    render(<TasksCard initialTasks={[task(9, "Email professor")]} isSample={false} />);

    const checkbox = screen.getByRole("checkbox", { name: /email professor/i });
    await userEvent.click(checkbox);

    expect(checkbox).toBeChecked();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tasks/9",
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ completed: true }) }),
    );
  });

  it("undoes the check and shows an error if saving fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(500)));
    render(<TasksCard initialTasks={[task(9, "Email professor")]} isSample={false} />);

    const checkbox = screen.getByRole("checkbox", { name: /email professor/i });
    await userEvent.click(checkbox);

    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't save that change");
  });

  it("does not call the backend in sample mode", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<TasksCard initialTasks={[task(1, "Sample task")]} isSample />);

    await userEvent.click(screen.getByRole("checkbox", { name: /sample task/i }));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("opens and closes the add task form", async () => {
    render(<TasksCard initialTasks={[]} isSample={false} />);

    await userEvent.click(screen.getByRole("button", { name: "+ Add task" }));
    expect(screen.getByLabelText("Task")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Task")).not.toBeInTheDocument();
  });

  it("adds a new task through the backend", async () => {
    const created = task(20, "Ask for recommendation", { due_date: "2026-12-10" });
    const fetchMock = vi.fn().mockResolvedValue(reply(201, { task: created }));
    vi.stubGlobal("fetch", fetchMock);
    render(<TasksCard initialTasks={[]} isSample={false} />);

    await userEvent.click(screen.getByRole("button", { name: "+ Add task" }));
    await userEvent.type(screen.getByLabelText("Task"), "  Ask for recommendation  ");
    await userEvent.type(screen.getByLabelText("Due date"), "2026-12-10");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    const list = await screen.findByRole("list");
    expect(within(list).getByText("Ask for recommendation")).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      title: "Ask for recommendation",
      due_date: "2026-12-10",
    });
    expect(screen.queryByLabelText("Task")).not.toBeInTheDocument();
  });

  it("shows the backend's error when adding fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(400, { error: "Title is too long." })));
    render(<TasksCard initialTasks={[]} isSample={false} />);

    await userEvent.click(screen.getByRole("button", { name: "+ Add task" }));
    await userEvent.type(screen.getByLabelText("Task"), "Something");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Title is too long.");
  });

  it("adds tasks locally in sample mode", async () => {
    render(<TasksCard initialTasks={[task(1, "Existing")]} isSample />);

    await userEvent.click(screen.getByRole("button", { name: "+ Add task" }));
    await userEvent.type(screen.getByLabelText("Task"), "New sample task");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("New sample task")).toBeInTheDocument();
  });

  it("ignores a blank title", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<TasksCard initialTasks={[]} isSample={false} />);

    await userEvent.click(screen.getByRole("button", { name: "+ Add task" }));
    await userEvent.type(screen.getByLabelText("Task"), "   ");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
