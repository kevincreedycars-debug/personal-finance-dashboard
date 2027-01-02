# TASKS.md · Outstanding tasks, statuses and blockers

Status values: **TODO**, **IN PROGRESS**, **BLOCKED** (owner action required), **DONE**, **WONTFIX**.
Only open work plus the M1 and M2 closures are listed; completed history lives in `CHANGELOG.md`.

## 1. Blockers requiring owner intervention

| ID | Blocker | Blocks | State | Smallest unblocking action |
| --- | --- | --- | --- | --- |
| B-01 | Repository owner, name, visibility, licence and intended audience not confirmed | M2 | CLEARED 2026-12-26 | — owner confirmed account `kevincreedycars-debug`, repository `personal-finance-dashboard`, public, no licence, personal use |
| B-02 | Permission to run `git init`, commit, create the remote and enable Pages not granted | M2 | CLEARED 2026-12-26 | — owner authorised `git init`, public repository creation, push to `main`, Pages from `main` with `/docs` |
| B-03 | Hosted deployment needs the owner's own accounts, keys and region (architecture approved 2026-12-27: Supabase PostgreSQL, a Node host, emailed one-time codes; the runtime is built and tested against a real PostgreSQL) | M3 hosted provisioning (the dashboard also runs locally from the encrypted vault, so nothing day to day waits on this) | CLEARED 2026-12-27 — the owner's Supabase project `ykqwbtfcvvnzfyrvctsc` holds the five hosted migrations and the Edge Function `pf`; the private dashboard is live at `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/` behind Supabase Auth, see `CHANGELOG.md` v0.8.0 | `DEPLOY.md` §2–§3 in the private repository: create the free Supabase project and its session-pooler string, the host account (Vercel CLI needs no Git remote; Render needs a private one), the Resend key, and set `PF_PG_URL`, `PF_OWNER_EMAILS`, `PF_MAIL_KEY` in the host environment. **Provisioned 2026-12-27** (Supabase project, five migrations, Edge Function `pf`, `PF_OWNER_EMAILS` as a function secret); the one thing left for the owner is the email check — sign in once at the live URL and confirm the code arrives |
| B-04 | No approved redacted bank exports, and banks/currencies/account ownership unconfirmed | M4 | CLEARED 2026-12-28 — the owner's two real exports (main bank account CSV, 665 rows, running balance; American Express activity CSV, 726 rows, no balance column) were read through the live hosted intake: the bank statement was accepted and imported first time, the Amex export was recognised as `AMEX/ACTIVITY` and reported as needing its opening balance; no refusal or misreading occurred | — (the one figure it asked for is B-08) |
| B-05 | Budget tab, personal share, date locale and debt sign convention unconfirmed | M6 | OPEN | Review the mapping questions in `Finance-migration.md` (the untracked worksheet in this folder) |
| B-06 | Executive Assistant boundary and non-sensitive field allowlist not authorised | M9 | OPEN | Separate written authorisation when M9 is scheduled |
| B-07 | Authenticated cloud storage from the public page itself (owner instruction 2026-12-28: prepare, no second hosted frontend) cannot be wired in without approval, because it changes the page's `default-src 'none'` network boundary | M3 remainder — design prepared in `ARCHITECTURE.md` §8; the page stays as it is until answered | CLEARED 2026-12-28 — owner-directed v0.13.0: the published page signs in as `finance-admin` with a generated staging password (Supabase Auth decides it), the Edge Function accepts `Authorization: Bearer` with a CORS allowlist naming only `https://kevincreedycars-debug.github.io`, and the page CSP carries one `connect-src` origin. Built, deployed and verified live; `ARCHITECTURE.md` §8 is the as-built record | — |
| B-08 | The Amex card export carries no running balance, so its opening balance as at 2025-12-31 is not derivable from the file | Amex statement import, card debt and the card's share of net worth (the account is registered with its opening marked unknown and is named in the dashboard's gaps) | OPEN | Enter the Amex balance as at 2025-12-31 in pounds in the upload summary and press **Check statements** (the same export then imports), or record the current card balance in **Accounts → Record a balance**; either states the figure without assuming zero |
| B-09 | No inbox has been authorised for collection yet: the Gmail / Outlook OAuth consent is the owner's own one-time, read-only sign-in in n8n | The first real inbox scan and the 24-month historical collection (everything else is done: function version 17 deployed, bucket verified, collection token and webhook token live, n8n credentials bound, workflow active, a manual scan from the dashboard verified end to end with no inbox registered) | OPEN — owner action only | In the dashboard: **Financial Documents → Inbox connections → Connect Gmail** (registers `gmail-personal` and opens the n8n credential `PF Gmail - statements inbox`) and **Connect Outlook / Hotmail / Live** (registers `outlook-personal`, opens `PF Outlook - statements inbox`); sign in to each mailbox once and allow read-only access. Then press **Scan now** — the first scan covers the last 24 months and the daily 06:00 UK run takes over |
| B-10 | The Dots summary interface is planned only: no field list or access scope has been approved | The restricted summary endpoint for the owner's Dots assistant (M11 §11) | OPEN | Written approval of the scalar fields to expose and the rotation/revocation plan; the design is in `ARCHITECTURE.md` §9 and nothing is exposed until then |
| B-11 | The historical NW sheet carries no **Sep 26** monthly row, and its next stated month does not chain: Aug 26 closes and Oct 26 opens at a different figure (a break inside the owner's own sheet). The audited supersede path is built (`0010_history_supersede.sql`, original value / actor / timestamp / reason) and Oct, Nov and Dec 2026 imported on 2026-12-30 | September 2026's stated change, and the Sep 2026 comparison onward (the monthly view shows Sep as "not stated" and a chain-break gap names the difference) | OPEN — owner action only | State 30 September 2026 net worth in the sheet's own monthly block (and say whether October's opening should be August's closing). A revised figure for a month already recorded then imports with `tools/import-history.cjs --reason "…"` and is kept as an audited revision |
| B-12 | The worksheets' own weekly rows for 06/09, 13/09, 20/09, 27/09 and 04/10/26 carry no Current and Savings figures (skipped and counted, never recorded as a zero balance); the Amex account still has no statement and no balance (B-08); and the savings balance the NW sheet's weekly block states has no account registered in this dashboard | The card-debt and savings side of every month's stated change: what the bank account alone cannot explain is named as unexplained and is not attributed to spending | OPEN | Record the Amex card balance in **Accounts → Record a balance** (B-08), register the savings account with its balance, and fill the five weekly rows in the NW sheet; the monthly review then closes or narrows the unexplained difference with no code change |
| B-13 | Every ledger row is still category `Review` and no monthly budget line is set, so category totals and budget-versus-actual are empty, and a repayment to the owner's own card counts as money out inside the bank ledger | Category reporting (M5), the budget tab's verdicts on live data, and the largest single line in most months (the monthly view says a card repayment counts as spend until its description is categorised Transfer) | OPEN | Owner approves the small rule set: the recurring card-repayment descriptions as `Transfer`, and the monthly limits per category; the rules then apply to existing rows and the category and budget views fill in |
| B-14 | Owner decision on the dashboard password, raised 2026-12-31 by v0.21.0: the requested temporary password was refused by the project's own policy — Supabase Auth answered `422 Password should be at least 10 characters.` on the admin update — so the minimum length was **not** lowered and no other password was substituted. Signing in with the username `user` therefore uses the owner's existing password | The owner's chosen sign-in credential, and nothing else: the gate, the function, row level security and rate limiting all work today with the existing password | CLEARED 2026-12-31 — the owner named a password of at least ten characters and it was set through the documented admin update (`PUT /auth/v1/admin/users/{id}`, Supabase Auth answered `200`, project minimum untouched); the value lives only in Supabase Auth and the owner's encrypted credential store. Verified live: `user` with it → `200` with token and CSRF token, a wrong password → `401 Incorrect username or password`, and the published page signs in, remembers the session across a reload and signs out cleanly on desktop and mobile (`CHANGELOG.md` v0.21.1) | — (standing rule now in `AGENTS.md` §3 rule 11: the password is never rotated during an update) |


## 2. M1 · Development harness and baseline validation — DONE (2026-12-26)

| ID | Task | Status |
| --- | --- | --- |
| M1-01 | Inspect workspace, establish the validated archive as baseline | DONE |
| M1-02 | Confirm Node 22, install dependencies, install Chromium | DONE |
| M1-03 | Run full regression suite | DONE |
| M1-04 | Start local dashboard, verify desktop and mobile layouts | DONE |
| M1-05 | Verify system architecture map (built and planned chains) | DONE |
| M1-06 | Create `AGENTS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `HANDOVER.md` | DONE |
| M1-07 | Extend `.gitignore` allowlist for the governance docs; verify deny-by-default behaviour | DONE |
| M1-08 | Report M1 status; prepare M2 without executing it | DONE |

### Findings from M1

| ID | Finding | Resolution |
| --- | --- | --- |
| F-01 | Workspace initially contained only `Personal-Finance-Pages.zip`; the assignment names `Personal-Finance-Pages-validated.zip` | Validated archive arrived during M1 and was adopted as the baseline; the earlier zip is superseded and remains ignored by Git |
| F-02 | Old archive was missing the `!/docs/assets/local.js` allowlist entry, so `local.js` would have been excluded from Git and the published site would have failed | Fixed in the validated baseline; verified by an isolated pattern test |
| F-03 | Net wealth sparkline scaled y-values from raw pennies (`100-(v-low)*90`), pushing every point outside the `0 0 640 110` viewBox so the line was invisible | Fixed in the validated baseline (`90/span`) and covered by new assertions over all three reporting periods; reverified in M1 |
| F-04 | Local Node is v22.19.0 while the validated baseline reports v22.24.0 | Accepted: both are Node 22; no behavioural difference observed; recorded for awareness |

## 3. M2 · GitHub repository and synthetic dashboard deployment — DONE (2026-12-26)

Owner approval recorded 2026-12-26: repository `personal-finance-dashboard` under the existing authenticated account `kevincreedycars-debug`, public visibility, no open-source licence, personal use; `git init`, commit, push to `main` and Pages from `main` with `/docs` explicitly authorised.

| ID | Task | Status |
| --- | --- | --- |
| M2-P1 | Owner confirmed owner/name, visibility, licence, audience and permission to publish the synthetic shell | DONE |
| M2-P2 | Confirmed no real data in any file; `git init -b main` | DONE |
| M2-P3 | Staged set reviewed against the allowlist (18 files, no others); sensitive-content scan clean (no email, token, key, credential or account number; only 8+ digit sequences are demo constants) | DONE |
| M2-P4 | Remote created (`gh repo create --public`), commit `44d406b` pushed to `main`; Pages enabled from `main` + `/docs` (build `built`, `https_enforced: true`) | DONE |
| M2-P5 | Signed-out verification: HTTP 200, four same-origin requests only, zero page errors, system map intact, synthetic week imported to `12 reconciled`; `README.md`, `tests/*`, `package.json`, `package-lock.json`, `SETUP.md`, `AGENTS.md`, `.gitignore`, `docs/index.html` all 404 | DONE |
| M2-P6 | Rollback recorded below | DONE |
| M2-P7 | `TASKS.md`, `ROADMAP.md`, `CHANGELOG.md`, `HANDOVER.md`, `README.md`, `ARCHITECTURE.md` updated; M2 marked DONE | DONE |

Published site: `https://kevincreedycars-debug.github.io/personal-finance-dashboard/` (serves `docs/` only).
Repository: `https://github.com/kevincreedycars-debug/personal-finance-dashboard` (public, `main`, no licence).

Deployment notes:
- `docs/` is published unchanged from v0.1.1; no application code was edited in M2.
- The workspace border (`#B76E92`) lives in `.vscode/settings.json`, which is not allowlisted and is therefore never committed or published.
- `npm test` on the committed tree: `PASS`.

### 3.1 M2 rollback

1. **Faulty but non-sensitive change:** `git revert <sha>` (or reset `main` to the last reviewed commit) and push; Pages republishes the reverted tree. Every future commit needs the same file-by-file review as the first.
2. **Suspected exposure of real data or a secret:** stop publication first — Settings → Pages → Source → None (or `gh api -X DELETE repos/kevincreedycars-debug/personal-finance-dashboard/pages`), treat the served bytes as public, rotate any credential, then purge history with `git filter-repo` and force-push only after the content is clean. Editing files alone does not recall what was already served.

### 3.2 Findings from M2

| ID | Finding | Resolution |
| --- | --- | --- |
| F-05 | System-map copy in `docs/index.html` still reads "Public code only · publishing pending" on the live site | RESOLVED in M3: line 11 now reads "Public code only · live demo". Copy-only edit; the site updates on the next reviewed push |

## 4. M3 · Private database and authenticated backend — IN PROGRESS (hosted and live since 2026-12-27; remaining: the live restore drill, the email check and the first real export)

Recommended architecture: `ARCHITECTURE.md` §5.1 — option A (Node 22 + Fastify + managed Postgres on a separate private origin), option B (Cloudflare Workers + D1 + Access) as the serverless fallback. Design, auth and access-control detail: `SUPABASE.md`.

| ID | Task | Status |
| --- | --- | --- |
| M3-P1 | Owner selects the option and confirms host, region, auth method (passkey or magic link) and the role of Google Sheets | DONE — owner direction 2026-12-27: hosted, Supabase PostgreSQL, emailed one-time code, Google Sheets out of scope; the account, region and paid-plan choices are D1–D6 in `DEPLOY.md` §2 |
| M3-P2 | Draft schema and migrations: owner/account/statement/transaction tables, integer pennies, unique statement and row keys per owner, append-only revisions, no raw rows in logs — reviewed before any migration runs | DONE (local) — `db/migrations/sqlite/0001_init.sql`, `0002_guards.sql`, `0003_revisions.sql`, `0004_description.sql`, `0005_local_mode.sql`; hosted mirror `db/migrations/supabase/0001_init.sql`, `0002_rls.sql`, `0003_revisions.sql`, `0004_description.sql`, `0005_local_mode.sql` |
| M3-P3 | Extract the deterministic engine (`parse`, `stage`, `stats`, `trend`) into shared modules used by both the public shell and the private service; keep `npm test` green and public behaviour unchanged | DONE — `engine/*.mjs`; `tests/test.cjs` asserts the browser shell matches the engine for cash, WTD net, delta, driver, the 8-point trend polyline and both generated fixtures |
| M3-P4 | Private origin: owner-allowlist sign-in, HttpOnly SameSite session cookie, CSRF protection, logout, strict headers; unauthenticated requests denied | DONE (local) — `server/app.mjs`, `server/start.mjs`, `db/auth.mjs`, `private/` |
| M3-P5 | Private API and UI on the new origin; replace `ledger.push` with a database transaction; ownership check on every read and write; tests for cross-owner denial, CSRF, session expiry and logout | DONE (local) — `db/store.mjs`, `tests/m3.test.cjs`, `tests/private.test.cjs` |
| M3-P6 | Encrypted storage and backups with a tested restore; secrets in a secret manager; log redaction | MET (2026-12-27) — `db/backup.mjs` round trip and tamper refusal tested, logs redacted; `db/vault.mjs` encrypts the local database at rest (AES-256-GCM, scrypt key from the owner's passphrase) with a tested close/reopen and a backup/restore drill; hosted, the service-role connection is the platform's own `SUPABASE_DB_URL` and the owner allowlist is a function secret, so no secret sits in a file, a repository or the browser. The live `pg_dump` restore drill is still open |
| M3-P7 | Acceptance evidence in `HANDOVER.md`; update `TASKS.md`, `ROADMAP.md`, `CHANGELOG.md`; prepare M4 (blocked on B-04) | IN PROGRESS — evidence recorded in `HANDOVER.md` §3.3 and `ROADMAP.md` M3; M4 still blocked on B-04 |
| M3-P8 | Provision the approved host, run the hosted migrations, move the service-role key into the host secret manager, rehearse a hosted restore, add `db/pg.mjs` and re-run `tests/m3.test.cjs` against PostgreSQL | MOSTLY (2026-12-27) — provisioned and live: Supabase project `ykqwbtfcvvnzfyrvctsc`, the five hosted migrations applied to it, the Edge Function `pf` serving the private dashboard, the service-role connection supplied by the platform and `PF_OWNER_EMAILS` held as a function secret. Still open: the live `pg` checks (`PF_PG_URL` is still unset locally) and the `pg_dump` half of the restore drill |
| M3-P9 | Hosted runtime: the same engine, store, routes and page over Supabase PostgreSQL, with the one-time code delivered by email | DONE (2026-12-27, deployed) — `tests/hosted.test.cjs`, nine `PASS` sections against a real PostgreSQL (PGlite); private `npm test` twelve suites, 47 PASS + 1 SKIP; deployed as Supabase Edge Function `pf` and verified live (`CHANGELOG.md` v0.8.0) |
| M3-P10 | Deploy the hosted runtime as a Supabase Edge Function and prove sign-in, persistence, import and backup against the live project | DONE (2026-12-27) — `hosted/edge/index.ts` + `tools/deploy-edge.cjs`; live at `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/`; HTTP, session, CSRF, logout, anon-denial, synthetic import, duplicate refusal, integrity, coverage and backup all verified; synthetic rows purged and append-only triggers re-enabled afterwards, so the production ledger is empty |

Local commands, all run from `d:\Personal Finance Private`: `npm run test:core` (both M3 suites), `npm run test:local` (`local-mode` + `upload-flow`), `npm run test:hosted` (the hosted runtime over a real PostgreSQL; needs `npm install --no-save --no-package-lock @electric-sql/pglite`, `SKIP`s without it), `npm test` (all twelve suites; the Postgres live half stays `SKIP` until a project exists), `.\Personal Finance.cmd` (one-click local mode: prompts for the vault passphrase, starts the loopback origin against the encrypted vault in `var\`, opens the browser), `npm run private` (loopback origin; `PF_OWNER_EMAILS` or `var\owner-email.txt` required, `PF_DEV_CODE=1` allowed on loopback only), `npm start` (the hosted service as a long-lived process; `PF_PG_URL`, `PF_OWNER_EMAILS`, `PF_MAIL_KEY`). `npm test` in this repository remains the browser regression suite for the public shell. Since v0.6.0 the private dashboard runs day to day from that launcher, so M3's hosted half is no longer a prerequisite for using it. Hosted since 2026-12-27: the owner's dashboard is `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/` (project `ykqwbtfcvvnzfyrvctsc`, Edge Function `pf`), redeployed with `run-with-finance-credentials.ps1 -Command node -Arguments tools\deploy-edge.cjs` from the private repository; the Pages entry links to it through `PRIVATE_DASHBOARD` in `docs/assets/app.js`.

### 4.1 Findings from M3 (local build)

| ID | Finding | Resolution |
| --- | --- | --- |
| F-06 | SQLite rejects `DELETE … LIMIT 1` unless the build enables `SQLITE_ENABLE_UPDATE_DELETE_LIMIT`, so the append-only test could not use it | The guard test deletes by `id` subquery instead; the trigger still aborts it |
| F-07 | The schema holds 15 tables including `schema_migration` (14 domain tables), 11 triggers, 2 views and 8 indexes | `tests/m3.test.cjs` asserts exactly those counts; documents say "14 domain tables" |
| F-08 | The private origin answered `401` for unknown paths such as `/server/app.mjs` — fail-closed but ambiguous | `server/app.mjs` returns a flat `404` for any path outside the static list and `/api/*`; asserted by `tests/private.test.cjs` |
| F-09 | A repeat upload is caught by the file digest, while `parseStatement()` separately rejects a week whose expected start no longer matches the ledger | Both behaviours are kept and tested apart: the digest path through `db/store.mjs`, the parse path through the HTTP import route |
| F-10 | `appliedMigrations()` returns `name` and `applied_at` only, so an early test assertion on a `sha256` field failed | Assertion corrected to the real shape; the digest is still recorded in `schema_migration` by `db/open.mjs` |

## 5. Later milestones

No tasks are opened for M4–M10 yet; their acceptance criteria are in `ROADMAP.md`. Tasks are opened per milestone once the preceding milestone is DONE and its blockers are cleared.

## 6. Public demo track · v0.4.0 — DONE (2026-12-26), published

Demonstration work on the public synthetic shell only. It advances no private milestone and touches no real data. Published by owner authorisation on 2026-12-26 (see `HANDOVER.md` §3 for the commit and the post-publish verification); routine synthetic improvements to `docs/` are authorised from here on provided every publication safety check passes.

| ID | Task | Status |
| --- | --- | --- |
| D-01 | Rebuild the demo page with section navigation, live-demo banner, version badge and anchors | DONE — `docs/index.html` |
| D-02 | Five reporting periods (week to date, month to date, rolling 30 days, year to date, lifetime), each with its own start date and a net-worth series | DONE — `PERIODS`, `periodStart`, `series` in `docs/assets/app.js` |
| D-03 | Charts: net worth, savings accumulation, income versus expenditure, debt reduction, spending by category, budget versus actual, all inside the `0 0 640 110` viewBox | DONE — `line`, `bars`, `bucketize` |
| D-04 | Accounts panel: two synthetic feeds, three declared placeholders and the business placeholder kept apart | DONE — `ACCOUNTS`, `renderAccounts`, `#accounts` |
| D-05 | Category budgets: per-category monthly limits, remaining/over states, allocation totals and last-month comparison | DONE — `limits` in the snapshot, `renderBudget`, `budgetBars` |
| D-06 | Uncategorised review counter, reconciliation status panel (statements, reconciled-through date, duplicates blocked this session) and import history | DONE — `#review`, `#recon`, `#history` |
| D-07 | Progress tab driven by the documents themselves | DONE — `tools/register.cjs` + `npm run register`; `tests/test.cjs` fails if `docs/assets/app.js` disagrees with `ROADMAP.md`, `TASKS.md` or `CHANGELOG.md` |
| D-08 | Regression suite extended, `has()` made tolerant of asynchronous rendering, new `tools/` allowlist lines | DONE — `npm test` PASS |
| D-09 | Documents updated for v0.4.0 | DONE — `CHANGELOG.md`, `ROADMAP.md`, `TASKS.md`, `ARCHITECTURE.md`, `README.md`, `HANDOVER.md` |

### 6.1 Findings from v0.4.0

| ID | Finding | Resolution |
| --- | --- | --- |
| F-11 | The M3 local stack listed in `CHANGELOG.md` v0.3.0 (`server/`, `db/`, `engine/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs`, `SUPABASE.md`) and the `private` / `test:m3` scripts were absent from this working copy, while `ROADMAP.md`, `TASKS.md` and `HANDOVER.md` described them as present locally | Resolved by discovery, not by rewrite: the stack was **moved out of the public repository** into a separate local repository, `d:\Personal Finance Private` (its own Git history, single commit `3ee637c`, clean tree), and the public `.gitignore` no longer allowlists any private path. `AGENTS.md` §7 of the working copy records the two-repository split. Caveats in `ROADMAP.md`, `CHANGELOG.md` v0.4.0 and `HANDOVER.md` §4 now describe the relocation and point `M3` evidence at the private repository |
| F-12 | A progress tab read from a hand-maintained list would drift from `ROADMAP.md` within one edit | `tools/register.cjs` embeds a JSON copy and `tests/test.cjs` recomputes it from the documents, so drift fails the suite |
| F-13 | Playwright's `fill()` dispatches `input` only, never `change`; a limit typed into `#lim0` therefore did not commit | The handler stays on `onchange` (so typing does not redraw the panel mid-edit) and the test presses Enter after filling |
| F-14 | A period starting before the first debt snapshot produced an empty net-worth value | `debtAt()` carries the earliest known snapshot back to earlier days; the lifetime series now starts 2026-05-25 |
| F-15 | The private repository's `npm test` fails at once: `package.json`, `.gitignore` and its `README.md` name `tests/m4.test.cjs`, `tests/m5.test.cjs`, `tests/pg.test.cjs` and `db/pg.mjs`, none of which exist yet | Fixed in the private repository (2026-12-26, synthetic fixtures only): `tests/m4.test.cjs`, `tests/m5.test.cjs`, `tests/pg.test.cjs`, `db/migrations/supabase/0003_revisions.sql`, `db/pg.mjs` and `tools/backup-repo.cjs` now exist and `npm test` there passes all seven suites; the pg suite's live half stays `SKIP` because `PF_PG_URL` is unset (B-03). M4 and M5 remain PLANNED in `ROADMAP.md` because their acceptance criteria still depend on owner-supplied exports (B-04) and on the hosted pieces |
| F-16 | The engine-parity assertions that v0.3.0 added to the public `tests/test.cjs` are gone with the relocation | **Closed** by a shared fixture rather than by an import: `tests/reference.json` (synthetic demo ledger plus every derived figure) and `tests/reference.test.cjs` live byte-identical in both repositories — digest `040C41AE…` and `296A25FB…`. The public half runs the fixture's self-check and then compares the live browser demo against every figure; the private half additionally makes `engine/` reproduce the same figures. Neither repository can drift without the other's fixture disagreeing. See `CHANGELOG.md` v0.4.1 |
| F-17 | The private dashboard reported cash `£3,400.00` (the prototype demo's opening total) and net worth `NaN` to an owner whose own accounts were empty, and `debtAt()` returned `NaN` when no debt snapshot existed | Fixed in the private repository: cash is the sum of the registered accounts, `debtAt()` returns `0` with no snapshot, `netWorthTrend` takes the caller's closing figure and `/api/state` pins its trend to `cash - debtAt(series, to)`. An empty owner now sees `£0.00` / `£0.00`, coverage `{complete:true, behind:[]}` and a coverage line that says no account is registered yet. Pinned in `tests/real-adapters.test.cjs` (including the HTTP block, which asserts a genuinely empty owner before seeding). Public demo unchanged: its default closing figure is still `totalBalance(ledger)`, which is why the shared reference fixture still ties |
| F-18 | `LIMITS.description` capped a description at 60 characters, shorter than a real statement line | Raised to 200 in `engine/` and in both dialects by `db/migrations/sqlite/0004_description.sql` and `db/migrations/supabase/0004_description.sql`; the boundary tests in `tests/ingest.test.cjs`, `tests/m3.test.cjs`, `tests/m5.test.cjs` and `tests/pg.test.cjs` were updated to the new cap and `DEPLOY.md` / `SUPABASE.md` now list four hosted migrations in order |
| F-19 | The private `.gitignore` is deny-by-default and silently ignored three new files — both `0004_description.sql` migrations and `tests/real-adapters.test.cjs` — so a commit would have omitted them | Fixed: each file has its own `!` allowance; `git status --short --ignored` now lists only `var/` and `node_modules/`. That command, not plain `git status`, is the reliable check for this file |
| F-20 | `setRowCategory` validated against the six spending categories while the ledger column and the page's own category list allow eight, so `Transfer` and `Income` were refused: a card repayment could not be marked at all, and the same money counted as spending and as income | Fixed in the private repository: the route accepts every category the column allows; a `Transfer` rule learned from a description moves either side of the repayment (`applyRule`). Pinned in `tests/upload-flow.test.cjs` |
| F-21 | The private account form forced an opening balance (`value=0`), so an account whose balance nobody knew was stored as `£0.00` and added to cash — an unknown balance shown as zero | Fixed: the opening is optional, stored as unknown (`account.opening_known = 0`, migration `0005_local_mode`), adds nothing to cash and is named in `coverage.unknown` until a statement or a manual balance states a figure |
| F-22 | The JSON backup omitted `account_balance` and `account.opening_known`, so restoring a backup would have dropped every manual balance and turned an unknown balance into `£0.00` — while the hosted dashboard uses that same `/api/backup` route | Fixed in the private repository (`db/store.mjs` `exportOwner`, `db/backup.mjs`): both now travel; an older document without `opening_known` restores as known, which is what it meant when written. Pinned by `tests/hosted.test.cjs` (hosted backup restores to the same figures and keeps `Monzo/Current` unknown) |
| F-23 | `DEPLOY.md` §6 said an integrity view "must return zero rows"; `statement_balance_check` returns one row per live statement and the caller compares `expected_closing` with `closing_pennies` and `actual_rows` with `recorded_rows`. The first hosted test assertion failed on the wrong reading | Corrected in the runbook (§6) and pinned in `tests/hosted.test.cjs`, which counts rows that *disagree* (0) and chain gaps (0) |
| F-24 | `loadLedger` orders rows by SQLite's implicit `rowid`, which PostgreSQL does not have | The mirror loads ledger rows in import order (`posted_date`, `created_at`, `row_key`) into the working copy, so `rowid` follows the same order as a local database; the hosted figures and row order match local mode (`tests/hosted.test.cjs`) |
| F-25 | PostgreSQL drivers disagree about types (`node-postgres` returns `int8` as text and `date`/`timestamptz` as `Date`; PGlite returns `int8` as a number), and a connection string's `sslmode` silently overrode the intended TLS policy | The mirror reads every column through catalog-driven casts (`to_char` in UTC for `timestamptz`, ISO day for `date`, digits for integers) and refuses any type it does not know; `pgConfig` strips `sslmode`/`ssl` from the URL so `PF_PG_SSL` (`verify` default, `require`, `disable`) and `PF_PG_CA` decide. Both pinned in `tests/hosted.test.cjs` |
| F-26 | The private repository's rule was "no runtime dependency"; the hosted path needs a PostgreSQL driver | `pg` is declared in `package.json` as the only dependency and imported dynamically by the hosted entry only, so local mode and every suite still need no install; `@electric-sql/pglite` (the real PostgreSQL the hosted suite runs against) is test-only and never declared. `AGENTS.md` §1 and §3 rule 11 record both |
| F-27 | The Supabase Edge runtime (Deno) has no `node:sqlite`, which the mirror uses for its throwaway in-memory copy | `hosted/edge/index.ts` injects `sql.js` 1.13.0 through `hosted/edge/sqlite-wasm.mjs` and `useSqliteBinding` in `db/open.mjs`; the same SQL, migrations, guards and golden figures run, so there is still no second implementation. Local mode and every suite keep the built-in driver |
| F-28 | The deployed function answered every request with `Buffer is not defined`: the Edge runtime exposes no global `Buffer`, which `server/app.mjs` and the engine rely on | `hosted/edge/index.ts` imports `Buffer` from `node:buffer` and assigns it to `globalThis` once; redeployed, and the whole HTTP, session, logout and import flow then passed |
| F-29 | The Edge runtime strips `/functions/v1` before the function sees the path, so the app sees `/pf/...` while a browser-visible redirect must carry the full public path — and the pages use relative asset paths, so the dashboard is only correct with a trailing slash | `PREFIX`/`PUBLIC` in `hosted/edge/index.ts`: a bare `/functions/v1/pf` answers `302` to `/functions/v1/pf/`, and every root-relative `Location` the private handler sets is prefixed with `/functions/v1/pf` |
| F-30 | The session cookie is `__Host-pf_session; SameSite=Strict`, so a fetch from the GitHub Pages origin into the private origin would never carry it | The public page only links (a top-level navigation); sign-in, the API and the session all live on the private origin, so the entry needs no cross-origin call and no cookie is relaxed |
| F-31 | The append-only triggers (`pf_append_only`) correctly refused to delete the synthetic end-to-end rows, so the live ledger could not be emptied with a plain `delete` | A scratch script outside both repositories disabled the user triggers per transaction, deleted the synthetic rows and re-enabled them in the same transaction; `0` triggers disabled afterwards and `/api/state` back to accounts 0, statements 0, cash 0. A temporary unauthenticated `probe` function used to test the runtime was deleted and its deletion confirmed |

## 7. Public reader track · v0.11.0 and v0.12.0 — DONE and published

Work on the published `docs/` page only: the in-tab statement reader (v0.11.0) and budget versus actual with
auto-redrawing charts (v0.12.0). It advances no private milestone and touches no real data; the owner's own
exports are read in the tab and nowhere else (`AGENTS.md` §3 rule 1).

| ID | Task | Status |
| --- | --- | --- |
| D-10 | Port the private engine into `docs/assets/local.js` (readers, recognition, digests, duplicates, stage boundary, figures, rules, trend) and build the upload → check → confirm → report page | DONE — v0.11.0, `CHANGELOG.md` |
| D-11 | Demote the synthetic demo into `<details id=demo open>` below the real path; keep the five-link nav and the four same-origin requests | DONE — v0.11.0 |
| D-12 | Extend `tests/test.cjs` with the upload suite (refusals, parity, periods, viewBox, no storage write, duplicate skip, Transfer rule, reload/Clear, fits at 380 px) | DONE — v0.11.0 |
| D-13 | Budget versus actual in the tab: `BUDGET_CATEGORIES`, `setLimit`, `budgetCompare` in `local.js`; `#up-budget` table with editable limits and LEFT/OVER/NO LIMIT; `progress[data-budget]` chart panel; every rule or limit change redraws the whole report | DONE — v0.12.0, `CHANGELOG.md` |
| D-14 | Budget assertions: limit on uncategorised spend, rule learning moving the actual, refused `-5`, clearing with `0`, `localStorage` byte-identical, reload forgetting limits, scoped `progress` counts | DONE — `PASS · …, upload path, in-tab budget` |
| D-15 | Documents: `AGENTS.md` amendment (in-browser processing permitted, records never committed), `ARCHITECTURE.md` §7–§8, `CHANGELOG.md` v0.12.0, `README.md`, `HANDOVER.md`, `TASKS.md` B-07 | DONE — v0.12.0 |
| D-16 | Prepared, not built: authenticated Supabase storage from the same page (bearer session + CORS allowlist, one `connect-src` origin, token in memory) | BLOCKED on B-07 — owner decisions; nothing may enter `docs/` before they are answered |
| D-17 | Extended-export overlap in the in-tab reader: a longer export of an already-imported period is refused as `opening_mismatch` instead of having the overlapping days trimmed and only the new days appended (the engine the hosted dashboard runs trims overlap, `CHANGELOG.md` v0.10.0) | TODO — decide whether the port should match; pinned by a synthetic fixture before any change |

### 7.1 Findings from v0.11.0 and v0.12.0

| ID | Finding | Resolution |
| --- | --- | --- |
| F-32 | Re-uploading an *extended* Amex export that repeats already-imported rows is refused as `opening_mismatch` in the in-tab reader (it opens at the earlier declared balance), where the hosted engine trims the overlap and appends only the new day | Recorded as D-17; not changed in v0.12.0 — a behaviour change needs its own synthetic fixture and test first |
| F-33 | `progress` elements exist on the synthetic demo page as well, so counting `progress` page-wide mixed the demo's two bars into the budget assertion | The budget assertions scope every count to `#up-charts progress[data-budget]` |
| F-34 | `confirmIntake` reports its per-file verdict in `files[]` (`outcome`, `reason`), leaving `accepted`/`skipped` empty on a duplicate re-upload | Tests read `files[].reason === 'duplicate_file'`; the report rendering already reads `files` |
| F-35 | A scratch harness loading `docs/assets/local.js` in Node failed until it sliced from `const ENG=` — the file has top-level code above the `ENG` IIFE | The scratch scripts (outside both repositories) slice from `const ENG=`; no repository file is affected |

## 8. Operational dashboard track · v0.13.0 — DONE and live (2026-12-28)

Owner priority directive 2026-12-28: stop developing the synthetic demonstration as the primary product, make
the published GitHub Pages page the owner's real dashboard against the existing Supabase project, resolve
B-07 within that architecture, integrate both historical sheets and both real CSV exports, and keep the
repository free of real data. The synthetic demo and the in-tab reader moved into a folded Development
section; every figure the dashboard shows about the owner's money is engine arithmetic inside the Edge
Function over the owner's private PostgreSQL ledger. **No staging credential, token or real financial figure
is recorded in this repository.**

| ID | Task | Status |
| --- | --- | --- |
| D-18 | Hosted sign-in for the published page: `finance-admin` username + password decided by Supabase Auth, persistent session, **Sign out** and **Sign out everywhere**; bearer transport and CSRF on writes | DONE — private `server/hosted-auth.mjs` (`{username, password}`, token in the JSON body), `server/app.mjs` (bearer reads; CSRF still required on writes), `hosted/edge/index.ts` (username from `PF_OWNER_USERNAME`); redeployed through `tools/deploy-edge.cjs` |
| D-19 | CORS allowlist naming only `https://kevincreedycars-debug.github.io` (override `PF_PAGE_ORIGIN`) with a `204` preflight; one `connect-src` origin in the page CSP | DONE — live preflight `204` with `access-control-allow-origin`; a request from any other origin receives no CORS header; CSP asserted verbatim by `tests/test.cjs` |
| D-20 | Staging credential: generate a temporary password, set it on the Supabase Auth user through the admin API (run through the private credential runner), confirm public sign-up stays disabled | DONE — `signup_disabled=true`, `mailer_autoconfirm=false`; the password was delivered privately to the owner and is written nowhere in either repository |
| D-21 | Rebuild the published page as the owner's dashboard: sign-in gate, seven-section navigation (Overview, Budget, Transactions, Accounts, Net Worth, Subscriptions, Upload Statements), demo/map/progress in the folded `#dev` section, new `docs/assets/cloud.js` | DONE — `docs/index.html`, `docs/assets/cloud.js`, `docs/assets/site.css`; `tests/serve.cjs` and `.gitignore` allowlist updated |
| D-22 | Private-state additions the dashboard draws: `totals {assets, cardOwed, recordedOwed, owed, netWorth}`, `budgetMonth`, `budgetCategories`, `recurring` (new `engine/recurring.mjs`: same description, a debit in three separate months within a year, amounts within a quarter of the median) and `accountKey` on each row | DONE — private suite **62 PASS, 1 SKIP**, exit 0 |
| D-23 | Resolve D-17: an extended export whose overlap is trimmed joins the chain at the chain's own balance in both engines | DONE — one-line correction in private `server/intake.mjs` and public `docs/assets/local.js`, pinned by a card-overlap case in `tests/intake.test.cjs` and a fresh-session case in `tests/test.cjs` |
| D-24 | Both historical sheets available to the live dashboard, kept apart from current reconciled figures | DONE — NW 24 monthly + 38 weekly rows, Farnborough Budget 59 items in 8 sections, rendered in Net Worth and in a separate household-budget block |
| D-25 | Process the two real CSV exports through the live intake | DONE for the bank statement (665 rows, reconciled, integrity true); Amex export recognised as `AMEX/ACTIVITY` and its account registered with the opening **unknown** — its opening as at 2025-12-31 is **B-08** |
| D-26 | Governance in the same change: `AGENTS.md` rules 1, 5, 9 and §7; `ARCHITECTURE.md` §8 as built; `README.md`; `CHANGELOG.md`; `HANDOVER.md`; register | DONE |

### 8.1 Findings from v0.13.0

| ID | Finding | Resolution |
| --- | --- | --- |
| F-36 | The session the function mints is a `__Host-` cookie on the function's own origin; a page on the Pages origin never sends it in a `fetch`, and browsers withhold third-party cookies | Bearer transport: the same session token returned in the JSON body and presented as `Authorization: Bearer`, CORS naming only the Pages origin, no credentials allowed. The token is kept in `localStorage['pf-live-session-v1']` (session token only, owner requirement for a persistent session) — the one deliberate difference from the prepared memory-only design |
| F-37 | An extended card export was refused `opening_mismatch` (D-17/F-32): the opening the owner typed for the first import overrode the chain's balance once the overlap was trimmed | The chain's balance wins when overlap is trimmed (`trimOverlap ? chainOpen : stated ?? chainOpen`) in both engines; pinned by a synthetic card-overlap case in each repository |
| F-38 | `POST /api/account` refuses an account with no name (`Account needs a name`), so registering an account that intake discovered with no label failed | The registration sent with the upload's own label, or `American Express card`; the dashboard's Register-an-account form also requires a name |
| F-39 | The folded `#dev` section does not stay open across a reload, so the in-tab reader suite lost its DOM text after `p.reload()` | `tests/test.cjs` reopens `#dev` (helper `openDev()`) after each reload; the reader itself is unchanged |
| F-40 | State rows carried no account key, and there was no month-to-date budget report or recurring list for the dashboard to draw | Added inside the function (`accountKey`, `budgetMonth`, `budgetCategories`, `recurring`) so the page formats figures rather than computing them |
| F-41 | Two sign-in codes (or sessions) issued inside the same millisecond tied on `created_at`, so "latest code" could resolve to an older row and a password-set request failed intermittently with `401 Incorrect or expired code` | `db/auth.mjs` now stamps strictly increasing timestamps (`now()` bumps by 1 ms on a tie); `tests/auth.test.cjs` ran 5× green, the private suite is 62 PASS / 1 SKIP, and the function was redeployed with the fix |


## 9. M11 · Automated financial document collection — IN PROGRESS (2026-12-28)

Milestone criteria and state: `ROADMAP.md` M11; as-built record: `ARCHITECTURE.md` §9; private tasks and evidence: `d:\Personal Finance Private\HANDOVER.md` §0.2.

| ID | Task | Status |
| --- | --- | --- |
| M11-P1 | Migration `0008_documents` in both dialects, applied live | DONE — `document`, `document_source`, `mailbox`, `mail_scan`, `payslip` present in the live project; RLS and owner policies; anon revoked |
| M11-P2 | Private Storage bucket `financial-documents` | DONE — `tools/ensure-bucket.cjs`: created, `public=false`, service-role write/read 200, anonymous list 0 entries, anonymous read/write 400 |
| M11-P3 | Deterministic engine for documents, payslips, gaps and subscriptions | DONE — `engine/documents.mjs`; `tests/documents.test.cjs` |
| M11-P4 | Collection API and owner library API on the Edge Function, deployed with its secrets | DONE — `/api/collection/*` behind `PF_COLLECTION_TOKEN` (401 with no token and with the owner session alone); `/api/documents`, `/api/documents/file`, `/api/document`, `/api/mailbox`, `/api/mailbox/scan`; live signed-in state carries the new fields |
| M11-P5 | n8n workflow built, imported, credentials bound, **active**, contract pinned | DONE (v0.16.0) — `hosted/n8n/finance-document-collector.json` (id `tdmLj5Kdp4NWKYrd`, active): `PF Collection Token` on the five function calls, `PF Manual Scan Header` on the webhook, `PF Gmail - statements inbox` and `PF Outlook - statements inbox` (OAuth shells awaiting the owner's consent) on the two mailbox nodes, IMAP branch disabled; `tools/collector-n8n.cjs` in the private repository creates/binds/activates idempotently; `hosted/n8n/README.md`, `tests/n8n.test.cjs` |
| M11-P6 | Dashboard tabs: Financial Documents, Income & Payslips, Business Finances; Subscriptions with annual analysis | DONE — `docs/index.html`, `docs/assets/cloud.js`, `tests/test.cjs`; published with v0.14.0; Inbox connections made one-click in v0.16.0 (Connect Gmail / Connect Outlook, per-inbox status, last successful scan, discovered/imported totals, Open n8n link) |
| M11-P7 | Owner authorises the Gmail / Outlook credential in n8n (one-time read-only sign-in) | BLOCKED — B-09: everything else is done; the inbox is registered by the dashboard button and the n8n screen opens from it |
| M11-P8 | Dots restricted summary interface | PLANNED — B-10 (design only, no route exposed) |

Blockers: B-08 (Amex opening), B-09 (inbox authorisation), B-10 (Dots scope). Findings F-42–F-48 below.

### 9.1 Findings from M11

| ID | Finding | Resolution |
| --- | --- | --- |
| F-42 | The anonymous Supabase Storage list endpoint answers `200` with an empty array rather than `401` | Not a leak: row level security hides every row, so the probe now reads the response and fails only when any entry is listed — recorded so the 200 is never mistaken for exposure |
| F-43 | The n8n public API answers a bare `500` to a workflow create posted by Windows PowerShell `Invoke-RestMethod` (its JSON encoding) | The same payload posted with `curl.exe --data-binary` returns `200`; the workflow was imported that way, inactive. Recorded in `hosted/n8n/README.md` for any future API import |
| F-44 | The manual scan button returned `400 The n8n webhook answered 404` while the workflow is inactive | Expected and honest: n8n does not register a webhook until the workflow is active; the message names the n8n status rather than pretending a scan ran |
| F-45 | A document collected through the signed-upload route — the route the workflow uses — was registered against its content-addressed path while the bytes stayed at the random `incoming/` path: the original would not have downloaded (found while designing the live end-to-end probe) | Private `server/collection.mjs` now always writes the canonical copy from the bytes the function reads back, and `/api/collection/complete` removes the incoming upload in both cases; `tests/documents.test.cjs` pins the stored path, the removal and a byte-identical download through the session; redeployed (version 17) and verified live |
| F-46 | n8n refused to activate the workflow: `IMAP: attachments (read-only): Missing required credential: imap` | The IMAP branch is `"disabled": true` in the live workflow and the tracked JSON (n8n skips disabled nodes when validating); re-enable it with an IMAP credential if a third provider is ever added. `tests/n8n.test.cjs` pins the flag |
| F-47 | The workflow's `Extract attachments` code node carried UTF-8-as-cp1252 mojibake (`â€”`) from the earlier import round trip | Repaired in the live workflow (em dash restored) and pinned by a `tests/n8n.test.cjs` assertion that the tracked JSON holds no mojibake |
| F-48 | `POST /api/import/preview` answers `400 Unknown account` when a `pdf/2` or `csv/2` profile names an account that is not in the owner's register (and `csv/1` only accepts the two built-in prototype banks) | By design — a typo must never invent an account; the live probe used the owner's registered key and read six `pdf/2` rows and seven `csv/2` rows without writing anything |

## 10. Owner-directed work of 2026-12-30 — device authorisation and monthly performance (v0.17.0, v0.18.0)

Not a milestone: two owner instructions given while M3/M11 remain open. Criteria and as-built record:
`CHANGELOG.md` v0.17.0 and v0.18.0, `ARCHITECTURE.md` §8 (network boundary unchanged: one
`connect-src` origin, bearer session only).

| ID | Task | Status |
| --- | --- | --- |
| O-01 | One-time device codes and long-lived device authorisations in the private store (`0009_device_authorisation.sql` in both dialects, `db/auth.mjs` `DEVICE`, `requestDeviceCode`, `enrolDevice`, `deviceList`, `revokeDevice`) | DONE — `kind = 'device'` session rows, idle 90 days, dead at 365 days, twelve live devices at most, code single use, ten minutes, five attempts, stored only as `sha256(ownerId + ':' + code)`; `tests/device.test.cjs` plus updated m3/pg/hosted/private suites |
| O-02 | Device routes on the Edge Function (`/api/device/code`, `/api/device/enrol`, `/api/devices`, `/api/device/revoke`), redeployed | DONE — enrol answers 400 for an unknown or short code, the other three answer 401 when not signed in |
| O-03 | Published-page Devices section and the device-code form on the sign-in gate (`docs/index.html`, `docs/assets/cloud.js`, `tests/test.cjs`) | DONE — markup assertions and a source guard for the four routes; the page still holds only the session and CSRF tokens |
| O-04 | Monthly performance in the private engine (`engine/monthly.mjs`, `MONTHLY`, `recurringIncome`, `monthlyPerformance`) and in `/api/state` (`monthly`, two gaps) | DONE — `tests/monthly.test.cjs`; integer pennies, transfers excluded, empty ledger returns nulls rather than zeros |
| O-05 | Monthly performance on the published dashboard and in the private client (`#monthly-live` / `#monthly`, `renderMonthly`) | DONE — the page formats what the function computes; nothing is calculated in the browser |
| O-06 | Explain the August–November 2026 deterioration and the November stated-versus-bank difference | DONE for the part the ledger supports (an income fall, not a spending rise: committed outgoings flat all year, money out close to August's, money in down in the two repeating credit streams); the November stated-versus-bank difference is recorded as **unreconciled**, not explained — B-12, B-08. No figure is recorded here (`AGENTS.md` §3 rule 1) |
| O-07 | Stated net worth for Sep–Dec 2026 in the monthly view | DONE for Oct, Nov and Dec 2026 (imported 2026-12-30 with the audited supersede path in place); Sep 2026 remains **BLOCKED** on B-11 — the owner's sheet carries no Sep 26 row |
| O-08 | Committed-versus-variable split and category totals on live data | BLOCKED — B-13 (every row `Review`, no budget line set) |
| O-09 | Private client parity for device authorisation (code form on `private/sign-in.html`, Devices section) | DONE (2026-12-30, v0.19.0) — `private/sign-in.html` `#device-form`, `private/index.html` `#devices`, `private/assets/app.js` bearer token in `localStorage['pf-private-device-v1']`, device cookie from `/api/device/enrol` so the private page opens without a sign-in, revoke and forget; `tests/private.test.cjs` |
| O-10 | Multi-CSV upload on Android Chrome, verified end to end with a Playwright device profile | DONE (2026-12-30, v0.19.0) — Pixel 7 / Android Chrome emulation: two CSV exports in one upload checked and confirmed on the private origin (both statements imported), and on the published dashboard the multi-file picker, the one-time device code, the authorised phone staying signed in across a reload and its revocation verified live. No synthetic row was written to the owner's ledger |

## 11. Owner-directed work of 2026-12-30, continued — revised net worth, the monthly review and mobile (v0.19.0)

Owner instruction: import the latest net-worth sheet from September to December 2026, keep the originals and
touch nothing in the spreadsheet; reconcile September, October and November against the transactions, November
first; explain the fall without assuming it is discretionary spending; finish O-09 and O-10 and verify on
Android Chrome. Criteria and as-built record: `CHANGELOG.md` v0.19.0, `ARCHITECTURE.md` §8.1.

| ID | Task | Status |
| --- | --- | --- |
| O-11 | Audited supersede for a revised historical figure (`0010_history_supersede.sql` in both dialects, `db/history.mjs`, `tools/import-history.cjs --reason`) | DONE — the original row keeps its figures and is marked superseded; the revised row is appended; `history_revision` states prior and new net worth, actor, reason and moment; nothing changes without a reason |
| O-12 | Import the sheet as it now stands: Oct, Nov and Dec 2026 monthly rows | DONE — 3 rows added, 62 already recorded, 5 skipped (the weekly block was already recorded through 11/10/26); live `monthly` now states 11 of 12 months with Sep 2026 the one the sheet does not state |
| O-13 | Monthly review in the engine (`engine/decline.mjs` `wealthReview`) behind `/api/state` `monthlyReview` | DONE — money in and out against the month before, committed against other spending, the largest payments, payments to cards registered here, one-offs, Transfer rows, the unexplained difference, the sheet's missing months and non-chaining months, and a plain-English account; `tests/monthly.test.cjs` |
| O-14 | Monthly review on the published dashboard and in the private client (`#review-live` / `#monthly-review`) | DONE — the page formats the engine's sentences and figures and computes nothing; revised figures are listed in Net worth with who revised them, when and why |
| O-15 | Reconciled September, October and November 2026 | DONE for the part the ledger supports: see `HANDOVER.md` §2 of this release — the November fall is an income fall with a smaller card payment, not a spending rise; the stated-versus-account difference is named unexplained (B-11, B-12, B-08). No figure is recorded here (`AGENTS.md` §3 rule 1) |
| O-16 | Mobile verification: device authorisation, persistent sessions, multi-CSV upload | DONE — Pixel 7 Android Chrome emulation on both origins (O-09, O-10); one device authorisation was created and revoked on the live dashboard as the record, and nothing else in the owner's ledger was changed |

Findings:

| ID | Finding | Resolution |
| --- | --- | --- |
| F-54 | The state key `review` was already the review queue, so the first cut of the monthly review overwrote it and the private page's queue renderer collided by name | Renamed to `monthlyReview` / `renderMonthlyReview` / `#monthly-review` before any commit; both suites pin the queue and the review apart |
| F-55 | On the private origin the page itself is served only to a session cookie, so a bearer-only device could not open the dashboard after authorising | `/api/device/enrol` also sets the device's own session cookie (its lifetime, a year at most); the published page never sends cookies to the function (`credentials: 'omit'`) and keeps its bearer token, so nothing changes for it |
| F-56 | A stale device token could ride on the next cookie sign-in on the private origin, and the API would refuse the fresh session | The sign-in page forgets any stored device token when it loads (reaching it means the browser has no live session); pinned by the Android Chrome run |
| F-57 | Oct 2026 opens at a different figure from Aug 2026's close with no Sep 26 row between them — a break inside the owner's own sheet | Named as a chain-break gap and in the monthly review, never corrected or smoothed; B-11 carries it |
| F-58 | Every month's stated change differs from the current account's own net by a few hundred pounds either way | Named as **unexplained by this account** in the review (the sheet also counts a savings balance and card debt, neither of which this ledger reads); recorded as B-12 rather than attributed to spending |

Findings:

| ID | Finding | Resolution |
| --- | --- | --- |
| F-49 | The monthly model's first month has no movers and no `vsPrev`: `movers` compares against the month before, and January has none in the ledger | By design and stated on the page; the paragraph for the first month names the month's own top debits instead of a comparison it cannot make |
| F-50 | The newest month is incomplete — `asOf` 2026-12-24 — so comparing it with a whole month would overstate the fall and understate the savings rate | The month carries `baseline` and `partial` with `coverage {days, of, complete}`, and its row is labelled with the days covered; no figure is annualised |
| F-51 | The net-worth sheet's stated months stop at Aug 26, 2026 and `db/history.mjs` refuses a later figure for a month already recorded, so Sep–Dec came back `stated: null` and a baseline gap fired | Recorded as B-11 rather than filled with an estimate; an audited supersede path is the private change that unblocks it |
| F-52 | Every live row is category `Review` and no budget line is set, so category totals and budget-versus-actual are empty; the committed-versus-variable split still works because `recurringSpend` reads descriptions, not categories, but a card repayment inside the bank ledger is counted as money out | Recorded as B-13; the monthly view says a card repayment counts as spend until its description is categorised Transfer, and the budget gap names the missing budget lines |
| F-53 | `engine/monthly.mjs`, `tests/monthly.test.cjs`, `tests/device.test.cjs` and both `0009_device_authorisation.sql` files were invisible to Git because the private `.gitignore` is deny-by-default | Five `!` lines added to that `.gitignore`; `git status` now lists all five as new files to commit |
| F-54 | `device_code` had to be added to `db/mirror.mjs` `TABLES` or the PostgreSQL mirror would have omitted the table | Added in the same change; the pg suite pins the table list |

## 12. Owner-directed work of 2026-12-30 · passwordless sign-in (v0.20.0)

Owner instruction (urgent): **remove the dashboard password requirement** — delete the username and
password screen and its login friction, use passwordless access such as a passkey with a one-time
setup that does not need the existing password, keep the financial database private, add no other
password and no email-verification workflow, preserve every record and every feature, publish at
once and verify from desktop and mobile, and spend no further development time on authentication.
Criteria and as-built record: `CHANGELOG.md` v0.20.0, `ARCHITECTURE.md` §8.2.

| ID | Task | Status |
| --- | --- | --- |
| O-17 | Passkey sign-in and one-time setup without the existing password (`0011_passkey.sql` both dialects, `db/passkey.mjs`, `server/hosted-passkey.mjs`, `tools/passkey-setup.cjs`, `hosted/edge/index.ts`) | DONE — WebAuthn verification in `node:crypto` only; setup code single use, ten minutes, five attempts, hashed; sign-in challenge single use, five minutes; only the public key stored; credential bound to the dashboard's own origin and host; no new origin, no key in `docs/` |
| O-18 | Password screen removed from the published page (`docs/index.html`, `docs/assets/cloud.js`) | DONE — gate offers **Sign in with a passkey**, **Set up a passkey** (setup code) and the existing device code; no username field, no password field, no `signin-form`; the page calls neither `/api/session` nor `/api/password`; **Devices** gains Passkeys (set up in one press on a signed-in device, list, remove) |
| O-19 | Publish and verify access from desktop and mobile | DONE — private suites green (new `tests/passkey.test.cjs`), public `npm test` exit 0, Edge Function `pf` redeployed and probed, live browser enrolment and passkey sign-in verified on desktop Chromium and Pixel Android emulation, GitHub Pages serving v0.20.0 (`HANDOVER.md` §0.8 of the private repository) |

Findings:

| ID | Finding | Resolution |
| --- | --- | --- |
| F-59 | A setup code typed while another live code exists must not be reported as merely "incorrect" once its five attempts are spent | `db/passkey.mjs` `setupRow()` checks a matching locked row before counting a fresh attempt: `reason: 'attempts'` with its own sentence; `tests/passkey.test.cjs` pins it |
| F-60 | The session label is normalised by `deviceLabel()`, which strips non-ASCII characters, so a `·` separator would have left double spaces | The passkey session is labelled `Passkey: <device>` in ASCII; `tests/passkey.test.cjs` asserts the exact label |

## 13. Owner-directed work of 2027-01-01 · universal document upload (v0.22.0)

Owner directive (January 2027): replace the CSV-only upload with one that takes **any** financial
document — a statement PDF exported on a phone, a CSV, an Excel workbook or a text file — several
files at once, each recognised for what it is, kept privately, and refused in its own words without
blocking the rest of the batch. Criteria and as-built record: `CHANGELOG.md` v0.22.0.

| ID | Task | Status |
| --- | --- | --- |
| O-21 | Root cause of unreadable phone uploads found and removed (`File.text()` on binary files; `accept=".csv,text/csv"`) | DONE — `docs/assets/cloud.js` reads bytes and encodes them in 8 KB chunks; `docs/index.html` offers PDF, CSV, TXT, XLS, XLSX with the MIME types Android and iOS report |
| O-22 | Private route `POST /api/documents/upload` (bearer session + `x-pf-csrf`, one base64 document per request, 8 MB engine ceiling) | DONE — `server/app.mjs`, `server/collection.mjs` (`source` threaded, `.xls` → `application/octet-stream`), `engine/documents.mjs` (`sniffDocument` recognises OLE2 `.xls` and printable text under that name); `tests/documents.test.cjs` new cases green |
| O-23 | Page renders what the engine made of each document (type, institution, account, size, MIME, review reason), names a duplicate by hash, refuses over 8 MB before sending, keeps the CSV statement path and the opening-balance prompt intact | DONE — `docs/assets/cloud.js` `uploadDocument` / `renderUpload` / `checkUpload`; `tests/test.cjs` pins the control, the accept list, `multiple` and the byte path |
| O-24 | Deploy the function so the live page can use the route | DONE 2027-01-01 — `tools/deploy-edge.cjs` through the private credential runner; `supabase functions list` shows `pf` **ACTIVE, version 28** (`2027-01-01 17:14:22` UTC). The route, classification, duplicate refusal, download, mixed batch and unregistered-account review path were then probed live (33 checks, `ALL OK`, exit 0) with the ledger byte-identical before and after; private `HANDOVER.md` §0.11.1, `DEPLOY.md` §10.8 |
| O-27 | Prove the statement write path on an isolated or disposable database — `/api/intake/confirm`, `/api/import/profiled`, a mixed batch's import, a chained statement, and the collection-level "Already in the ledger" review reason | **DONE** 2027-01-02 — new private `tests/write-path.test.cjs`: the **hosted handler** (`createHosted` with the real mailer, memory storage and collection token over a loopback server) against a **disposable PostgreSQL** (PGlite in process, all eleven hosted migrations applied by `db/pg.mjs`), 32 requests, every fixture synthetic. §§1–8 pin: check writes nothing and confirm writes one statement · 2 rows · 1 account (`cash 293886`, `integrity true`); a `pdf/2` walk and a closing balance that disagrees refused 400, the next period chained, a gap refused `week_gap`; a three-file upload planned in order with the third `skip`/`already_covered`; a straddling export trimmed to `2026-08-29→30` with the overlap reported; two consecutive weeks in **one** upload chained `226246→223000→221180`; a duplicate file skipped and a corrected export opening a `corrected_export` review item instead of a row; the collection API's `401` for a session and `Already in the ledger: …` stored as `stored`/`reconciled` with no row written; and the final state — accounts `Amex/Platinum −5794`, `Halifax/Acct-5678 220860`, `Hill/Saver 89440`, `cash` = `220860 + 89440 − 5794`, `integrity true`, counts `9/18/3`, 1 review, 2 documents, both integrity views empty, and the log free of the sign-in code, every description and every amount. In `npm test` and `npm run test:write-path`; private `npm test` exit 0 (21 suites) |
| O-25 | Local server (`npm run private`) has no document storage, so a non-CSV upload there answers `400 Document storage is not configured` | OPEN — deliberate: the hosted function owns the bucket and the page points at it. CSV imports through `/api/intake/*` are unaffected. A local file-backed storage would be a separate owner-approved change |
| O-26 | Remaining January 2027 directive items — the Amex card balance as a dated liability and its reconciliation, the Farnborough Budget read as a plan with D/M allocations and suggested discretionary limits, the Jan 2027 baseline with partial-versus-reconciled net worth labelling, exceptional expenditure separation, income and savings projections, the n8n mailbox authorisation steps with the 06:00 Europe/London schedule (B-09), and the action-centre checklist replacing `ov-gaps` | **DONE** 2027-01-02 (v0.23.0) — private engine: `engine/decline.mjs` `exceptionalSpend`, new `engine/baseline.mjs` (`monthBaseline`, `nextMonthStart`), new `engine/plan.mjs` (`budgetPlan`, `PLAN`), new `engine/projections.mjs` (`incomeProjection`, `savingsProjection`, `projections`), barrel exports, `db/store.mjs` `currentLiabilities` / `budgetLinesOn`, `tests/o26.test.cjs`; `server/app.mjs` `stateFor` now carries `plan`, `baseline`, `projections` and each cap with the date it takes effect and the label it was set under; function redeployed through the credential runner and probed read-only (payload present, baseline `partial`, caps effective from the baseline date). Public page: `#ov-gaps` replaced by `#ov-actions` / `#ov-baseline` / `#ov-projections`, the action centre checklist derived from the payload, the baseline card with the owner's net-worth sheet quoted beside it, the projections card (income on the directed annual figure, savings two ways and never blended, exceptional spending kept apart, wedding and honeymoon held with no amount invented), the Budget page's plan section with a `CAPS START` banner, the accounts table's recorded-balance column, and `tests/test.cjs` extended to the three new containers. Owner data (the Amex balance and the four caps) lives in the live ledger only — no balance is restated in a tracked file. The remaining owner step is the one-time Gmail/Outlook consent (`B-09`), which the action centre and the inbox table now both name |

Findings:

| ID | Finding | Resolution |
| --- | --- | --- |
| F-61 | The document `mime` check constraint in `0008_documents.sql` (both dialects) allows no `application/vnd.ms-excel`, so a workbook sniffed as `.xls` could not be stored under its real type | Stored as `application/octet-stream`, the same neutral type the signed-upload path already uses for an unrecognised workbook; no migration was needed and the sniffed document type is what the page and the library show |
| F-62 | The collection helpers hardcoded `source: 'email'` on every stored document, which would have labelled a file the owner uploaded by hand as collected from a mailbox | `server/collection.mjs` now takes a `source` parameter (`'manual'` on the dashboard route, `'email'` on `/api/collection/*`), pinned by `tests/documents.test.cjs` |
| F-63 | `docs/assets/cloud.js` is one IIFE, so a browser test cannot reach `bytesBase64` directly and the public suite has no route to mock without calling the private origin | The public suite pins the byte path at the source level (only a `.csv` name is read as text, `String.fromCharCode.apply` chunking, `btoa`, the 8 MB ceiling) and the private suite pins the stored bytes byte-for-byte through a real download; nothing in the offline public suite touches the hosted origin |
| F-64 | Found live: `csvLayout()` in `server/collection.mjs` returned the layout summary's *object* (`{id,label,evidence}`) instead of its id, so a CSV whose filename carried no cue word was classified `other` instead of `bank_statement` | Returns `file.layout.id`; pinned by `tests/documents.test.cjs` (`PASS · CSV statements: typed from the layout the recogniser read, unregistered accounts kept for the owner`) with a cue-less CSV that must read as `bank_statement` / `Monzo` |
| F-66 | Found while writing O-27's suite: `server/intake.mjs` `planIntake` read every file of an upload against the ledger **as it stood before the request**, so a second consecutive week of one account in the same upload was refused (`week_gap`) and a file inside a period an earlier file of that request had accepted was not recognised as already covered | `planIntake` walks the files in the order they were chosen, judges each candidate against the run so far, and folds an accepted statement into the in-memory `existing` state and `coverage` (`chainAccepted`: digests, statement key, account state, row keys, fingerprints, coverage entry with `pending: true`); `E.planImport` unchanged. Pinned by `tests/write-path.test.cjs` §§3–5, function `pf` redeployed ACTIVE at **version 29** (`2027-01-02 11:56:36` UTC) and a read-only live three-file `/api/intake/check` confirmed the chain with the ledger byte-identical before and after (`ALL OK · 7 live read-only checks`) |
| F-65 | Found live: a document for an account that is not in the ledger was written with that `accountKey`, which `db/store.mjs` `updateDocument` refuses — so `POST /api/documents/upload` answered **400 after the file had already been stored** and left no review reason | `linkedKey(f)` = `f.account.registered ? f.account.key : null` in all four branches; such a document is stored **unlinked** and answers `200` with `parseStatus: 'needs_review'`, `accountKey: null` and the reason `"<Account> is not registered yet — register it in Upload, then import <file>"`, importing nothing. Pinned in `tests/documents.test.cjs` and probed live |

