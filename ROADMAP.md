# ROADMAP.md · Milestones, dependencies and acceptance criteria

Milestones are sequential and incremental; each is verifiable and leaves the dashboard working. Status is maintained here and in `TASKS.md` only.

Public page: the shell in `docs/` was rebuilt in v0.4.0 (five reporting periods, charts, accounts panel, category limits, progress tab driven by this table; see `CHANGELOG.md`); v0.11.0 added an in-tab reader for the owner's own exports and v0.12.0 budget limits typed in the tab. **Since v0.13.0 (owner directive 2026-12-28) the published page is the owner's live dashboard**: the synthetic demo and in-tab reader sit in a folded Development section, and the page signs in as `finance-admin` against the Edge Function `pf` (bearer session, one `connect-src` origin) to read and write the owner's private ledger (B-07 resolved; `ARCHITECTURE.md` §8 as built). Both historical sheets and the owner's real bank statement are in the live database; the Amex opening balance is the one missing figure (B-08). The milestone states below are unchanged: the live dashboard is delivered functionality, not milestone acceptance evidence for M4–M10.

| ID | Milestone | Status | Depends on |
| --- | --- | --- | --- |
| M1 | Development harness and baseline validation | **DONE** (2026-12-26) | — |
| M2 | GitHub repository and synthetic dashboard deployment | **DONE** (2026-12-26) | M1 |
| M3 | Private database and authenticated backend | **IN PROGRESS** — hosted and live since 2026-12-27 (Supabase project `ykqwbtfcvvnzfyrvctsc`, Edge Function `pf`, `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/`), local vault mode unchanged; since 2026-12-28 the published page signs in against it as `finance-admin` (v0.13.0) and the owner's real bank statement, both historical sheets and the budget/history state are in the live database; open: the live `pg_dump` restore drill | M2 |
| M4 | Bank statement import and reconciliation engine | PLANNED | M3 |
| M5 | Transaction categorisation and budget engine | PLANNED | M4 |
| M6 | Historical budget and net worth migration | PLANNED | M3, M5 |
| M7 | Dashboard reporting and financial visualisation | PLANNED | M5, M6 |
| M8 | Automated weekly processing | PLANNED | M4, M5, M7 |
| M9 | Executive Assistant integration | PLANNED | M3, M7 |
| M10 | Final security, reliability and operational validation | PLANNED | M2–M9 |
| M11 | Automated financial document collection | **IN PROGRESS** (2026-12-28) — library, collection API, private bucket, n8n workflow and dashboard tabs built, deployed and tested on synthetic files; since v0.22.0 the dashboard also uploads a document by hand in any format (PDF, CSV, XLS, XLSX, TXT) through `POST /api/documents/upload`; open: the owner's one-time inbox authorisations in n8n, activation of the schedule, the first real inbox scan, and the redeploy that puts the upload route live | M3, M7 |
| M12 | Monthly performance and persistent device authorisation | **IN PROGRESS** (2026-12-30) — owner-directed: `engine/monthly.mjs` and the Monthly section on the published dashboard and the private client (v0.18.0), and one-time device authorisation with a Devices section and a device-code form on the sign-in gate (v0.17.0). Done and live; open: the stated net worth for Sep–Dec 2026 (B-11), the autumn statement coverage (B-12, B-08), categorisation and budget lines (B-13), device parity on the private origin, and the Android Chrome multi-file upload run (the CSV-only page path that broke it was replaced in v0.22.0 — any document format now uploads; the function redeploy is outstanding) | M3 |

## M1 · Development harness and baseline validation — DONE

Deliverables: baseline extracted and validated; `AGENTS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `HANDOVER.md`; `.gitignore` extended so the new docs can be tracked.

Acceptance criteria (all met; evidence in `HANDOVER.md` §3):
1. Node 22 confirmed available, and all 12 files of `Personal-Finance-Pages-validated.zip` proven byte-identical to the workspace.
2. `npm ci` and `npx playwright install chromium` succeed.
3. `npm test` prints the full `PASS` line with no skipped assertion.
4. `npm start` serves `http://127.0.0.1:4173/personal-finance/`; the page loads with zero page errors and exactly four same-origin requests.
5. Desktop (1280×900) and mobile (380×850) layouts render with no horizontal overflow; the system map shows both the built and the planned chain.
6. No file added to `docs/`; no real data, secret or credential in the folder; `Finance-migration.md` remains excluded from Git.
7. Documentation set exists and states milestones, dependencies and acceptance criteria for each milestone.
8. No `git init`, remote, push, Pages activation or external connection performed.

