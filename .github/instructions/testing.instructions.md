---

description: "Use when writing, reviewing, or improving tests. Covers Vitest unit/integration test patterns, Supertest API tests for Express routes, and Testing Library patterns for React components."
applyTo: "**/{test,*.test}.{ts,tsx}"
---

# Testing Guidelines

## Vitest Conventions

- Use `describe` / `it` / `expect` — prefer `it` over `test` for readability
- Name tests after the behavior, in Japanese or as `it('should <behavior> when <condition>')` — follow the surrounding file
- Group related tests with `describe('<unit name>')`
- Use `vi.fn()` for mocks, `vi.spyOn()` for spies, `vi.mock()` for module mocks
- Reset mocks between tests with `beforeEach(() => vi.clearAllMocks())`

## API Tests: Supertest

- Use `supertest(app)` — import the Express app without calling `.listen()`
- Test the full request/response cycle: status code, body shape, and headers
- The database is in-memory under Vitest. Clear tables and seed data in `beforeEach`
- Log in with `createTestUser` / `loginAs` from `src/test-utils/auth.ts` and send the returned value as the `Cookie` header
- Example:

    ```ts
    it('should return 201 when creating a valid item', async () => {
        await createTestUser('test@example.com');
        const cookie = await loginAs('test@example.com');
        const res = await request(app)
            .post('/api/item/create')
            .set('Cookie', cookie)
            .send({ data: 'test' });
        expect(res.status).toBe(201);
        expect(res.body.data).toBe('test');
    });
    ```

## React Component Tests: Testing Library

- Import from `@testing-library/react`: `render`, `screen`, `fireEvent`, `waitFor`
- Query by accessible role first: `screen.getByRole('button', { name: /submit/i })`
- Avoid querying by `data-testid` unless no accessible alternative exists
- Wrap async interactions in `waitFor` or use `findBy*` queries
- Example:

    ```ts
    it('should display error when form is submitted empty', async () => {
        render(<MyForm />);
        fireEvent.click(screen.getByRole('button', { name: /submit/i }));
        expect(await screen.findByText(/required/i)).toBeDefined();
    });
    ```

## Coverage

- Run `pnpm api test --coverage` for v8 coverage (`@dskhys/api` only; thresholds are in its `vitest.config.ts`)
- Focus coverage on business logic in `src/repository/`, `src/schemas/`, and `src/utils/`
