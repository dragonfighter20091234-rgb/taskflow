import type { TaskPriority, TaskRecord, TaskStatus } from "@/lib/task-utils";

export type ApiMember = { id: string; name: string; email: string; role: string };
export type ApiProject = { id: string; name: string; color: string; _count?: { tasks: number }; members: Array<{ role: string; user: Omit<ApiMember, "role"> }> };
export type ApiTask = {
  id: string;
  title: string;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate: string | null;
  project: { id: string; name: string; color: string };
  assignee: { id: string; name: string; email: string } | null;
};

const colors = ["coral", "blue", "amber", "violet"];
const statusFromApi: Record<ApiTask["status"], TaskStatus> = { TODO: "To do", IN_PROGRESS: "In progress", IN_REVIEW: "In review", DONE: "Done" };
const priorityFromApi: Record<ApiTask["priority"], TaskPriority> = { LOW: "Low", MEDIUM: "Medium", HIGH: "High", URGENT: "Urgent" };
const statusToApi: Record<TaskStatus, ApiTask["status"]> = { "To do": "TODO", "In progress": "IN_PROGRESS", "In review": "IN_REVIEW", Done: "DONE" };
const priorityToApi: Record<TaskPriority, ApiTask["priority"]> = { Low: "LOW", Medium: "MEDIUM", High: "HIGH", Urgent: "URGENT" };

export function taskToApiStatus(status: TaskStatus) { return statusToApi[status]; }
export function taskToApiPriority(priority: TaskPriority) { return priorityToApi[priority]; }

export function mapApiTask(task: ApiTask, index: number): TaskRecord {
  const dueDate = task.dueDate;
  let due = "No due date";
  if (dueDate) {
    const date = new Date(dueDate);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (date.toDateString() === today.toDateString()) due = "Today";
    else if (date.toDateString() === tomorrow.toDateString()) due = "Tomorrow";
    else due = new Intl.DateTimeFormat("en", { month: "short", day: "2-digit" }).format(date);
  }
  return {
    id: index + 1,
    serverId: task.id,
    projectId: task.project.id,
    assigneeId: task.assignee?.id ?? null,
    dueDate,
    title: task.title,
    project: task.project.name,
    status: statusFromApi[task.status],
    priority: priorityFromApi[task.priority],
    due,
    assignee: task.assignee?.name ?? "Unassigned",
    initials: task.assignee?.name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase() ?? "—",
    color: colors[index % colors.length],
    tags: [],
  };
}
