# HANDOVER.md · Current project state

Last updated: 2026-12-26 · Milestone: **M2 DONE**, **M3 IN PROGRESS** — local private stack now lives in its own local repository, `d:\Personal Finance Private` (commit `3ee637c`); hosting blocked on B-03. Public demo rebuilt (v0.4.0) and uncommitted.

## 1. Where things are

- Workspace: `d:\Personal Finance Dashboard` (Windows, PowerShell, Node v22.19.0, git 2.53.0).
- Repository: branch `main`, remote `origin` = `https://github.com/kevincreedycars-debug/personal-finance-dashboard` (public, no licence, personal use). Last commit `b405cfe`; everything after it (v0.3.0 record and the v0.4.0 public demo rebuild) is **uncommitted in the working tree** and waits for the owner's commit gate.
- Public demo (v0.4.0, uncommitted): five reporting periods, chart strip, accounts panel, category limits and budget versus actual, review counter, reconciliation panel, progress tab and `tools/register.cjs` (`npm run register`). The live site still serves v0.1.1 until a reviewed commit is pushed.
- Live dashboard: `https://kevincreedycars-debug.github.io/personal-finance-dashboard/` — GitHub Pages from `main` + `/docs`, HTTPS enforced. Synthetic demo only: no authentication, unencrypted browser storage, never enter real data.
- Private repository: `d:\Personal Finance Private` — `engine/`, `db/`, `server/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs`, `SUPABASE.md`, `DEPLOY.md`, its own `package.json` and deny-by-default `.gitignore`. Own Git history, single commit `3ee637c` ("M3: private backend baseline"), clean tree, **no remote**. Nothing there is published or allowed into this repository. Suites: `npm run test:core` (m3 + private origin) passes; `npm test` fails at `tests/m4.test.cjs` because the M4, M5 and Postgres-adapter suites are named but not yet written (finding F-15).
- Private origin (local only, not hosted; runs from the private repository): `npm run private` → `server/start.mjs`, loopback `http://127.0.0.1:4174/` by default, session-gated, SQLite in `var/pf-private.db` (ignored by Git, never tracked). Environment: `PF_OWNER_EMAILS` (required allowlist), `PF_DEV_CODE=1` (prints the one-time code inline, loopback only), `PF_PRIVATE_HOST`, `PF_PRIVATE_PORT`, `PF_DB_FILE`. Real money data must never be entered until the owner approves hosting (B-03) and the storage is encrypted.
- Workspace colour: `.vscode/settings.json` sets `window.activeBorder` `#B76E92` and `window.inactiveBorder` `#7A4A62` for this folder only; other workspaces, global settings, the editor theme and the completion alerts are untouched. `.vscode/` is not allowlisted, so it is local-only and never published.
- Development baseline: `Personal-Finance-Pages-validated.zip`, SHA-256 `52EA30CAEB96E63917BC692181AC393FE4C7A8DD6C2B64D9700DBDDBEAA39001B`, extracted into the workspace; 4 of its 12 files are still byte-identical (`SETUP.md`, `package-lock.json`, `tests/serve.cjs`, `docs/.nojekyll`). Changed since extraction: `.gitignore` (allowlist: M1, then v0.4.0 `tools/`; the M3 private paths were removed again with the split), `README.md` (M2, M3, v0.4.0), `package.json` (`register` script, v0.4.0), `tests/test.cjs` (five periods, charts, accounts, limits, register equality), `docs/index.html`, `docs/assets/app.js`, `docs/assets/local.js` and `docs/assets/site.css` (the v0.4.0 public demo rebuild; `docs/index.html` also carries the F-05 copy fix). `AGENTS.md` is itself modified in the working copy (owner edit, uncommitted) for the two-repository split: it now calls the archive the frozen v0.1.1 shell and adds §7 for `d:\Personal Finance Private`, but it still lists neither `tools/register.cjs` nor `npm run register`, and its §4 points at this file for the exact suite line — an owner-approved edit worth requesting.
- Superseded artefact: `Personal-Finance-Pages.zip` (v0.1.0), left untouched and ignored by Git. Safe to delete if the owner has no further use for it.
- Private worksheet: `Finance-migration.md` — never committed, never copied into `docs/`.
- `node_modules/` holds Playwright 1.56.1 only; Chromium 141 is installed in the user profile cache.
- Verification scratch scripts live in `%TEMP%` (`pf_m1_shots.cjs`, `pf_m1_spark.cjs`, `pf_m2_serve_check.cjs`, `pf_gitcheck/`) — deliberately outside the repository.

