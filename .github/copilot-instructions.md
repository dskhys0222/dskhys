# Project Guidelines

This is a private TypeScript monorepo (pnpm workspaces) for personal financial management tools.

## Repository Structure

```
packages/
  server/api/       — Express 5 REST API (@dskhys/api)
  client/finance/   — Budget + stock portfolio PWA (@dskhys/finance)
  client/mf-scraper/— MoneyForward CLI scraper (@dskhys/mf-scraper)
```

## Tech Stack

### Common

- Language: TypeScript
- Linter/Formatter: Biome (4-space indent, single quotes)
- Package manager: pnpm 12

### Server (`packages/server/api`)

- Runtime: Node.js 26
- Framework: Express 5
- Database: SQLite via node:sqlite (raw, no ORM)
- Validation: Zod 4
- Auth: Better Auth (passkey only, session cookie; API key for mf-scraper)
- Error handling: neverthrow (Result type)
- Testing: Vitest + Supertest

### Client (`packages/client/*`)

- Framework: React 19 (with compiler)
- Build: Vite 8
- Styling: Panda CSS
- Routing: TanStack Router
- State: Zustand
- Forms: React Hook Form + Zod
- Testing: Vitest + Testing Library
- PWA: vite-plugin-pwa (offline support required)

### CLI (`packages/client/mf-scraper`)

- Automation: Playwright (drives the installed Google Chrome)
- Distribution: npm global install

## Build & Test Commands

```bash
pnpm lint           # Biome check (all packages)
pnpm format         # Biome check --write (all packages)
pnpm test           # Run all tests
pnpm build          # Build all packages
pnpm check          # format + test + build

pnpm api <cmd>      # Run command in @dskhys/api
pnpm finance <cmd>  # Run command in @dskhys/finance
pnpm mf-scraper <cmd>
```

## Conventions

- Documentation: Markdown (except API specs → OpenAPI YAML), in Japanese, under `docs/` (index in [README.md](../README.md)). When a change makes a document wrong, fix the document in the same PR
- Document current behavior only — do not add requirement drafts, plans or implementation logs
- Diagrams: Mermaid embedded in Markdown
- YAML file extension: must be `.yaml` (not `.yml`)
- Dev environment: the dev container, or Node.js 26 + pnpm (see [README.md](../README.md))

More specific rules are in [instructions/](instructions/).
