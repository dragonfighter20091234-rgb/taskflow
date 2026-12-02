import { describe, expect, it } from "vitest";
import { completedPercentage, filterTasks, isDueThisWeek, moveTask, type TaskRecord } from "@/lib/task-utils";

const tasks: TaskRecord[] = [
  { id: 1, title: "Write onboarding", project: "Web", status: "In progress", priority: "High", due: "Today", assignee: "Maya Chen", initials: "MC", color: "coral", tags: ["Design"] },
  { id: 2, title: "Ship search", project: "Mobile", status: "Done", priority: "Medium", due: "Tomorrow", assignee: "Leo Park", initials: "LP", color: "blue", tags: ["Engineering"] },
];

describe("task helpers", () => {
  it("filters by project and case-insensitive task text", () => {
    expect(filterTasks(tasks, "Web", "MAYA").map(task => task.id)).toEqual([1]);
    expect(filterTasks(tasks, "All projects", "engineering").map(task => task.id)).toEqual([2]);
  });

  it("moves only the selected task and leaves the source list unchanged", () => {
    const moved = moveTask(tasks, 1, "In review");
    expect(moved[0].status).toBe("In review");
    expect(moved[1].status).toBe("Done");
    expect(tasks[0].status).toBe("In progress");
  });

  it("calculates completion with rounding and handles an empty workspace", () => {
    expect(completedPercentage(tasks)).toBe(50);
    expect(completedPercentage([tasks[0]])).toBe(0);
    expect(completedPercentage([])).toBe(0);
  });

  it("counts active tasks due within the next seven calendar days", () => {
    const today = new Date(2026, 11, 2, 10);
    expect(isDueThisWeek({ ...tasks[0], dueDate: "2026-12-08T00:00:00.000Z" }, today)).toBe(true);
    expect(isDueThisWeek({ ...tasks[0], dueDate: "2026-12-10T00:00:00.000Z" }, today)).toBe(false);
    expect(isDueThisWeek({ ...tasks[1], dueDate: "2026-12-04T00:00:00.000Z" }, today)).toBe(false);
  });
});