## 2. Tracked file set (18 committed, 1 new and uncommitted)

Baseline (12): `.gitignore`, `README.md`, `SETUP.md`, `package.json`, `package-lock.json`, `tests/serve.cjs`, `tests/test.cjs`, `docs/index.html`, `docs/.nojekyll`, `docs/assets/app.js`, `docs/assets/local.js`, `docs/assets/site.css`.

Governance (6, added in M1): `AGENTS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `HANDOVER.md`.

M3 stack (28 files, listed in `CHANGELOG.md` v0.3.0, **not in this repository** — moved to `d:\Personal Finance Private`, its own Git repository at commit `3ee637c`): `SUPABASE.md`; `engine/` (`dates`, `demo`, `digest`, `index`, `model`, `money`, `parse`, `reconcile`, `report`, `stage`, `trend`); `db/` (`open.mjs`, `store.mjs`, `auth.mjs`, `backup.mjs`, `migrations/sqlite/0001_init.sql`, `0002_guards.sql`, `migrations/supabase/0001_init.sql`, `0002_rls.sql`); `server/app.mjs`, `server/start.mjs`; `private/index.html`, `private/sign-in.html`, `private/assets/app.js`, `private/assets/site.css`; `tests/m3.test.cjs`, `tests/private.test.cjs` (29 files there in total, `DEPLOY.md` and the private `package.json`, `.gitignore`, `README.md` included). The public `.gitignore` allowlists none of them; `AGENTS.md` §7 states the split.

v0.4.0 addition (1, allowlisted, **not committed** — owner gate): `tools/register.cjs`. It is the only new tracked file in the working copy, and `.gitignore` names it explicitly (`!/tools/` plus `!/tools/register.cjs`); `git status --short -uall` lists exactly `?? tools/register.cjs`.

Ignored by design: `Finance-migration.md`, both baseline archives, `node_modules/`, `.vscode/`, `var/` (the private database directory), any CSV or backup, and any file added to `docs/` without an allowlist line. `docs/` still holds exactly the entries `tests/serve.cjs` expects (`.nojekyll`, `index.html`, `assets/` with `app.js`, `local.js` and `site.css`); the server fails otherwise.

## 3. Validation evidence (M1, M2, M3 and v0.4.0)

The M3 rows below record the run reported in `CHANGELOG.md` v0.3.0, made in this folder before the private stack moved to `d:\Personal Finance Private`. They can only be re-run there: `npm run test:core` (m3 + private origin) passes on 2026-12-26, `npm test` fails at the missing `tests/m4.test.cjs` (F-15). The v0.4.0 rows were run in this repository on 2026-12-26 and are green; the M1 and M2 rows stand as recorded.

| Check | Command | Result |
| --- | --- | --- |
| Node version | `node --version` | v22.19.0 |
| Dependency install | `npm ci` | 2 packages, 0 vulnerabilities |
| Browser install | `npx playwright install chromium` | Chromium 141.0.7390.37 (build 1194) + headless shell |
| Regression suite | `npm test` | `PASS · project path, isolation, generated fixtures, imports, review, budget, debt, persistence, reset, backup restore` |
| Local preview | `npm start` → `http://127.0.0.1:4173/personal-finance/` | HTTP 200; four same-origin requests only; zero page errors |
| Desktop layout | 1280×900 screenshot | No horizontal overflow (content 160 px narrower than viewport); all cards, chart and ledger render |
| Mobile layout | 380×850 screenshot | No horizontal overflow (`scrollWidth == innerWidth`); single-column cards, controls usable |
| System map | expanded, both widths | Built chain (static shell → mock CSVs → checks 02–03 → local ledger → wealth) and planned chain (blocked formats → adapters → sign-in → private ledger → private dashboard → disconnected EA) present |
| Baseline fidelity | SHA-256 comparison of all 12 validated files | All identical at M1; after the v0.4.0 rebuild 4 of 12 are still identical (`SETUP.md`, `package-lock.json`, `tests/serve.cjs`, `docs/.nojekyll`) and 8 changed by design — see the v0.4.0 row below |
| Chart fix | polyline points inspected | y-values 10–100 inside the `0 0 640 110` viewBox; trend line visible |
| Ignore rules | throwaway repo in `%TEMP%` | 18 tracked files; private and sensitive patterns ignored |
| M2 · repository | `git init -b main`, `git add -A`, `git diff --cached --name-only` | Exactly 18 files staged, all on the allowlist; `.vscode/`, archives, worksheet and `node_modules/` absent |
| M2 · content review | pattern scan of every tracked file | No email, token, key, credential or account number; the only 8+ digit sequences are demo constants (`86400000`, validation bounds) |
| M2 · commit | `git commit` | `44d406b` — 18 files, 851 insertions |
| M2 · remote | `gh repo create --public --source . --push`; remote tree API | Public repository, `main`, licence none; remote holds exactly the same 18 blobs |
| M2 · Pages | `gh api -X POST .../pages` with `main` + `/docs` | Build `built`, `https_enforced: true` — `https://kevincreedycars-debug.github.io/personal-finance-dashboard/` |
| M2 · signed-out probes | `curl` on the deployed URL | `/`, `assets/app.js`, `assets/local.js`, `assets/site.css`, `.nojekyll` → 200; `README.md`, `tests/test.cjs`, `tests/serve.cjs`, `package.json`, `package-lock.json`, `SETUP.md`, `AGENTS.md`, `.gitignore`, `docs/index.html` → 404 |
| M2 · live browser run | Playwright at 380×850 against the published URL | HTTP 200, `£415.00`, no horizontal overflow, map shows both chains, synthetic week → `12 reconciled`, zero page errors, exactly four same-origin requests |
| M2 · regression | `npm test` on the committed tree | `PASS · project path, isolation, generated fixtures, imports, review, budget, debt, persistence, reset, backup restore` |
| M3 · engine parity | `node tests/m3.test.cjs` (private repository) | `engine/` reproduces the browser shell's figures — cash `475500`, WTD net `41500`, owed `46000` — which the public `npm test` still checks in the browser (`£4,755.00`, `£415.00`, `£460.00`); the same-process parity assertions added in v0.3.0 were dropped with the split (F-16) |
| M3 · schema | `node tests/m3.test.cjs` | 15 tables (14 domain + `schema_migration`), 11 triggers, 2 views, 8 indexes; a second `openLocal()` applies no migration twice; both integrity views empty |
| M3 · database guards | `node tests/m3.test.cjs` | Ledger edits abort unless they touch `category` only; deletes, statement rewrites, budget rewrites, revision and log rewrites all abort |
| M3 · ownership | `node tests/m3.test.cjs` | Second owner sees zero rows, cannot read or mutate a foreign key, and its backup contains only its own data |
| M3 · backup | `node tests/m3.test.cjs` | Backup → fresh database restore reproduces row counts and the same cash/net figures; a tampered payload is refused |
| M3 · private origin | `node tests/private.test.cjs` | Anonymous `/` → 302 `/sign-in`, `/api/state` and `/api/backup` → 401, `/server/app.mjs` and `/db/store.mjs` → 404, exact CSP string |
| M3 · auth | `node tests/private.test.cjs` | Non-allowlisted email refused; wrong code refused; `__Host-pf_session` with `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`; logout → immediate 401 |
| M3 · CSRF and import | `node tests/private.test.cjs` | Missing or wrong `x-pf-csrf` → 403 before any write; paired-week import → 12 statements, snapshot `2026-07-05`, duplicate upload → 400; recategorise persists |
| M3 · logs | `node tests/private.test.cjs` | Log lines carry method, path, status only; no code, token, amount, description or email |
| M3 · both suites | `npm run test:core` (private repository; ran as `npm run test:m3` before the split) | `PASS · engine parity, migrations, append-only guards, import planning, ownership isolation, budget, debt, snapshot, auth, backup restore` and `PASS · private origin gate, strict headers, session cookie, CSRF, ownership, import, backup, logout, redacted logs` |
| M3 · hosted schema review | SQLite `PRAGMA table_info` compared with `db/migrations/supabase/0001_init.sql` | 14 of 14 tables present, 0 column mismatches; `0002_rls.sql` has 11 triggers, 2 `security_invoker` views, RLS on all 14 tables, no DELETE grant |
| M3 · launcher smoke | `server/start.mjs` on port 4188 with a temp database | Sign-in 200, session 200 with all four cookie flags, `/api/state` 200, logout 200, next `/api/state` 401; log lines redacted |
| v0.4.0 · register | `npm run register` | `register updated · 10 milestones, 6 blockers`; the marker block in `docs/assets/app.js` reads `{"version":"0.4.0","validated":"2026-12-26",…}` with `M1 DONE, M2 DONE, M3 IN PROGRESS, M4–M10 PLANNED` |
| v0.4.0 · suite | `npm test` | `PASS · project path, isolation, overview, periods, charts, accounts, imports, review, budget, debt, persistence, reset, backup restore, progress register` |
| v0.4.0 · register equality | inside `npm test` | The suite re-reads `ROADMAP.md`, `TASKS.md` and `CHANGELOG.md`, recomputes the register and fails with `register is stale: run npm run register` when it differs — confirmed by editing `TASKS.md` §1 B-03 after a register run |
| v0.4.0 · progress tab | inside `npm test` | `#version` equals the register version (`0.4.0`); the first `#progress` table has one row per milestone (10); `M10` and `Owner decisions outstanding` are visible; every blocker still `OPEN` (B-03 to B-06) is listed |
| v0.4.0 · periods | `npm test` | Five options in order (`Week to date`, `Month to date`, `Rolling 30 days`, `Year to date`, `Lifetime`); each shows its own start date (`2026-06-22`, `2026-06-01`, `2026-05-30`, `2026-01-01`, `2026-05-25`) and net figure, and its net-worth polyline runs from x=0 to x=640 entirely inside the viewBox with more than one distinct value |
| v0.4.0 · charts | `npm test` at 380×850 | At least three SVGs in `#charts`, each with `viewBox="0 0 640 110"`; every polyline point and every rect corner (`x + w`, `y + h`) stays inside it; the panels `Savings accumulation`, `Income versus expenditure`, `Debt reduction`, `Spending by category`, `Budget versus actual` and `Net worth over time` are present |
| v0.4.0 · accounts and review | `npm test` | Accounts panel lists `River · Daily` and `Hill · Saver`, the placeholders `Credit card`, `Loan` and `Business current` marked `— not connected`, and `Business cash` kept apart; resolving the last uncategorised row shows `Category review · 0` |
| v0.4.0 · category limits | `npm test` | `#lim0` typed `50` + Enter → `OVER £278.00` and `Groceries · over` in the budget-versus-actual chart; `#lim1` `200` → `LEFT £76.00`; limits survive reload, backup, reset and restore (`#lim0` = `50` after restore) |
| v0.4.0 · tampered limits | `npm test` | A backup whose `limits` hold `{"Groceries":-5}` or a category outside the budget set is refused (`Invalid backup. No changes.`) and the ledger and limits are left untouched |
| v0.4.0 · reconciliation | `npm test` | Reconciliation panel shows the statement count, reconciled-through date and `Duplicates blocked this session 2`; net worth `£750.00` after the debt snapshot |
| v0.4.0 · network and errors | inside `npm test` | Exactly four same-origin requests (`/`, `assets/app.js`, `assets/local.js`, `assets/site.css`); `errors` array empty |
| v0.4.0 · layout | `npm test` at 380×850 and 1280×900 | No horizontal overflow at either width, including the expanded system map |
| v0.4.0 · baseline delta | SHA-256 per file, archive vs workspace | `package-lock.json`, `SETUP.md`, `tests/serve.cjs`, `docs/.nojekyll` unchanged; `docs/index.html`, `docs/assets/app.js`, `docs/assets/local.js`, `docs/assets/site.css`, `tests/test.cjs`, `package.json`, `README.md`, `.gitignore` changed |

