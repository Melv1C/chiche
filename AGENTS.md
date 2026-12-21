# Chiche: agent guide

A French PWA to keep resolutions with friends. Read the product decisions in `README.md` before you build a feature.

Stack: TanStack Start (React 19, Vite, Nitro), Drizzle on PostgreSQL, Better Auth, Tailwind 4 + shadcn, Zod 4. Toolchain: Vite+ (`vp`) plus knip. Self-hosted on Dokploy.

## Commands

| Command                 | Use                                                                      |
| ----------------------- | ------------------------------------------------------------------------ |
| `vp run worktree:setup` | Write `.env` if missing, start Postgres, create this worktree's database |
| `vp run dev`            | Dev server on `BASE_URL`                                                 |
| `vp run check`          | Format, lint, types, unit tests, knip and build                          |
| `vp run fix`            | Format and apply lint fixes                                              |
| `vp run test:e2e`       | Playwright tests on a throwaway database; needs Docker Postgres          |
| `vp run shots`          | Before/after images of the screens you list, on the same data            |
| `vp run db:generate`    | Create a migration after a change to `src/lib/db/*schema.ts`             |
| `vp run db:reset`       | Recreate this worktree's database                                        |

Use `vp` for everything, never `bun`, `npm` or `npx`. `vp exec <bin>` runs a dependency's binary and `vpx <file.ts>` a script.

For before/after images, write `e2e/<name>.shots.ts`, which git ignores: tests that call `shoot(page, '<row>')` from `e2e/shots-fixtures.ts`. `vp run shots` builds `main` and your branch, and saves `.shots/<row>-before.png` and `-after.png`.

Before a PR, run `vp run check` and `vp run test:e2e`. CI runs both, and fails on an uncommitted route tree or migration.

## Conventions

- User-facing text is French and says "tu". Code and commits are English. Commits follow Conventional Commits.
- `src/routes/` holds the pages, `src/features/<feature>/` each feature's `components/`, `actions/` and `lib/` (pure logic, unit-tested beside it), `src/schemas/` the Zod schemas, `src/lib/` the infrastructure.
- Server functions are public HTTP endpoints: check the session and validate the input in each one.
- Import `z` from `@/lib/zod`, which sets French messages. Read configuration from `@/lib/env/env`, never `process.env`.
- Validate a form with `useValidatedForm` and the schema its server function uses.
- Lint bans comments, except `// WARNING:` for a real footgun and JSDoc on exports. Style shadcn components through their variants, and use tokens from `src/styles.css`, never raw colours or arbitrary values.

## Branches

Branch from `main` and open a PR. `main` deploys to staging. Only the Release and Rollback workflows move `production`.