## M2 · GitHub repository and synthetic dashboard deployment — DONE

Objective: place the reviewed synthetic shell under version control and publish only `docs/` to GitHub Pages.
Depends on: M1. Closed 2026-12-26: repository `kevincreedycars-debug/personal-finance-dashboard` (public, `main`, no licence), commit `44d406b`, live at `https://kevincreedycars-debug.github.io/personal-finance-dashboard/`. Task records in `TASKS.md` §3, evidence in `HANDOVER.md` §3.

Deliverables: local Git repository with a reviewed initial commit; approved remote; Pages configured from the approved branch with `/docs`; post-publish verification.

Acceptance criteria:
1. Owner confirms repository owner/name, visibility, licence and intended audience; approval recorded in `TASKS.md`.
2. `git init` performed only after approval; the deny-by-default `.gitignore` is proven so `Finance-migration.md`, `Personal-Finance-Pages.zip`, `node_modules/` and any CSV stay untracked.
3. `git status --porcelain` lists only allowlisted files, and the commit is reviewed file-by-file for real data before it is created.
4. `npm test` passes on the committed tree.
5. Pages serves `/docs` only: `index.html`, `assets/app.js`, `assets/local.js`, `assets/site.css`, `.nojekyll` reachable; `README.md`, `tests/`, `package.json` return 404 on the deployed URL.
6. Deployed page opened signed out: system map and synthetic import work, only same-origin resources load, no page errors.
7. Rollback documented: revert to the last reviewed commit, or disable Pages if exposure is suspected.

## M3 · Private database and authenticated backend

Objective: move the working ledger to an owner-only private origin with server-side validation.
Depends on: M2. Blocked on: owner selection of provider, runtime and database engine (B-03). Recommendation in `ARCHITECTURE.md` §5.1, prepared task list in `TASKS.md` §4.

Acceptance criteria: separate protected origin for private UI and API; owner-allowlist sign-in with secure HttpOnly SameSite sessions; every read and write ownership-checked; cross-owner denial, CSRF protection and logout covered by tests; unique statement and row keys enforced in the database with integer pennies only; `ledger.push` replaced by a database transaction; secrets held in a secret manager; encrypted storage plus a tested restore; no raw rows in logs; the public demo shell stays separate and public-safe.

Local build evidence (2026-12-26, synthetic data only; nothing hosted):

| Criterion | State | Evidence |
| --- | --- | --- |
| Separate protected origin for private UI and API | MET locally | `server/app.mjs` + `private/`; `/api/*` returns 401 and `/` returns 302 → `/sign-in` when anonymous (`tests/private.test.cjs`) |
| Owner-allowlist sign-in, secure HttpOnly SameSite sessions | MET locally | `db/auth.mjs`; cookie asserted `__Host-pf_session`, `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`; single-use hashed codes, 10-minute expiry, 5 attempts |
| Every read and write ownership-checked | MET | `owner_id` on every owned row plus composite foreign keys; second-owner session sees zero rows and cannot touch a foreign row key |
| Cross-owner denial, CSRF, logout covered by tests | MET | `tests/m3.test.cjs` and `tests/private.test.cjs`; missing or wrong `x-pf-csrf` → 403 before any write; logout clears the cookie and the token is refused immediately |
| Unique statement and row keys in the database, integer pennies only | MET | Partial unique indexes and `CHECK` constraints in `db/migrations/sqlite/`; `STRICT` tables reject non-integer money |
| `ledger.push` replaced by a database transaction | MET locally | `db/store.mjs` import path in one transaction, staged all-or-nothing by `engine/stage.mjs` |
| Secrets in a secret manager | MET (hosted) | The hosted function reads the service-role connection from the platform's own `SUPABASE_DB_URL` and the owner allowlist from the `PF_OWNER_EMAILS` function secret — never from a file, a repository or the browser; the local launcher still reads `PF_OWNER_EMAILS` from the environment and prints a code only on loopback |
| Encrypted storage plus a tested restore | MET (hosted; live drill open) | The hosted database is Supabase PostgreSQL with row level security on every domain table and encryption at rest; the JSON backup restores to the same figures and keeps unknown openings unknown (`tests/hosted.test.cjs`), tampered input is refused (`db/backup.mjs`), and the local vault encrypts at rest (AES-256-GCM, scrypt). The `pg_dump`/restore rehearsal against the live project is still open |
| No raw rows in logs | MET | Log lines are method, path and status only, asserted by `tests/private.test.cjs` |
| Public demo shell separate and public-safe | MET | `docs/` carries only synthetic demo code (v0.4.0, see `CHANGELOG.md`); no private file, statement or real figure is reachable from it; `tests/serve.cjs` still asserts exactly the seven expected entries (`.nojekyll`, `index.html`, `assets/`, `assets/app.js`, `assets/cloud.js`, `assets/local.js`, `assets/site.css`) and `npm test` asserts five same-origin requests, the one-origin `connect-src` and zero page errors while signed out |

