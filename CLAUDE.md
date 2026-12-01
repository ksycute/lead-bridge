# Lead Bridge

Personal, single-user web app for recording the people I meet and getting AI help with them. Spec: `.scratch/people-memory/spec.md`.

@AGENTS.md

## Commands

- `npm run dev`: dev server, bound to 127.0.0.1 only (no login by design)
- `npm test`: Vitest unit tests (`src/**/*.test.ts`)
- `npm run lint` / `npx tsc --noEmit`
- `npm run db:generate`: create a Drizzle migration after editing `src/db/schema.ts`. Migrations in `drizzle/` run automatically when the DB opens.
- `npm run build && npm run e2e`: HTTP-level end-to-end suites in `e2e/*.e2e.mjs` (one per ticket). `e2e/run.mjs` starts `next start` on 127.0.0.1:3100 with the fake AI and a throwaway data dir, runs the suites, then stops it. `npm run e2e -- 07` runs matching suites only. Add a suite for every ticket and keep them all green; shared helpers live in `e2e/lib.mjs`. Never put test scripts only in a temp/scratch dir.

## Demo data

- `npm run demo:seed` (Bun) builds `demo-data/` (git-ignored) for the target user, the CEO of an IB news outlet: 100 fictional executives at real KOSPI-listed companies, conglomerates, securities firms, PE funds, law/accounting firms and regulators, with ~220 notes, follow-ups and prewritten AI results (note/profile summaries, 4 briefings, AI groups, one note pending review), written through the app's own lib functions with the AI swapped for fixed results. `npm run demo` runs the dev server on it; `-- --out dist/data` seeds next to the Windows exe. Content: `scripts/demo-data.ts`; walkthrough: `docs/demo.md`.
- Company names are real but every person, conversation and deal detail is made up: never add figures (prices, amounts) or real executives' names, keep `.example` emails and `010-0xxx` phones. The seeder sets the `demo` setting, which makes `DemoBanner` show "데모 데이터 — 사실이 아닙니다" on every screen; real databases never have it. The seeder only recreates folders carrying its `.lead-bridge-demo` marker.

## Windows single-file build

- `npm run build:win` (runs `bun scripts/build-windows.ts`; Bun is a devDependency) -> `dist/lead-bridge.exe` plus `README.txt` and `.env.local.example` for the user. Works from Windows or Linux/WSL (cross-compiled). `-- --target=linux` builds the same thing as a Linux executable for local testing; `-- --skip-next-build` reuses `.next/standalone`.
- How it works: `next build` with `LEAD_BRIDGE_STANDALONE=1` (standalone output) -> staged in `.build/app` (static files, `drizzle/` migrations, all of `drizzle-orm`, sharp + `@img/*` JS helpers + only the target's sharp binary; never `.env*`, `data`, `src`) -> `.build/app.tar.gz` embedded into `packaging/launcher.ts`. At runtime the launcher unpacks it once per build into `%LOCALAPPDATA%\LeadBridge\app\<build>` (Windows `tar.exe`), reads `.env.local` / `.env` next to the exe, keeps data in `data\` next to the exe (falls back to `%LOCALAPPDATA%\LeadBridge\data`), and re-runs itself as Bun (`BUN_BE_BUN=1`) on `server.js`, bound to 127.0.0.1, port 3000-3020, then opens the browser.
- Under Bun, `openDb` uses `bun:sqlite` + `drizzle-orm/bun-sqlite` (loaded via `createRequire` so the bundler never sees `bun:sqlite`); under Node it stays better-sqlite3. sharp is imported lazily so a broken native binary only affects card scanning.
- Verify a package with the E2E suites: start the executable with `LEAD_BRIDGE_FAKE_AI=1 LEAD_BRIDGE_NO_BROWSER=1 PORT=3100` in an empty folder, then `E2E_EXTERNAL_BASE=http://127.0.0.1:3100 npm run e2e` (suites assume an empty database). Icon/version metadata (`packaging/icon.ico`) only applies when building on Windows (Bun limitation).

## Conventions

- All app data (SQLite DB, `recordings/`) lives in `data/` (git-ignored); it may hold the user's real records, so never touch it. `LEAD_BRIDGE_DATA_DIR` overrides it; use a temp dir for manual/E2E testing so real data isn't touched.
- `cacheComponents` is on. better-sqlite3 is synchronous, so page reads go through `src/lib/queries.ts`, which calls `connection()` first; otherwise reads would be frozen at build time. Wrap data-reading components in `<Suspense>`.
- Domain logic lives in `src/lib/*` as plain functions that take a `Db`, so tests use `openDb(":memory:")`. Server actions in `src/app/actions.ts` stay thin.
- Mutations use plain `<form action={serverAction}>` (not onClick handlers), so they can be exercised over plain HTTP by copying the form's hidden `$ACTION_*` fields (`e2e/lib.mjs` does this). Because pages are partially prerendered, a POST that re-renders (e.g. validation errors) streams only action state, not form HTML: assert on the state payload, not on input attributes.
  - In streamed HTML, form order doesn't match the screen: pick a form by an input it contains, and send only the `$ACTION_REF_n` / `$ACTION_n:*` fields of the action you mean (a `formAction` button's fields sit inside the same form).
  - Visible text checks: React splits text with `<!-- -->` (allow whitespace), the sidebar's streamed people list lands outside `<aside>`, and the timeline and AI summary repeat memo text, so scope checks to the relevant section.
  - React's attribute order varies (`name` may come after `class`, `value` after `checked`): parse attributes, don't regex a fixed order.
  - An action with no bound arguments renders a single `$ACTION_ID_<id>` field instead of `$ACTION_REF_n` fields.
