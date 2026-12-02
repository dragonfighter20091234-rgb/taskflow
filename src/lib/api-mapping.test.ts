import { describe, expect, it } from "vitest";
import { mapApiTask, taskToApiPriority, taskToApiStatus, type ApiTask } from "@/lib/api-mapping";

const sample: ApiTask = {
  id: "task-a",
  title: "Ship the board",
  status: "IN_REVIEW",
  priority: "URGENT",
  dueDate: null,
  project: { id: "project-a", name: "Launch", color: "violet" },
  assignee: { id: "user-a", name: "Maya Chen", email: "maya@example.test" },
};

describe("API task mapping", () => {
  it("maps database fields into the board model", () => {
    expect(mapApiTask(sample, 0)).toMatchObject({ serverId: "task-a", projectId: "project-a", status: "In review", priority: "Urgent", assignee: "Maya Chen", initials: "MC", due: "No due date" });
  });

  it("maps board statuses and priorities into API enums", () => {
    expect(taskToApiStatus("To do")).toBe("TODO");
    expect(taskToApiStatus("Done")).toBe("DONE");
    expect(taskToApiPriority("High")).toBe("HIGH");
  });
});