Hosted 2026-12-27 (B-03 cleared): the owner's Supabase project `ykqwbtfcvvnzfyrvctsc` holds the five hosted migrations and the Edge Function `pf`, which serves the private dashboard at `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/` behind Supabase Auth (emailed one-time code); the service-role connection stays inside the function and the owner allowlist is a function secret. Verified live, synthetic data only: sign-in and session issue, CSRF refusal, logout, anonymous denial, account registration, both recognised layouts, a preview that writes nothing, a repeat import refused, integrity and coverage, and the JSON backup; the synthetic rows were then purged and the append-only triggers re-enabled, so the production ledger is empty (`CHANGELOG.md` v0.8.0). Remaining for M3 closure: the live `pg` checks and the `pg_dump` half of the restore drill, and confirming that Supabase Auth really emails the sign-in code. The hosted runtime was built and tested first, and the deployed function is that same code: `tests/hosted.test.cjs` drives the unchanged engine, store and routes over a real PostgreSQL (the five hosted migrations, RLS, emailed sign-in, an upload over the routes, superseding writes, a second instance reading the same rows, a backup restoring to the same figures, a failed commit writing nothing). Design: `SUPABASE.md`; runbook: `DEPLOY.md` — both in the private repository. Since 2026-12-28 (v0.13.0, B-07 resolved) the public page itself is the owner's dashboard: it signs in with the `finance-admin` username and a Supabase Auth password, presents the session as a bearer token, and the function answers with CORS for the Pages origin only; `ARCHITECTURE.md` §8 is the as-built record. The function's own pages and the local vault stay as fallbacks.

Repository split (recorded 2026-12-26 with v0.4.0): the local M3 stack — `server/`, `db/`, `engine/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs`, `SUPABASE.md` — now lives in its own local repository, `d:\Personal Finance Private` (single commit `3ee637c`, clean tree, no remote), and the public `.gitignore` allowlists no private path. `AGENTS.md` §7 states the split: private code, data and configuration never enter this repository, and `docs/` stays synthetic. The M3 evidence rows in `HANDOVER.md` §3 were produced before the split; `npm run test:core` in the private repository re-runs the two suites behind them and passes. M3 stayed IN PROGRESS until B-03 was answered; that was answered on 2026-12-27 and the hosted function is live (`CHANGELOG.md` v0.8.0), so what remains is the live restore drill and the first real export. Nothing in the public `docs/` surface depends on the private code.

## M4 · Bank statement import and reconciliation engine

Objective: deterministic adapters per approved export, replacing the mock-only parser.
Depends on: M3. Blocked on: owner supplying approved redacted exports with opening and closing balances, and confirming banks, currencies and account ownership.

Acceptance criteria: one versioned adapter per confirmed layout built on a quoted-CSV reader; identical normalised output shape; file digest, account UUID, period end and revision history recorded; accounts verified against the owner-controlled registry; tests for missing dates, corrected exports, sign conventions and overlapping weeks; unmatched transfers, duplicate fingerprints, refunds and ambiguous rows queued for manual resolution; never deduplicate on date and amount alone; a second identical import adds zero rows with no manual cleanup; import is reversible.

