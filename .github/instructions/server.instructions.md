---

description: "Use when writing server-side code in packages/server/api. Covers Express 5 routing, SQLite (node:sqlite) raw queries, Zod 4 validation, Better Auth (passkey) authentication, and neverthrow Result type error handling."
applyTo: "packages/server/api/src/**/*.ts"
---

# Server Development Guidelines

## Express 5 Routing

- Define routes in `src/routes/` — one file per resource (e.g., `finance.ts`, `portfolio.ts`)
- Register routers in `src/routes/index.ts`: `router.use('/finance', financeRoutes)` (mounted under `/api` in `src/app.ts`)
- Wrap handlers in `asyncHandler` from `src/utils/errors.ts` and return a `Result` / `ResultAsync`; its error is passed to the error middleware
- On success, send the resource itself with `res.json(...)` (no `{ data }` envelope). Errors are always `{ error: { message } }`, produced by `errorHandler`
- Document new or changed endpoints in [docs/api.yaml](../../docs/api.yaml) (OpenAPI 3.1)

## Database: SQLite via node:sqlite (raw)

- Access the singleton database instance via `getDatabase()` from `src/database/db-instance.ts` (shared with Better Auth)
- Use parameterized queries exclusively — never interpolate user input into SQL strings
- Wrap DB calls in repository functions in `src/repository/` — keep SQL out of route handlers
- Use the `runQuery` / `getOne` / `getMany` helpers from `src/database/connection.ts`
- Foreign keys are enforced, and double-quoted string literals are not allowed (use single quotes)

## Validation: Zod 4

- Define schemas in `src/schemas/index.ts` and reuse across routes and repositories
- Validate input with `parseSchema(schema, data)` from `src/utils/validation.ts`. It returns a `Result` whose error is a `ValidationError` (400)

## Error Handling: neverthrow

- Use `Result<T, E>` from `neverthrow` for functions that can fail (repository layer, business logic)
- Chain Results in route handlers (`andThen`, `map`, `asyncAndThen`) and return them; do not build error responses by hand
- Use the error classes in `src/utils/errors.ts` (`ValidationError` 400, `UnauthorizedError` 401, `NotFoundError` 404, `ConflictError` 409, `InternalServerError` 500)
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
  admin/       — Commands run on the server
  auth/        — Better Auth setup
  database/    — DB singleton and schema init
  middleware/  — Express middleware (auth, error handling, logging)
  repository/  — Data access functions returning Result<T, E>
  routes/      — Express routers
  schemas/     — Zod schemas
  test-utils/  — Test helpers (user creation, login)
  utils/       — Error classes, asyncHandler, parseSchema
```