No application code was changed in M1 or M2. M3 is the first change to the code: `engine/` extracted and shared, `docs/index.html` changed by one status line, `tests/test.cjs` extended with engine-parity assertions, `package.json` given `private` and `test:m3` scripts (both scripts, and the code they run, moved to the private repository in v0.4.0, where `test:m3` is now `test:core`). The private stack never touches `docs/`, so the published site stays synthetic-only.

v0.4.0 is the first rebuild of the public demo shell since the validated archive: `docs/index.html`, `docs/assets/app.js` and `docs/assets/site.css` were rewritten, `docs/assets/local.js` gained `limits` (snapshot version 2, validated on restore) and `debtAt()` carry-forward, `tools/register.cjs` was added, and `tests/test.cjs` was extended for periods, charts, accounts, limits, reconciliation and register equality. It touches nothing private and adds no dependency; the phase-1 API of every previously validated control is unchanged, so the M1/M2 checks above keep their meaning.

Reliability note: the first-run private screen is empty (`rows 0, statements 0, cash £3,400.00`) because the launcher creates an empty owner database; only the tests seed the demo week. Nothing is wrong when the dashboard opens empty.

## 4. Known issues and notes

- Two repositories, one project: this folder is the public repository; `d:\Personal Finance Private` holds `engine/`, `db/`, `server/`, `private/`, the private suites, `SUPABASE.md` and `DEPLOY.md` in its own Git history (commit `3ee637c`, no remote). Never copy private code, data or configuration into this repository, and never push the private repository to the public remote. `AGENTS.md` §7 is the authority.
- The public `npm test` no longer contains the engine-parity assertions added in v0.3.0 (they lived in this repository before the split). The golden figures are still pinned on both sides: the browser suite asserts `£4,755.00` cash, `£415.00` WTD net and `£460.00` debt; the private `m3` suite asserts `475500`, `41500` and `owed_pennies 46000`.
- Private repository: `npm run test:core` passes; `npm test` fails with `Cannot find module … tests\m4.test.cjs`. Its `package.json`, `.gitignore` and `README.md` name `tests/m4.test.cjs`, `tests/m5.test.cjs`, `tests/pg.test.cjs` and `db/pg.mjs`, none of which exist yet — M4 and M5 are PLANNED, so those files are the next private work, not a regression (finding F-15).
- The two baseline defects found during inspection (missing `local.js` allowlist entry, invisible wealth chart) were already fixed by the validated archive and are reverified; see `TASKS.md` findings F-01–F-04.
- `npm run register` must be run after editing `ROADMAP.md` (milestone table), `TASKS.md` §1 (blocker table) or the newest `CHANGELOG.md` heading. `npm test` fails with `docs/assets/app.js register is stale: run npm run register` otherwise — that is the guard working, not a defect.
- Playwright's `fill()` dispatches `input` only, never `change`: the category-limit inputs (`#lim0`, `#lim1`) commit on `change`, so tests press Enter after filling (finding F-13).
- Local Node is v22.19.0; the validated archive's record cites v22.24.0. Both are Node 22 and behaviour matched.
- `tests/serve.cjs` fails the suite if `docs/` contains any file outside the six known entries — never add files there casually.
- The demo remains a synthetic-only prototype: no authentication, unencrypted browser storage, aggregate debt only, no partial weeks and no real statement formats.
- Every push to `main` that touches `docs/` republishes the public site within a minute or two; review before pushing.
- Finding F-05 is resolved locally (`docs/index.html` now reads "Public code only · live demo") but **not yet published**: `docs/` only republishes when the change is committed and pushed, which needs the owner's gate.
- In the private repository, `var/` is deliberately not allowlisted in `.gitignore`: the private database, its WAL files and anything dropped there stay local. `git check-ignore -v var/pf-private.db` confirms it.
- The private origin needs `PF_OWNER_EMAILS`; the launcher refuses to start without it. `PF_DEV_CODE=1` is rejected on a non-loopback host.
- `node:sqlite` prints an `ExperimentalWarning` on stderr; suppress with `$env:NODE_OPTIONS='--no-warnings'` in PowerShell.
- Rollback steps for the deployment are in `TASKS.md` §3.1.