Local state (2026-12-26, private repository, synthetic fixtures only): the engine half is built — a quoted-CSV reader, versioned adapters, statement revisions with supersede/withdraw, digest and revision history, and `tests/m4.test.cjs` passing (`PASS · m4 quoted CSV, adapters, reconciliation, import planning, corrections, withdrawal, backup`). The milestone stays **PLANNED** because the criterion is one adapter per *confirmed* layout: no approved redacted export exists yet (B-04), so nothing here has been checked against a real statement shape.

Local state (2026-12-27, private repository, synthetic fixtures only): the path the owner will actually use is in place — a declared `csv/2` layout that reads any registered account's export over any date range with a running-balance walk, `draftCsvProfile` proposing a profile from the file and naming every decision in `notes` (refusing anything ambiguous), `invertAmount` and `filterColumn` for card and multi-account exports, `unmatchedTransfers` naming a Transfer row with no equal and opposite counterpart, the owner-controlled account registry with coverage, a review queue, and a page-level draft → preview → import flow whose preview writes nothing. `tests/real-adapters.test.cjs` covers all of it (ten sections over synthetic fixtures, including the HTTP routes).

Local state (2026-12-27, v0.6.0, private repository, synthetic fixtures only): the two layouts the owner receives are recognised from their shape — `AMEX/CSV` (one Amount column, the file names American Express, positive figures read as spending unless the file carries a minus) and `BANK/CSV` (separate debit, credit and running balance columns) — with the evidence that named each layout and the reader's verdict in `reads`, plus an automatic header-row finder for a preamble; a file no layout claims is still drafted and labelled unnamed. The upload experience is complete: register an account (its opening balance optional — unknown, never zero), recognise or hand-declare a profile, preview (transfer hints, unmatched transfers, rows for other accounts), confirm and import, learn a rule (a `Transfer` rule moves either side of a card repayment so the same money is never counted as spending and as income), record a manual balance where an export carries no balance, and read coverage that names every account that is behind or unknown. `tests/upload-flow.test.cjs` and `tests/local-mode.test.cjs` pin all of it over synthetic files, and the whole path was driven through the real page in local (vault) mode with no page errors (v0.6.0 `CHANGELOG.md`). The milestone still stays **PLANNED**: every file read so far is synthetic, so the first real export (B-04) is the one confirmation that cannot be simulated.

## M5 · Transaction categorisation and budget engine

Objective: deterministic rules, budget-versus-actual and full period reporting on the private ledger.
Depends on: M4.

Acceptance criteria: ordered, deterministic rule set with no LLM and no network; exact-match rules with explicit precedence plus a review queue; budgets stored as integer pennies with cadence and effective date; weekly-only lines converted once by `52/12` and rounded to pennies; budget versus actual per category and per period; WTD, MTD, rolling 30-day and lifetime reporting with Monday-start weeks; rule changes recorded as append-only revisions with reversal; regression tests for every calculation and period boundary; totals reconcile to component lines (a subtotal is never added to its components).

Local state (2026-12-26, private repository, synthetic fixtures only): `tests/m5.test.cjs` passes its four sections — periods, learned rules, owner categories, budget lines and budget versus actual — on the same golden figures as the public fixture (`tests/reference.json`), including the `52/12` weekly conversion held by a `CHECK` constraint. The milestone stays **PLANNED** because it depends on M4, whose confirmed-layout criterion waits on B-04.

## M6 · Historical budget and net worth migration

Objective: import historical budgets and weekly/monthly net worth snapshots from the owner's workbooks, read-only.
Depends on: M3, M5. Blocked on: owner confirming the applicable budget tab, personal share, date locale, debt sign convention and one agreed cut-over week boundary.

Acceptance criteria: mapping previewed on the latest complete week and month in a private staging area; every row traceable by source, tab, period and line or account; weekly snapshots mapped to dated controls (cash assets, liabilities tracked separately, net worth as control total), monthly figures kept as independent controls, cumulative gain excluded and snapshots never imported as transactions; debt never subtracted twice; opening plus cash movements reconcile to statement closings; net worth closing minus opening compared with the recorded change and residuals reported for review; duplicate-free on re-run; rollback tested; original workbooks untouched and authoritative; mapping explicitly approved before cut-over.

## M7 · Dashboard reporting and financial visualisation

Objective: owner-facing reporting on private data, replacing the demo's browser-only views.
Depends on: M5, M6.

