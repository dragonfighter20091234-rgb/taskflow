# Architecture

## Current structure

```text
src/app/                 App Router page, styles, and API handlers
src/app/api/auth/        Registration, login, logout, and session lookup
src/app/api/projects/    Membership-scoped project endpoints
src/app/api/tasks/       Membership-scoped task endpoints
src/lib/auth.ts          Scrypt password hashing and database sessions
src/lib/prisma.ts        Prisma client singleton
src/lib/task-utils.ts    Pure task filtering, moving, and summary helpers
prisma/schema.prisma     PostgreSQL data model
```

The signed-out demo workspace uses browser storage. After sign-in, the same board uses the authenticated API and PostgreSQL. An eight-second poll refreshes projects, members, and tasks across open clients; task changes also update the local board optimistically and persist through the API.

## Data model

- `User` stores a unique email and a salted scrypt password hash.
- `Session` stores only a SHA-256 digest of the random session token and its expiry.
- `ProjectMember` scopes access to projects and supports owner/member roles.
- `Task` belongs to a project and creator, with an optional project-member assignee.

## Security choices

- Password input is length-limited and hashed with Node.js scrypt; comparisons use `timingSafeEqual`.
- Session tokens are random, stored hashed, and sent only in HTTP-only cookies.
- The API validates request bodies with Zod and scopes project/task reads and writes to memberships.
- Task deletion is limited to its creator. There is no public signup rate limiting yet; add an edge or application-level rate limit before launch.

## Runtime and deployment

Next.js runs both the page and route handlers. Prisma connects to PostgreSQL using `DATABASE_URL`. Production deploys should apply the committed initial Prisma migration with `npm run db:deploy` and use HTTPS. Database integration tests still need to run against the target PostgreSQL version before release.
