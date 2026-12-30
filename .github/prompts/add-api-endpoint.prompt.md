---

description: "Add a new REST API endpoint to packages/server/api. Generates the Express route handler, Zod schema, repository function, and Supertest tests."
argument-hint: "Endpoint description (e.g., 'POST /api/budgets - create a new budget entry')"
agent: "agent"
---

Add a new REST API endpoint to `packages/server/api` based on the description provided.

Generate all of the following files/additions:

1. **Zod schema** in `src/schemas/` — define the request body
2. **Repository function** in `src/repository/` — parameterized `node:sqlite` query via the `runQuery` / `getOne` / `getMany` helpers, returning a `ResultAsync`
3. **Express route handler** in `src/routes/` — wrap in `asyncHandler`, validate with `parseSchema`, call repository, send JSON
4. **Register the router** in `src/routes/index.ts` if it's a new router file
5. **Supertest test** — test happy path (201/200), validation failure (400), and auth failure (401) if applicable
6. **API document** — add the endpoint to `docs/api.yaml` (OpenAPI 3.1)

Follow conventions in [server.instructions.md](../instructions/server.instructions.md):

- Use parameterized SQL (never interpolate user input)
- Send the resource itself on success; errors are `{ error: { message } }` from the error middleware
- Return neverthrow Results from the repository layer and from route handlers
