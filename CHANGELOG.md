# CHANGELOG.md · Version history

Format: version, date, source archive or change set, then Added / Changed / Fixed / Verified.
Money and dates always refer to synthetic demo data unless a milestone states otherwise.

## v0.4.0 · 2026-12-26 · Public demo dashboard rebuild and progress register

Synthetic-only work on the published surface (`docs/`), the register tool, the regression suite and the documents. No milestone state changed here: M4 and M5 stayed PLANNED in this release because their acceptance criteria target the private ledger. Committed and published to the live site on 2026-12-26; the commit, the Pages build and the post-publish verification are recorded in `HANDOVER.md` §3.

Added:
- `tools/register.cjs` (+ `npm run register`) — reads the `ROADMAP.md` milestone table, the `TASKS.md` blocker table and the newest `CHANGELOG.md` heading, and writes one compact JSON object between `/* register:start */` and `/* register:end */` in `docs/assets/app.js`. `tests/test.cjs` re-reads the three documents and fails when the embedded copy disagrees, so the dashboard can never show a status the documents do not state.
- `docs/assets/app.js` — `PERIODS` (Week to date, Month to date, Rolling 30 days, Year to date, Lifetime) with `periodStart`, the daily `series` and `netOn`, `bucketize` (weekly buckets up to 31 days, monthly beyond), `line` and `bars` SVG builders, `renderOverview`, `renderAccounts` (`ACCOUNTS` registry of two synthetic feeds, three placeholders and the business placeholder), `budgetBars`, `renderBudget` with per-category limits and last-month comparison, `renderProgress` (`REGISTER` plus the `CAPABILITIES` map, printing the document text with markdown emphasis and backticks stripped), and the review counter, reconciliation panel and import history.
- `docs/index.html` — sticky section navigation, live-demo banner, `#version` badge, and the `#accounts`, `#charts` and `#progress` panels; the system map now names the blockers (B-04) and shows the private chain as in progress.
- `docs/assets/site.css` — navigation, banner, tiles, tables, status tags, bars and key/value rows (v0.4.0 sections).
- `tests/test.cjs` — period iteration (five options, each checked for its own start date, wealth polyline inside `0 0 640 110`, full horizontal coverage and a non-constant series), chart geometry inside the viewBox, account panel, uncategorised review resolved to zero, category limits with over/under states, budget-versus-actual chart, reconciliation panel, duplicate block counter, debt snapshot, backup round trip, the refusal of a backup carrying a tampered category limit (negative pennies, or a category outside the budget set) and, above all, `register()` equality with the embedded copy.
- `docs/assets/local.js` — `limits` in the snapshot (version 2, validated on restore), `debtAt()` carry-forward so a period starting before the first snapshot is never empty, and the net-worth panel moved under `#wealth`.

Changed:
- `docs/index.html` — the reporting-period select now offers five periods instead of three; the import, budget, progress and data panels were regrouped into one page with anchors.
- `tests/test.cjs` — `has()` now polls briefly, because the import checks render after the selected files are read.
- `package.json` — `register` script added; `start` and `test` unchanged.
- `.gitignore` — two `!` lines for `tools/` and `tools/register.cjs`; deny-by-default preserved.
- `ROADMAP.md`, `TASKS.md`, `ARCHITECTURE.md`, `README.md`, `HANDOVER.md` — v0.4.0 record, the two-repository split note (private stack now in `d:\Personal Finance Private`), the corrected public-surface evidence row and the new findings F-11 to F-16.

Verified:
- `npm test` → `PASS · project path, isolation, overview, periods, charts, accounts, imports, review, budget, debt, persistence, reset, backup restore, progress register`.
- The suite still asserts zero page errors and exactly four same-origin requests, and `tests/serve.cjs` still asserts the exact six `docs/` entries.
- Mobile 380 px and desktop 1280 px: no horizontal overflow.

Caveat recorded, not fixed: the M3 local stack described in v0.3.0 (`server/`, `db/`, `engine/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs`, `SUPABASE.md`) is no longer in this repository. It was moved into its own local repository, `d:\Personal Finance Private` (single commit `3ee637c`, clean tree, no remote), and the public `.gitignore` allowlists no private path; `AGENTS.md` §7 records the two-repository split. Consequences: this repository no longer carries the `private` or `test:m3` scripts, and the engine-parity assertions v0.3.0 added to `tests/test.cjs` went with the code. The v0.3.0 record stands as history; the M3 suites still pass where they now live (`npm run test:core` in the private repository), and M3 stays IN PROGRESS pending B-03. In that repository `npm test` currently fails at `tests/m4.test.cjs` because the M4, M5 and Postgres-adapter suites are named in its script and `README.md` but not yet written (finding F-15).

## v0.3.0 · 2026-12-26 · M3 local private stack (uncommitted)

Everything below is local and synthetic. Nothing is hosted, no provider account exists, no real financial data has been entered, and the work is uncommitted pending the owner's gate. Paths below (`engine/`, `db/`, `server/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs`, `SUPABASE.md`) now live in `d:\Personal Finance Private`; see the v0.4.0 caveat.