## 5. How to resume

```powershell
cd 'd:\Personal Finance Dashboard'   # public repository: synthetic demo + governance
node --version      # expect v22.x
git status -sb      # 14 modified files + untracked tools/register.cjs, nothing committed yet
npm run register    # after any edit to ROADMAP.md, TASKS.md §1 or the CHANGELOG heading
npm test            # PASS - project path, isolation, overview, periods, charts, accounts,
                    #   imports, review, budget, debt, persistence, reset, backup restore,
                    #   progress register
npm start           # http://127.0.0.1:4173/personal-finance/
gh auth status      # expect kevincreedycars-debug active
```

```powershell
cd 'd:\Personal Finance Private'     # private repository: engine, database, auth, private origin
git status -sb      # clean, one commit 3ee637c, no remote
npm run test:core   # m3 + private origin, both PASS
$env:PF_OWNER_EMAILS='owner@example.test'; $env:PF_DEV_CODE='1'; npm run private   # http://127.0.0.1:4174/
```

Live site: https://kevincreedycars-debug.github.io/personal-finance-dashboard/ · repository: https://github.com/kevincreedycars-debug/personal-finance-dashboard

Then read `AGENTS.md` for the operating rules, `TASKS.md` for open work and blockers, and `ROADMAP.md` for the current milestone's acceptance criteria. Update this file at the end of every milestone.

