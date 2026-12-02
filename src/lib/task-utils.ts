export type TaskStatus = "To do" | "In progress" | "In review" | "Done";
export type TaskPriority = "Urgent" | "High" | "Medium" | "Low";
export type TaskRecord = { id: number; serverId?: string; projectId?: string; assigneeId?: string | null; dueDate?: string | null; title: string; project: string; status: TaskStatus; priority: TaskPriority; due: string; assignee: string; initials: string; color: string; tags: string[] };

export function filterTasks(tasks: TaskRecord[], project: string, query: string) {
  const normalizedQuery = query.trim().toLowerCase();
  return tasks.filter(task => (project === "All projects" || task.project === project) && `${task.title} ${task.project} ${task.assignee} ${task.tags.join(" ")}`.toLowerCase().includes(normalizedQuery));
}

export function moveTask(tasks: TaskRecord[], id: number, status: TaskStatus) {
  return tasks.map(task => task.id === id ? { ...task, status } : task);
}

export function completedPercentage(tasks: TaskRecord[]) {
  return tasks.length ? Math.round(tasks.filter(task => task.status === "Done").length / tasks.length * 100) : 0;
}

export function isDueThisWeek(task: TaskRecord, today = new Date()) {
  if (task.status === "Done") return false;
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  let due = task.dueDate ? new Date(`${task.dueDate.slice(0, 10)}T12:00:00`) : null;
  if (!due && task.due === "Today") due = new Date(start);
  if (!due && task.due === "Tomorrow") { due = new Date(start); due.setDate(due.getDate() + 1); }
  if (!due) {
    const match = task.due.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})$/);
    if (match) {
      const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(match[1]);
      due = new Date(today.getFullYear(), month, Number(match[2]), 12);
    }
  }
  return due !== null && due >= start && due <= end;
}