Added:
- `engine/` — shared deterministic ES modules: `money`, `dates`, `model`, `parse`, `stage`, `report`, `trend`, `digest`, `reconcile`, `demo`, `index`. Integer pennies only; no network, no dependency.
- `db/` — `open.mjs` (SQLite via `node:sqlite`, WAL, migration runner), `store.mjs` (owner-scoped reads and writes, transactional import), `auth.mjs` (allowlist, single-use hashed sign-in codes, sessions, CSRF tokens), `backup.mjs` (SHA-256 JSON backup, integrity-checked restore).
- `db/migrations/sqlite/0001_init.sql` — 14 domain tables, owner-scoped composite foreign keys, partial unique "one current" indexes, `STRICT` tables, integer pennies, `CHECK` constraints including the weekly-to-monthly budget conversion.
- `db/migrations/sqlite/0002_guards.sql` — 11 triggers (ledger may change `category` only; supersede-only columns; revisions and import log immutable), 2 integrity views, 8 indexes.
- `db/migrations/supabase/0001_init.sql`, `0002_rls.sql` — PostgreSQL 15+ mirror of the same schema with `deferrable initially deferred` supersede keys, `pf_append_only()` / `pf_immutable_except()` trigger functions, 11 triggers, 2 `security_invoker` views, RLS on all 14 tables, `owner_self` plus 11 owner policies, no policy on `session` / `login_code`, and privileges granted per column to match the triggers, with no DELETE grant.
- `server/app.mjs`, `server/start.mjs` — private origin: strict headers and exact CSP, `__Host-pf_session` gate (401 for `/api/*`, 302 → `/sign-in` for the page, 404 for unknown non-API paths), CSRF check before every write, redacted logging, loopback-only `PF_DEV_CODE=1`.
- `private/index.html`, `private/sign-in.html`, `private/assets/app.js`, `private/assets/site.css` — owner-only UI for sign-in, ledger, categorisation, budget, liabilities, review and backup.
- `tests/m3.test.cjs` — `PASS · engine parity, migrations, append-only guards, import planning, ownership isolation, budget, debt, snapshot, auth, backup restore`.
- `tests/private.test.cjs` — `PASS · private origin gate, strict headers, session cookie, CSRF, ownership, import, backup, logout, redacted logs`.
- `SUPABASE.md` — what exists locally, auth design, access control, local-to-hosted table mapping, the five B-03 owner decisions, steps once approved, non-goals.

Changed:
- `tests/test.cjs` — engine-parity assertions: the browser shell reproduces `engine/` figures (`£4,755.00` cash, WTD net `41500`, delta `7000`, driver `Dining 9200`), the same 8-point trend polyline, and byte-identical generated fixtures. No existing assertion weakened.
- `package.json` — scripts `private` (`node server/start.mjs`) and `test:m3` (`node tests/m3.test.cjs && node tests/private.test.cjs`); `start` and `test` unchanged.
- `.gitignore` — 36 explicit `!` lines added for `engine/`, `db/` and both migration trees, `server/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs` and `SUPABASE.md`. Deny-by-default preserved; `var/` deliberately stays ignored.
- `docs/index.html` — one status line: "Public code only · publishing pending" → "Public code only · live demo" (finding F-05). Copy only; no script, style or markup change. **Not yet published.**
- `ARCHITECTURE.md` — component table updated with the built private stack; §6 added describing the private origin, its guards and its trust boundary.
- `ROADMAP.md` — M3 status `PREPARED` → `IN PROGRESS`, with an acceptance-criteria evidence table and the remaining B-03 items.
- `TASKS.md` — M3 task rows M3-P2 to M3-P7 updated, M3-P8 added; blocker B-03 narrowed to hosting; §4.1 added with findings F-06 to F-10; F-05 marked resolved locally.
- `HANDOVER.md` — state, file set, evidence, notes, resume commands and next action for M3.

Verified:
- `npm test` → `PASS · project path, isolation, generated fixtures, imports, review, budget, debt, persistence, reset, backup restore`.
- `npm run test:m3` → both PASS lines above.
- Hosted-schema parity: `PRAGMA table_info` on the live SQLite database against `db/migrations/supabase/0001_init.sql` → 14 of 14 tables, 0 column mismatches; `$$` count even, parentheses balanced.
- Launcher smoke on a temporary database: sign-in 200, session 200 with `HttpOnly`/`Secure`/`SameSite=Strict`/`Path=/`, `/api/state` 200, logout 200, subsequent `/api/state` 401, log lines redacted.
- `git check-ignore` confirms `var/pf-private.db`, `.env` and `Finance-migration.md` are ignored.
- `docs/` still holds exactly the entries `tests/serve.cjs` expects (`.nojekyll`, `index.html`, `assets/` with `app.js`, `local.js` and `site.css`); no private file is reachable from the published surface.

## v0.2.0 · 2026-12-26 · M2 GitHub repository and Pages publication

