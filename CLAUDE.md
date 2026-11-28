# Lead Bridge

Personal, single-user web app for recording the people I meet and getting AI help with them. Spec: `.scratch/people-memory/spec.md`.

@AGENTS.md

## Commands

- `npm run dev`: dev server, bound to 127.0.0.1 only (no login by design)
- `npm test`: Vitest unit tests (`src/**/*.test.ts`)
- `npm run lint` / `npx tsc --noEmit`
- `npm run db:generate`: create a Drizzle migration after editing `src/db/schema.ts`. Migrations in `drizzle/` run automatically when the DB opens.

## Conventions

- All app data (SQLite DB, later recordings) lives in `data/` (git-ignored). `LEAD_BRIDGE_DATA_DIR` overrides it; use a temp dir for manual/E2E testing so real data isn't touched.
- `cacheComponents` is on. better-sqlite3 is synchronous, so page reads go through `src/lib/queries.ts`, which calls `connection()` first; otherwise reads would be frozen at build time. Wrap data-reading components in `<Suspense>`.
- Domain logic lives in `src/lib/*` as plain functions that take a `Db`, so tests use `openDb(":memory:")`. Server actions in `src/app/actions.ts` stay thin.
- Forms must work without client JS (progressive enhancement), which also lets them be tested over plain HTTP.
- UI text is Korean.

## Git

- When a ticket is finished (all acceptance criteria met, tests/lint/typecheck pass, ticket file set to `Status: done`), commit it without asking: one commit per ticket, message `<NN>: <ticket title>` plus a short body of what changed. Don't push (no remote).
- Never commit `data/` or `.env*`.

## Agent skills

### Issue tracker

Issues are tracked as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
