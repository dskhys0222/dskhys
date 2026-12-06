---

description: "Use when writing server-side code in packages/server/api. Covers Express 5 routing, SQLite (node:sqlite) raw queries, Zod 4 validation, Better Auth (passkey) authentication, and neverthrow Result type error handling."
applyTo: "packages/server/api/src/**/*.ts"
---

# Server Development Guidelines

## Express 5 Routing

- Define routes in `src/routes/` — one file per resource (e.g., `auth.ts`, `budgets.ts`)
- Register routers in `src/index.ts` with a prefix: `app.use('/api/auth', authRouter)`
- Use `async`/`await` in route handlers — Express 5 catches async errors automatically
- Return consistent JSON response shapes: `{ data: ... }` for success, `{ error: string }` for errors

## Database: SQLite via node:sqlite (raw)

- Access the singleton database instance via `getDatabase()` from `src/database/db-instance.ts` (shared with Better Auth)
- Use parameterized queries exclusively — never interpolate user input into SQL strings
- Wrap DB calls in repository functions in `src/repository/` — keep SQL out of route handlers
- Use the `runQuery` / `getOne` / `getMany` helpers from `src/database/connection.ts`
- Foreign keys are enforced, and double-quoted string literals are not allowed (use single quotes)

## Validation: Zod 4

- Define schemas in `src/schemas/` and reuse across routes and repositories
- Validate request bodies with `schema.safeParse(req.body)` — use `safeParse`, not `parse`
- Return 400 with `error.flatten()` output on validation failure

## Error Handling: neverthrow

- Use `Result<T, E>` from `neverthrow` for functions that can fail (repository layer, business logic)
- Unwrap Results in route handlers: `if (result.isErr()) return res.status(500).json(...)`
- Avoid throwing errors in repository or service layers — return `err(...)` instead

## Authentication: Better Auth (passkey only)

- Authentication is delegated to Better Auth (`src/auth/auth.ts`). Do not implement password hashing, token signing or session handling yourself
- Sign-in is passkey only; there is no password auth or sign-up. Login links for first setup/recovery are issued only by `src/admin/issue-login-link.ts`
- Protect routes with the `authenticate` middleware (session cookie) from `src/middleware/authenticate.ts`
- Use `authenticateWithApiKey` only on routes that the mf-scraper CLI must call (currently `POST /api/portfolio/encrypted`)
- Access the authenticated user as `req.user.userId` (number; `users.id`)
- In tests, use `createTestUser` / `loginAs` from `src/test-utils/auth.ts` and send the returned value as the `Cookie` header

## Project Structure Conventions

```
src/
  database/    — DB singleton and schema init
  middleware/  — Express middleware (auth, error handling)
  repository/  — Data access functions returning Result<T, E>
  routes/      — Express routers
  schemas/     — Zod schemas
  utils/       — Pure utility functions
```