Repository `https://github.com/kevincreedycars-debug/personal-finance-dashboard` (public, branch `main`, no licence), published at `https://kevincreedycars-debug.github.io/personal-finance-dashboard/`. No application code changed: `docs/` is published exactly as validated in v0.1.1.

Added:
- Local Git repository on `main`; initial commit `44d406b` with the 18 allowlisted files, reviewed file-by-file before the commit was created.
- `.vscode/settings.json` setting `window.activeBorder` `#B76E92` and `window.inactiveBorder` `#7A4A62` (workspace-scoped border, following the border convention of the other VS Code workspaces; theme and completion alerts untouched). Not allowlisted, so never committed or published.

Changed (documentation only):
- `README.md` — publication gate marked cleared, publication record added.
- `AGENTS.md` — published-surface line updated from "not yet published" to the live URL and repository (status line only; rules unchanged).
- `ARCHITECTURE.md` — Git repository and GitHub Pages marked BUILT; §5.1 added with the recommended private backend for M3.
- `ROADMAP.md`, `TASKS.md`, `HANDOVER.md` — M2 closed, M3 prepared, M2 rollback recorded.

Verified:
- Staged set was exactly the 18 allowlisted files; pattern scan found no email, token, key, credential or account number, and the only 8+ digit sequences are demo constants (`86400000`, validation bounds).
- Remote tree contains exactly those 18 blobs; `Finance-migration.md`, both archives, `node_modules/`, `.vscode/` and CSVs are absent.
- `npm test` on the committed tree: `PASS`.
- Pages: build `built`, `https_enforced: true`. Signed-out probes — `/` 200, `assets/app.js` 200, `assets/local.js` 200, `assets/site.css` 200, `.nojekyll` 200; `README.md`, `tests/test.cjs`, `tests/serve.cjs`, `package.json`, `package-lock.json`, `SETUP.md`, `AGENTS.md`, `.gitignore`, `docs/index.html` all 404.
- Live Playwright run at 380×850 on the published URL: HTTP 200, `£415.00` overview, no horizontal overflow, system map shows both chains, synthetic River + Hill week imported to `12 reconciled`, zero page errors, exactly four same-origin requests.

## v0.1.2 · 2026-12-26 · M1 development harness

Added — governance documentation, none of it published or served:
- `AGENTS.md` — permanent agent instructions, approval gates, conventions, definition of done.
- `ARCHITECTURE.md` — built components, deterministic engine contracts, trust boundaries, target architecture, open decisions.
- `ROADMAP.md` — milestones M1–M10 with dependencies and acceptance criteria.
- `TASKS.md` — blockers, M1 closures, findings, M2 preparation task list.
- `CHANGELOG.md`, `HANDOVER.md` — version history and current project state.

Changed:
- `.gitignore` — added explicit allowlist entries for the six governance documents (deny-by-default preserved). No other baseline file was modified.

Verified:
- All 12 files of the validated archive match the workspace byte-for-byte.
- `npm test` passes on the validated baseline, including the chart assertions added in v0.1.1.
- Allowlist proven in an isolated throwaway repository: 18 tracked files; `Finance-migration.md`, both baseline archives, `node_modules/`, CSV files and unlisted `docs/` files remain ignored.
- Desktop 1280×900 and mobile 380×850 verified: no horizontal overflow, no page errors, exactly four same-origin requests, system map shows built and planned chains.

## v0.1.1 · 2026-12-26 · validated baseline (`Personal-Finance-Pages-validated.zip`)

Archive SHA-256 `52EA30CAEB96E63917BC692181AC393FE4C7A8DD6C2B64D9700DBDDBEAA39001B`. Adopted as the development baseline for this repository; its own validation record is in `README.md`.

Fixed:
- `.gitignore` was missing `!/docs/assets/local.js`, which would have excluded a published asset from Git.
- Net wealth chart scaled y-values from raw pennies, placing every point outside the `0 0 640 110` viewBox so the trend line was invisible; now normalised by the value span. The peak label was also simplified.
- `tests/test.cjs` now asserts chart points stay inside the viewBox with full horizontal coverage and non-constant values, for all three reporting periods.

## v0.1.0 · 2026-12-26 · original Pages candidate (`Personal-Finance-Pages.zip`)

Archive SHA-256 `404D5A2FA7FDD7D4F5F13BC3B3AF922BA0C91E8AC926D3D2FFB47D0B4E9C12FC`. Superseded by v0.1.1; retained untouched in the workspace and ignored by Git.

Features: static single-page shell (`docs/index.html`, `assets/app.js`, `assets/local.js`, `assets/site.css`) with synthetic River (signed amounts) and Hill (debit/credit) statement layouts; deterministic all-or-nothing parse and stage validation with balance and transfer matching; browser ledger in `localStorage` with JSON backup and restore; deterministic categorisation plus review queue and learned exact-match rules; WTD, MTD and rolling 30-day reporting; monthly cap versus spending; net wealth trend with manual debt snapshots; Playwright regression suite and a static server that asserts the exact `docs/` file list.