- Search (`src/lib/search.ts`): SQL `LIKE` with `%`/`_`/`\` escaped, then matches are re-checked in JS (so JSON syntax in `tags` never matches) and turned into highlighted snippets. Timeline notes have `id="note-<id>"` anchors that search results link to.
- Never set `encType` or `method` on a `<form>` whose `action` is a function (server action / `useActionState`): React sets them itself (multipart for files) and logs a console error in dev. Only plain URL forms (e.g. `action="/search" method="get"`) set them. E2E runs against a production build over HTTP, so dev-only React warnings like this aren't caught there; check the browser console in `npm run dev` after UI changes.
- Any client component reading the URL (`usePathname`, `useSearchParams`) must sit inside `<Suspense>`, or the build fails.
- UI text is Korean.

## AI

- Claude API key goes in `.env.local` as `ANTHROPIC_API_KEY` (git-ignored via `.env*`); restart the app after changing it. Without a key, analysis fails gracefully and the note is kept.
- `LEAD_BRIDGE_FAKE_AI=1` swaps in `src/lib/ai/fake-analyzer.ts` (deterministic, offline, reads markers like `회사: X`, `#태그`, `[투자자]`, `할 일: X`, `!실패`). Use it for E2E runs; never spend real API calls in tests.
- Analyzers implement `NoteAnalyzer` (`src/lib/ai/analyzer.ts`). The real one (`claude-analyzer.ts`) uses `claude-opus-5-5` with structured outputs (zod schema) and server-side refusal fallbacks (`fallbacks: "default"`). Model output is never trusted directly: `normalizeProposal` in `src/lib/review.ts` drops invalid, duplicate or no-op suggestions.
- Note review flow: save note -> `analyzeNote` (status `ready` or `failed`) -> review page `/people/[id]/notes/[noteId]/review` -> `applyReview` (only checked items) or `skipReview`. The note is always saved before analysis.
- Speech-to-text: `Transcriber` (`src/lib/ai/transcriber.ts`), picked per service by `getTranscriber(service)`: Returnzero `sommers` (`rtzr-transcriber.ts`, `RTZR_CLIENT_ID` / `RTZR_CLIENT_SECRET`) or OpenAI `gpt-transcribe` (`openai-transcriber.ts`, `OPENAI_API_KEY`; 25MB, no amr, sends `languages[]=ko` + `keywords[]`). The default service is a setting (`getSttService`, Returnzero until changed on `/settings`). `/settings/compare` runs a recording through both (`compareTranscribers`, stored in `stt_comparisons` with a verdict) without changing the note. Upload flow: create note -> save file to `data/recordings` -> `transcribeNote` -> `analyzeNote` -> review page. Never throws; a failed conversion keeps note and file, and typing the text by hand on the review page counts as the transcript. Keywords live in the `settings` table (`/settings`); Returnzero only gets all-Hangul ones. Deleting a note/person must also remove its recordings (`removeRecordings`). Fake transcribers return the uploaded file's text, prefixed `(가짜 변환)` (Returnzero) or `(가짜 OpenAI 변환)`; markers `!변환실패`, `!오픈AI실패`, `!키워드`.
- Business cards: `/people/new` scans a card photo (`scanCardAction`): `checkCardUpload` (JPG/PNG/WebP, no HEIC) -> `prepareCardImage` (sharp: EXIF rotate, ≤1568px JPEG) -> `CardReader` (Claude vision, structured output) -> `normalizeCard` + `findPossibleDuplicates` -> prefills `PersonForm`; nothing is saved until "추가". Photos live in `data/cards/` (`card-<16hex>.jpg`, served by `/api/cards/[file]`), are attached only if the file exists, and are removed with the person. Fake card reader reads the card from the upload's file name (`이름_회사_직함_전화_이메일_기타…`).
- AI groups: `rebuildAiGroups` (`src/lib/ai-groups.ts`, `Grouper`) replaces all `ai_groups` / `ai_group_members` (axes `industry`, `interest`) only when "다시 만들기" is pressed; `normalizeGroups` drops unknown ids, empty and duplicate groups. Never throws: on failure the old groups stay and the error is kept in the `ai_groups_meta` setting. Relationship-type groups need no AI (`src/lib/groups.ts`). Fake grouper: one group per company / tag, fails on tag `!그룹실패`.
- Pre-meeting briefing: `prepareBriefing` (`src/lib/briefing.ts`, `Briefer`) stores `people.briefing` with a hash of the records it was made from (profile fields, notes, open follow-ups); "미팅 준비" reuses it while the hash matches and remakes it otherwise, "다시 만들기" forces it. Never throws: on failure the old briefing stays with `briefingError`. The briefing page also lists open follow-ups live from the DB. Fake briefer fails on `!브리핑실패`.
- Profile summary: `refreshProfileSummary` (`src/lib/profile-summary.ts`, `ProfileSummarizer`) rewrites `people.summary` from all notes after a review is applied/skipped and after a note is edited or deleted. It never throws: on failure the old summary stays and `summaryError` is shown. Editing/deleting notes never changes profile values. Reviewed notes are edited at `/notes/[noteId]/edit`; unreviewed ones on the review page. Fake summarizer fails on `!요약실패`.

## Design (Notion-like)

- shadcn/ui (`base-nova` preset, Base UI primitives) + Tailwind v4. Theme tokens in `src/app/globals.css` use Notion's light palette (text `#37352f`, sidebar `#f7f7f5`, accent blue `#2383e2`) and the system font stack.
- Layout: left `Sidebar` (nav + people tree) and per-page `Topbar` (breadcrumb + actions) and `PageBody` (centered, max 900px). Pages start with a big icon and a 40px title.
- Select-style values are Notion color pills: `Pill`, `RelationshipBadges`, `TagList`; colors live in `src/lib/notion-colors.ts`. Tailwind only sees literal class strings, so add new color variants there as full strings, never build them by concatenation.
- Person properties render as `PropertyRow` (icon + label + value); edit forms use borderless inputs that show a background on hover/focus.

## Git

- When a ticket is finished (all acceptance criteria met, tests/lint/typecheck pass, ticket file set to `Status: done`), commit it without asking: one commit per ticket, message `<NN>: <ticket title>` plus a short body of what changed.
- Remote: `origin` (private GitHub repo). Push only when the user explicitly asks; never push automatically after a commit.
- Never commit `data/` or `.env*`.

## Agent skills

### Issue tracker

Issues are tracked as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
