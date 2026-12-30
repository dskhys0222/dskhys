---

description: "Add a new React component to a client package (finance). Generates the component file with Panda CSS styling and a Vitest unit test."
argument-hint: "Component description (e.g., 'BudgetCard component in packages/client/finance showing amount and category')"
agent: "agent"
---

Add a new React component to the specified client package based on the description provided.

Generate all of the following:

1. **Component file** in `src/components/<ComponentName>/index.tsx` (or `src/features/<feature>/components/` if only one feature uses it):
    - TypeScript props interface
    - Panda CSS styling via `css()` from `styled-system/css`, in a separate `styles.ts`
    - React 19 functional component
2. **Vitest test file** in `test.tsx` next to the component:
    - Render test with Testing Library
    - At least one interaction or state test
    - Query by accessible role where possible

Follow conventions in [client.instructions.md](../instructions/client.instructions.md):

- Use `css()` from `styled-system/css` for all styling
- 4-space indent, single quotes (Biome enforced)
- If the component needs form input, integrate React Hook Form + Zod
- If the component needs shared state, connect to the appropriate Zustand store
