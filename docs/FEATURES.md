# Feature guide and current boundaries

| Area | Current behavior | Boundary |
| --- | --- | --- |
| Task board | Four workflow columns, HTML drag-and-drop, task details, completion toggle | Demo tasks are stored locally; signed-in work is stored in PostgreSQL |
| List view | Search and project filtering across title, project, assignee, and tags | Sorting control currently reports the intended sort; ordering UI is a follow-up |
| Task creation | New task modal with project, assignee, due date, priority, and status | Dates display in the viewer's local timezone |
| Summary cards | Open count, due-soon count, and completed percentage | Some labels in the initial sample card are illustrative |
| Accounts | Register, sign in, sign out, session lookup | No password reset, email verification, or rate limiting |
| Project API | Create/list projects and add existing accounts to projects | Email sending and role management are not implemented |
| Task API | Create, list, update, and creator-only delete for project tasks | No comments, activity feed, recurring tasks, or notifications |
| Theme | Light/dark selection saved in browser storage | Per-user theme sync is not implemented |