Acceptance criteria: overview for WTD, MTD, rolling 30 days and lifetime; weekly and monthly net worth trend with debt carried forward until the next update; budget versus actual with variance and remaining/over states; outstanding debt per liability with totals; income versus expenditure analysis; category drill-down to transactions; empty and partial-period states shown honestly; the chart regression assertions inherited from v0.1.1 (in-viewBox points, full horizontal coverage, non-constant series) retained and extended to cover weekly and monthly net worth; responsive at 380 px and 1280 px with no horizontal overflow.

## M8 · Automated weekly processing

Objective: scheduled, deterministic weekly cycle with no manual arithmetic.
Depends on: M4, M5, M7.

Acceptance criteria: documented weekly procedure (owner imports statements, engine reconciles, categorises, snapshots debt and closes the week); idempotent re-runs at a given week boundary; any failure halts the whole batch with a precise reason and never produces a silent partial import; run log retained without raw transactional rows; no LLM or unpinned service in the path.

## M9 · Executive Assistant integration

Objective: a controlled, least-privilege boundary.
Depends on: M3, M7. Blocked on: separate owner authorisation and an approved non-sensitive allowlist.

Acceptance criteria: connection disconnected by default; any feed limited to explicitly approved non-sensitive fields with no account numbers, transaction detail, balances or credentials; access authenticated and logged; owner can revoke access; tests assert no financial record can cross the boundary without approval.

## M10 · Final security, reliability and operational validation

Objective: prove the system is safe and operable before it becomes the source of truth.
Depends on: M2–M9.

Acceptance criteria: threat model reviewed; authentication, cross-owner denial, CSRF, session expiry and logout verified; secrets absent from Git history and logs; restore from encrypted backup tested end to end; regression suite green including all earlier milestone assertions; runbook covering weekly operation, failure modes, rollback and incident suspension; documentation refreshed; owner sign-off recorded in `TASKS.md`.

## M11 · Automated financial document collection

Objective: collect statements, payslips, invoices and other financial documents from the owner's approved inboxes through n8n, keep every original once in a private library, import what the engine supports without duplication, and show document coverage and missing information on the dashboard.
Depends on: M3, M7. Existing infrastructure only: Supabase project `ykqwbtfcvvnzfyrvctsc` (database and Storage) and the owner's n8n cloud workspace `https://silver17.app.n8n.cloud`. Design and as-built record: `ARCHITECTURE.md` §9. Tasks and blockers: `TASKS.md` §11.

Acceptance criteria:
1. The private financial document library exists: private bucket, registry rows with document type, institution, account, source mailbox and message, original filename, SHA-256, statement period, received/collected/processed dates, parse and reconciliation status, private storage reference and personal/household/business classification; owner-only access proven (anonymous read/write refused).
2. The email collection workflow is built and validated: `hosted/n8n/finance-document-collector.json` imported inactive, contract pinned by `tests/n8n.test.cjs`, function side exercised end to end by `tests/documents.test.cjs` over synthetic files.
3. Authorised inboxes can be scanned: the owner authorises Gmail / Outlook / IMAP read-only credentials in n8n and activates the schedule; the mailbox register in the dashboard maps keys to those credentials (blocker B-09 until done).
4. Financial attachments are securely stored: content-addressed objects, macros and archives refused before storage, duplicate objects removed.
5. Supported statements import without duplication: CSV statements auto-import only into a registered account with a clean engine check; document, statement and transaction level deduplication proven in tests; uncertain matches, missing openings and unsupported formats get a named review reason instead.
6. Every imported record traces to its source: document ↔ statement key ↔ ledger rows, payslip ↔ document ↔ matched bank credit, document ↔ source occurrences.
7. The dashboard shows coverage and missing information: Financial Documents (library, filters, downloads, Account coverage, Inbox connections), Income & Payslips, Business Finances (Under Construction), Subscriptions with projected year and trailing twelve months.
8. Unauthenticated visitors cannot access records or documents: collection routes 401 without the collection token, owner routes 401 without a session, bucket anonymous read 400, anonymous list empty.
9. Existing dashboard functionality continues working: private suites and the public suite green; live signed-in `/api/state` unchanged in every earlier field.

## M12 · Monthly performance and persistent device authorisation

