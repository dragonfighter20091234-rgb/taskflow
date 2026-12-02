# TaskFlow

A calmer workspace for project work. TaskFlow combines a focused task board with lightweight project and progress views.

> **Project status:** portfolio MVP. The sample workspace runs without a database. Registering or signing in switches the UI to PostgreSQL-backed projects and tasks, with shared updates refreshed every eight seconds.

## Features

- Board and list views with project filtering and text search
- Create, inspect, complete, and drag tasks between workflow columns
- Set project, assignee, priority, and status for new tasks
- Summary cards calculate open work and completion from current tasks
- Light and dark themes; responsive desktop, tablet, and mobile layouts
- Local browser persistence for the included demo workspace
- Account registration and sign-in from the UI; authenticated workspaces use PostgreSQL
- Shared projects, task assignments, and membership for existing accounts
- Eight-second polling keeps open workspaces in sync across browsers
- Zod-validated API endpoints for registration, login, logout, projects, and task operations
- HTTP-only session cookies, scrypt password hashes, and project-membership checks in the API

## Screenshots

![TaskFlow workspace showing the sample task board and project summary.](docs/screenshots/taskflow-workspace.jpg)

Captured locally in the sample workspace. The tasks and summary values are illustrative and are not usage statistics.

## Technology

- Next.js 15 App Router, React, TypeScript
- Tailwind CSS 4 (CSS-first import) and Lucide icons
- PostgreSQL and Prisma 6
- Zod validation and Vitest

## Architecture

The Next.js App Router serves the interactive workspace and JSON API routes. Signed-out sample work stays in browser storage. Signed-in task and project changes use the authenticated API and PostgreSQL. `src/lib/task-utils.ts` contains pure task operations, `src/lib/api-mapping.ts` maps database rows to the board model, `src/lib/auth.ts` handles password and session primitives, and `src/lib/prisma.ts` provides a development-safe Prisma singleton. The relational model is in `prisma/schema.prisma`.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/FEATURES.md](docs/FEATURES.md) for details and known gaps.

## Requirements

- Node.js 20.9 or newer
- npm
- PostgreSQL 14 or newer for the API

## Installation

```bash
npm install
Copy-Item .env.example .env.local
```

Set `DATABASE_URL` in `.env.local`, then apply the database schema and generate Prisma Client:

```bash
npm run db:deploy
npm run db:generate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The sample workspace can be explored without signing in. Choose **Sign in** or **Create an account** to use PostgreSQL-backed projects and tasks.

## Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | For API routes | PostgreSQL connection string. Keep it out of source control. |

The session cookie is HTTP-only, `SameSite=Lax`, and marked `Secure` in production. Use HTTPS in production. Configure database backups and connection pooling with your chosen host.

## API

- `POST /api/auth/register` — create an account and first project; password must be at least 12 characters
- `POST /api/auth/login` — authenticate and issue a session cookie
- `POST /api/auth/logout` and `GET /api/auth/me`
- `GET, POST /api/projects` — list projects for the signed-in user or create a project
- `GET, POST /api/projects/:id/members` — list members or add an existing account (project owner only)
- `GET, POST /api/tasks` — list project tasks or create a task
- `PATCH, DELETE /api/tasks/:id` — update an accessible task or delete one you created

All protected routes return `401` without a valid session. Project and assignee access is checked server-side.

## Testing and quality checks

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

GitHub Actions runs these checks on pushes and pull requests. Tests cover task filtering, status changes, completion calculations, and API-to-board mapping. Add database-backed route tests before a production launch.

## Deployment

Deploy the Next.js app to Vercel or another Node-compatible host and provision PostgreSQL through Neon or Supabase. Set `DATABASE_URL` in the host's secret manager, run `npm run db:deploy` as a release step, and enable HTTPS. No external API credentials are required.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please include a focused description and test evidence with each change.

## Future improvements

- Send email invitations to people who do not yet have TaskFlow accounts
- Add role management and project ownership transfer
- Add database-backed activity, comments, and audit history
- Add database integration and browser accessibility tests
- Add a hosted deployment preview and release workflow