## 6. Recommended next action

1. Owner review and single commit in **this** repository. Nothing is committed or pushed since `b405cfe`: `git status --short -uall` shows 14 modified files (`.gitignore`, `AGENTS.md`, the six governance documents, `docs/index.html`, `docs/assets/app.js`, `docs/assets/local.js`, `docs/assets/site.css`, `package.json`, `tests/test.cjs`) and one new allowlisted file, `tools/register.cjs`. `Finance-migration.md`, both archives, `node_modules/`, `.vscode/` and `var/` stay ignored. The commit also publishes the F-05 copy fix and the v0.4.0 demo to the live site.
2. Decide B-03 using the five questions in `SUPABASE.md` §5 in the private repository: provider and region, auth delivery, owner allowlist identity, role of Google Sheets, and hosting shape. Recommended is option A in `ARCHITECTURE.md` §5.1 — Node 22 on a separate private origin with managed Postgres; the local stack already proves the schema, auth, CSRF, ownership and backup behaviour it deploys.
3. In the private repository, trim or fill the gap behind F-15: `npm test` there fails at `tests/m4.test.cjs`. Either write the M4/M5/Postgres suites that `package.json`, `.gitignore` and `README.md` already name, or shorten the `test` script to `test:core` until they exist.
4. Independently, the owner can unblock M4 and M6 by confirming banks, currencies, account ownership and budget/net-worth mappings with approved redacted exports (`Finance-migration.md` lists the exact questions).

Do not push anything touching `docs/` without reviewing it first: `main` publishes to the public internet. The private repository must never be pushed to that remote.
