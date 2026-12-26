# ROADMAP.md · Milestones, dependencies and acceptance criteria

Milestones are sequential and incremental; each is verifiable and leaves the dashboard working. Status is maintained here and in `TASKS.md` only.

| ID | Milestone | Status | Depends on |
| --- | --- | --- | --- |
| M1 | Development harness and baseline validation | **DONE** (2026-12-26) | — |
| M2 | GitHub repository and synthetic dashboard deployment | **DONE** (2026-12-26) | M1 |
| M3 | Private database and authenticated backend | PREPARED (blocked on B-03) | M2 |
| M4 | Bank statement import and reconciliation engine | PLANNED | M3 |
| M5 | Transaction categorisation and budget engine | PLANNED | M4 |
| M6 | Historical budget and net worth migration | PLANNED | M3, M5 |
| M7 | Dashboard reporting and financial visualisation | PLANNED | M5, M6 |
| M8 | Automated weekly processing | PLANNED | M4, M5, M7 |
| M9 | Executive Assistant integration | PLANNED | M3, M7 |
| M10 | Final security, reliability and operational validation | PLANNED | M2–M9 |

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

## M4 · Bank statement import and reconciliation engine

Objective: deterministic adapters per approved export, replacing the mock-only parser.
Depends on: M3. Blocked on: owner supplying approved redacted exports with opening and closing balances, and confirming banks, currencies and account ownership.

Acceptance criteria: one versioned adapter per confirmed layout built on a quoted-CSV reader; identical normalised output shape; file digest, account UUID, period end and revision history recorded; accounts verified against the owner-controlled registry; tests for missing dates, corrected exports, sign conventions and overlapping weeks; unmatched transfers, duplicate fingerprints, refunds and ambiguous rows queued for manual resolution; never deduplicate on date and amount alone; a second identical import adds zero rows with no manual cleanup; import is reversible.

## M5 · Transaction categorisation and budget engine

Objective: deterministic rules, budget-versus-actual and full period reporting on the private ledger.
Depends on: M4.

Acceptance criteria: ordered, deterministic rule set with no LLM and no network; exact-match rules with explicit precedence plus a review queue; budgets stored as integer pennies with cadence and effective date; weekly-only lines converted once by `52/12` and rounded to pennies; budget versus actual per category and per period; WTD, MTD, rolling 30-day and lifetime reporting with Monday-start weeks; rule changes recorded as append-only revisions with reversal; regression tests for every calculation and period boundary; totals reconcile to component lines (a subtotal is never added to its components).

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