Objective (owner instruction, 2026-12-30): answer "how did each month actually go?" from the owner's own ledger — money in, money out, what was saved, what is committed, and what the owner's net-worth sheet states beside the bank — with the newest month as the baseline, and stop asking the owner for a sign-in code again on a device they have already authorised.
Depends on: M3 (the hosted runtime). As built: `CHANGELOG.md` v0.17.0 and v0.18.0; tasks and findings: `TASKS.md` §10.

Acceptance criteria:
1. One row per calendar month from the engine, integer pennies, transfers excluded, an empty ledger returning nulls rather than zeros, pinned by a synthetic suite in the private repository (`tests/monthly.test.cjs`) and exercised on the live function.
2. Money in split into repeating and one-off credits, money out into committed and variable, savings rate as a whole percent, the largest debits per month and the biggest description-level movers against the month before — computed in the function, formatted by the page, never computed in the browser.
3. The newest month is the baseline, carries `partial` when its statements stop before month end, and is never annualised.
4. Where the owner's sheet states a month, the stated change sits beside the bank's own net and any difference is named unreconciled; where the sheet is silent the month says so and a gap is raised. No figure is estimated.
5. A device authorised once stays signed in: a single-use, ten-minute, eight-character code shown on a signed-in device, redeemed for a long-lived authorisation (idle 90 days, dead at 365 days), revocable per device, capped at twelve, never stored in clear; a device-code form on the sign-in gate and a Devices section listing every authorisation.
6. The page's network boundary is unchanged: one `connect-src` origin, bearer session only, no key, token or credential in `docs/`, and no real figure, balance, counterparty name or statement record in any tracked file.
7. Both suites green; the function redeployed and the live signed-in `/api/state` carrying `monthly` and the device routes.

Open: B-11 (stated net worth for Sep–Dec 2026), B-12 and B-08 (autumn statement coverage), B-13 (categorisation and budget lines), device parity on the private origin, and the Android Chrome multi-file upload run.

## O-26 · January 2027 owner directives — DONE (v0.23.0, 2027-01-02)

Objective (owner directives, January 2027): read the ledger as a position at a date, read the Farnborough
Budget sheet as a plan, project income and saving from the figures the owner has actually stated, keep
exceptional spending apart, and replace the paragraph of gaps on the Overview with a checklist of what
still cannot be stated and what would close it. As built: `CHANGELOG.md` v0.23.0, `ARCHITECTURE.md` §8.4,
`TASKS.md` §10 O-26.

Acceptance criteria:
1. The card balance the owner recorded by hand is a dated liability at the baseline date, visible in the
   accounts table with the date it was recorded, and never presented as a statement.
2. The budget sheet is read as a plan — daily and monthly allocations, shared bills, caps each carrying the
   date it takes effect and the label it was set under, plan totals and the gap against income before and
   after saving — and a category with no line in the sheet is named as having no cap, never given a zero
   limit.
3. The month's opening baseline states assets, amount owed and net worth with a status of `reconciled`
   only when every account is stated on that date, otherwise `partial` with each account's uncovered days;
   the owner's own net-worth sheet is quoted beside it and any difference is named `unreconciled`.
4. Income is projected on the annual figure the owner directed with the sheet's own stated income beside
   it and the difference named; saving is projected two ways and the two are never blended; a wedding or
   honeymoon is held apart with no amount invented for it.
5. Exceptional and one-off months are separated from the ordinary run rate, with the share of the window
   they account for.
6. The Overview carries an **action centre** checklist (`#ov-actions`) in place of `#ov-gaps`, with the
   baseline and projection cards beside it; every open line names the smallest action that would close it
   and no open gap is ever ticked.
7. The page's network boundary is unchanged: one `connect-src` origin, bearer session plus `x-pf-csrf`, no
   key or credential in `docs/`, and no owner balance, cap or statement figure restated in any tracked
   file. Both suites green; the function redeployed and the live `/api/state` carrying `plan`, `baseline`
   and `projections`.

Open: B-09 — the owner's one-time Gmail / Outlook consent, which no code can take. Evidence: public
`npm test` PASS (the three containers asserted present, `#ov-gaps` asserted gone); private `npm test`
exit 0 including `tests/o26.test.cjs`; a read-only live `/api/state` read confirming the three new payload
blocks and the cap dates; an offline probe of the published page against that payload rendered every new
block with `ERRORS: none`.

