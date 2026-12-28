# ARCHITECTURE.md · System architecture, components and integrations

Status legend: **BUILT** (validated in the prototype), **IN PROGRESS**, **PLANNED**, **BLOCKED**, **DISCONNECTED**.

## 1. Current architecture (public demo, v0.4.0)

```
Owner workstation                         Browser (single origin, loopback or Pages)
  synthetic CSV export  ──select 2 files──▶  docs/assets/app.js   parse() → stage()
                                             docs/assets/local.js snapshot()/save()/restore()
                                                        │
                                                        ▼
                                             localStorage  pf-demo-v2:<path>
                                                        │
                                                        ▼
                                             draw() → overview, accounts, wealth, charts,
                                                      budget, review, reconciliation,
                                                      progress, ledger, history

ROADMAP.md · TASKS.md · CHANGELOG.md ──npm run register──▶ tools/register.cjs
                                                             │ embeds one JSON object
                                                             ▼
                                                   REGISTER in docs/assets/app.js ──▶ #progress tab
                                                   (tests/test.cjs fails on drift)
```

Locations: every row except the six M3 backend rows (`engine/`, `db/`, `server/`, `private/`, hosted migrations) lives in this repository. Those rows live in the private repository `d:\Personal Finance Private`, which has its own Git history and no remote; nothing there may enter this repository.

| Component | File | Status | Responsibility |
| --- | --- | --- | --- |
| Static entry point | `docs/index.html` | BUILT | Markup, CSP meta, system map, section navigation, panels `#overview`, `#accounts`, `#wealth`, `#charts`, `#import`, `#budget`, `#progress`, `#data` |
| Presentation | `docs/assets/site.css` | BUILT | Layout, responsive flex, flow diagram, v0.4.0 navigation, tiles, tables, tags and bars |
| Parser + reporting engine | `docs/assets/app.js` | BUILT | `parse`, `stage`, `stats`, `PERIODS`/`periodStart`, `series`/`netOn`, `bucketize`, `line`/`bars`, `renderOverview`, `renderAccounts`, `renderBudget`, `renderProgress`, `draw`, `sample` |
| Persistence + wealth engine | `docs/assets/local.js` | BUILT | `snapshot`, `save`, `restore`, `resetDemo`, `init`, `trend`, `debtAt`, category `limits` |
| Progress register | `tools/register.cjs` | BUILT (v0.4.0) | Reads `ROADMAP.md`, `TASKS.md` and `CHANGELOG.md`; embeds one JSON object in `docs/assets/app.js`; `npm run register`; drift fails `npm test` |
| Regression suite | `tests/test.cjs` | BUILT | End-to-end Playwright checks, including register equality with the documents |
| Static server + doc guard | `tests/serve.cjs` | BUILT | Serves `/personal-finance/`, asserts exact `docs/` file list, rejects symlinks |
| Git repository | `.git` (branch `main`) | BUILT (M2) | Version control; deny-by-default ignore; remote `kevincreedycars-debug/personal-finance-dashboard` (public) |
| GitHub Pages | — | BUILT (M2) | Serves `docs/` only from `main` + `/docs`; HTTPS enforced; live at `https://kevincreedycars-debug.github.io/personal-finance-dashboard/` |
| Shared deterministic engine | `engine/*.mjs` | BUILT (M3) | `money`, `dates`, `model`, `parse`, `stage`, `report`, `trend`, `digest`, `reconcile`, `demo`, `index`; imported by the private service and pinned to the browser shell's golden figures (`475500`, `41500`, `owed_pennies 46000`) by the private `tests/m3.test.cjs` |
| Private database | `db/open.mjs`, `db/store.mjs`, `db/migrations/sqlite/` | BUILT locally (M3) | 14 domain tables, composite owner-scoped foreign keys, 11 append-only triggers, 2 integrity views, integer pennies |
| Private auth | `db/auth.mjs` | BUILT locally (M3) | Owner allowlist, single-use hashed sign-in codes, sessions, CSRF tokens |
| Private backup/restore | `db/backup.mjs` | BUILT locally (M3) | Owner-scoped JSON backup with SHA-256 and per-table counts; integrity-checked restore |
| Private origin | `server/app.mjs`, `server/start.mjs`, `private/` | BUILT locally (M3) | Strict headers, session gate, CSRF on every write, redacted logging, sign-in and ledger UI |
| Hosted Postgres + RLS | `db/migrations/supabase/` | LIVE (2026-12-27) | Same schema for PostgreSQL 15+ with row level security, applied by the service on first start; the hosted runtime (`db/mirror.mjs`, `server/hosted.mjs`, `server/hosted-start.mjs`, `api/handler.mjs`, `server/mail.mjs`) runs the unchanged engine, store and routes over it; see `SUPABASE.md` and `DEPLOY.md` |
| Hosted private backend | `hosted/edge/index.ts`, `tools/deploy-edge.cjs` (private repository) | LIVE (2026-12-27) | Supabase Edge Function `pf` at `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/`: the same engine, store, routes and pages, Supabase Auth (emailed one-time code) as the sign-in authority, SQLite in the mirror supplied by `sql.js` WebAssembly, page files and migrations bundled at deploy time; the production ledger is empty |
| Synthetic bank exporters | app `sample()` | BUILT | River (signed) and Hill (debit/credit) layouts, structure validation only |

## 2. Deterministic engine contracts (as built)

### 2.1 Statement input format (restricted, synthetic only)

Meta line: `MOCK,<bank>,<account>,<currency>,<from>,<to>,<opening>,<closing>` where `bank ∈ {River, Hill}`, account is `Daily` (River) or `Saver` (Hill), currency `GBP`, ISO dates, integer pennies.

Columns: River `date,id,description,amount` (signed GBP); Hill `id,date,description,debit,credit` (exactly one positive side).

### 2.2 Keys and identifiers

- Statement key: `bank/account/from` — one Monday-start week per bank.
- Row id: `bank/account/<source id>`, unique across the ledger.
- Week rule: `from = last closing date + 1 day`; `to = from + 6 days`; weeks run Monday–Sunday.

### 2.3 Validation (all-or-nothing: `parse()` then `stage()`)

Header, account, currency and column checks; duplicate statement key; expected week beginning; opening balance equals previous closing; malformed rows, repeated IDs, dates outside the week; Hill single-sided amounts; GBP format `^-?\d{1,8}\.\d{2}$`, non-zero; closing balance equals opening plus rows. `stage()` requires one statement from each bank and a matched transfer pair (one equal, opposite, same-day `MOVE` on both sides).

Baseline with no statements: River £900.00, Hill £2,500.00. The demo's first week begins 2026-05-25 after the fixed opening Sunday 2026-05-24.

### 2.4 Classification (deterministic, no LLM)

`MOVE` → `Transfer`; amount > 0 → `Income`; `Market` → `Groceries`, `Rail` → `Travel`, `Rent` → `Home`, `Cafe` → `Dining`; everything else → `Review`. Categories: `Review, Groceries, Travel, Home, Dining, Other`. Learned rules are an exact, case-sensitive description map applied to all matching debits except transfers.

### 2.5 Reporting semantics

- Periods relative to closing date `t`: WTD `t-6 … t` (Monday start), MTD `YYYY-MM-01 … t`, rolling 30 days `t-29 … t`, year to date `YYYY-01-01 … t`, lifetime `ledger[0].from … t`. The demo offers all five; the private criteria name four of them and lifetime.
- Income = sum of positive non-transfer rows; spending = sum of negative non-transfer rows; savings = income − spending.
- Weekly comparison uses full Monday–Sunday windows; category impact = prior spend − current spend; positive income movement increases savings.
- Monthly cap applies to all external debits inside the MTD window and is independent of the selected period.
- Net wealth = both cash balances − last known aggregate debt. Debt snapshots are dated at each Sunday close and carry forward, and the earliest known snapshot (`debtAt`) carries back to earlier days, so the lifetime series starts 2026-05-25 rather than at an empty value; daily cash is reconstructed backwards from closing balances. The trend polyline is normalised by the value span (`90/span`) so every point stays inside the `0 0 640 110` viewBox, and `tests/test.cjs` asserts that for all five periods, plus the same bounds for every chart shape in `#charts`.
- Category budgets are monthly integer pennies held in `limits`; the overall monthly cap (`budget`) remains independent of both the selected period and the category limits. Budget versus actual compares month-to-date spending against the limit in the same month, and shows the previous month's actual spend beside it.
- Not modelled: investments, refunds, pending transactions, credit cards as accounts, partial weeks, property value, interest accrual, principal split.

### 2.6 Persistence

Snapshot `version: 2` → `{version, batches, budget, rules, debts, limits}` written to `localStorage['pf-demo-v2:' + pathname]`. `restore()` replays and re-validates every batch before replacing the ledger, validates `limits` as known categories with positive integer pennies, and rolls the ledger and limits back on failure. Limits: 520 batches, 100 KB per CSV, 12 MB backup. Saving pauses when storage is unavailable or changed in another tab.

## 3. Trust boundaries

- Pages serves **code only**. Every browser value is synthetic. Storage is unencrypted and readable by other scripts on the same origin; paths are not security boundaries.
- The published page reads and processes the owner's own statement exports **inside the browser only** (`docs/assets/local.js`, v0.11.0; budget comparison v0.12.0): rows, rules and limits live in the tab's memory and are forgotten on reload or **Clear this tab**. Nothing is written to browser storage, nothing is sent anywhere, and no real record or credential lives in the repository — that is the owner-approved boundary (wording in `AGENTS.md` §3 rule 1).
- CSP: `default-src 'none'; style-src 'self'; script-src 'self'; form-action 'none'; base-uri 'none'`. No network egress, no login, no analytics, no sync.
- Real use requires a separate protected origin for private UI and API, an owner allowlist, secure HttpOnly SameSite sessions, per-request ownership checks, CSRF protection and verified logout.
- Financial content never crosses into the Executive Assistant boundary unless private access is verified and disclosure is explicitly authorised.

## 4. Target architecture (M2–M10)

```
GitHub repo (code and docs only, deny-by-default ignore)
   └─ GitHub Pages  ->  /docs synthetic shell                 [public, no data, LIVE since 2026-12-26]
Private backend (separate origin, authenticated)
   ├─ import service      -> deterministic bank adapters -> reconciliation
   ├─ rules engine        -> deterministic categorisation and budgets
   ├─ calculation engine  -> WTD/MTD/30d/lifetime, net worth, budget vs actual
   └─ protected database  -> append-only ledger, revisions, encrypted backups
Executive Assistant  <-- DISCONNECTED; approved public-safe text only
```

### 4.1 Planned contracts

- **Bank adapters:** one versioned parser per export, proper quoted-CSV reader, producing the existing `{account, statement, rows}` shape. Add file digest, immutable account UUID, period end and revision history. Queue missing IDs, overlaps, duplicate fingerprints, refunds and uncertain transfers for manual resolution; never deduplicate on date and amount alone.
- **Database:** unique statement and row keys per owner, integer pennies, statement foreign keys, account-level locking, append-only review and budget revisions, encrypted storage and backups, secrets isolated from code.
- **Record separation:** personal and business entities isolated; owner draws paired so turnover is never double-counted.
- **Historical migration:** House Budget and Organiser NW workbooks stay authoritative and read-only; imports are previewed, dry-run, idempotent and reversible. No snapshots imported as transactions (details in the private `Finance-migration.md`, which is never committed).

## 5. Open architecture decisions

1. Backend language and hosting provider for the private service — recommended in §5.1 (option A).
2. Database engine and encryption-at-rest / key-management approach — recommended in §5.1 (managed Postgres).
3. Whether Google Sheets stays a system of record or becomes an export target only — recommended: export target only; the private ledger becomes authoritative for transactions.
4. Account ownership registry format covering personal, business and shared accounts.
5. Session strategy and storage of the owner allowlist — recommended in §5.1.
6. History/audit presentation for revisions and manual resolutions.

### 5.1 Recommended private backend for M3 (option A chosen by the owner 2026-12-27; accounts still to create)

**Chosen — option A: one owner-only Node 22 service on a separate private origin, with managed Postgres (Supabase), and one-time codes emailed to the allowlisted owner address.** Implemented in the private repository as `db/mirror.mjs`, `server/hosted.mjs`, `server/hosted-start.mjs` (`npm start`) or `api/handler.mjs` on Vercel, `server/mail.mjs`, and `tests/hosted.test.cjs` (nine sections against a real PostgreSQL). One request loads the owner's rows into a throwaway in-memory copy of the same schema inside one transaction that holds an advisory lock, runs the unchanged synchronous store, writes the changed rows back and releases the reply only after the commit — so there is one implementation of every rule, not two. What is left is the owner's own accounts, keys and region: `DEPLOY.md` §2–§3 in the private repository.

**Original recommendation text, kept for the record —**

| Concern | Choice | Why |
| --- | --- | --- |
| Hosting | Fly.io (or Render), single small machine, EU region, platform TLS + HSTS | Cheap, database never exposed publicly, one deployable, and a different origin from the Pages demo |
| Runtime | Node 22 LTS + Fastify | Same runtime as today; the deterministic engine is shared, not reimplemented |
| Code sharing | Extract `parse`, `stage`, `stats`, `trend` into `engine/` ES modules imported by both the public shell and the private service (M3-P3) | One implementation of every rule; the public shell keeps its CSP and synthetic-only data |
| Database | Managed Postgres 16 (Neon or Fly Postgres): encryption at rest, point-in-time recovery, cheap snapshots | Unique keys, foreign keys, transactions and restore drills without hand-rolled file backups. SQLite on a single volume is the fallback if one box is preferred |
| Data model | `owner`, `account`, `statement`, `transaction`, `category_rule`, `budget_line`, `revision`, `debt_snapshot`, `session`; money is `BIGINT` pennies with `CHECK` constraints; unique statement keys and `(account_id, source_id)` per owner; revisions append-only | Carries the prototype's keys and all-or-nothing boundary into the database, where the browser cannot bypass them |
| Auth | One owner row seeded by CLI; WebAuthn passkey preferred, email magic link as fallback; session table; `__Host-` cookie with HttpOnly, Secure, SameSite=Strict; 12 h idle / 7 d absolute; double-submit CSRF token | Owner allowlist with no user-management surface and no password store |
| Secrets | Host secret manager (Fly secrets / Doppler); no secret in Git or a committed `.env` | Matches `AGENTS.md` rule 1 |
| Network | HTTPS ingress only; no outbound calls except an optional transactional mail provider; CSP with `connect-src 'self'` | Keeps the prototype's no-egress property |
| Backups | Nightly `pg_dump` encrypted client-side to private object storage, 30-day retention, restore drill each milestone | Tested restore is an M3 acceptance criterion |
| Logging | Request and outcome level only; no amounts, descriptions, account numbers or raw rows | Keeps raw data out of logs |

**Alternative — option B: Cloudflare Workers + D1 + Zero Trust Access.** Lowest cost and nothing to patch; Access provides the owner-email allowlist with passkey/OTP. Trade-offs: the engine must stay Worker-compatible, per-request CPU limits, D1 is single-writer with 30-day Time Travel backups, and data lives in Cloudflare's SQLite dialect. Choose B only if zero-operations hosting matters more than portability.

**Alternative — option C: self-hosted VPS.** Most control, highest operational burden (patching, TLS renewal, offsite backups). Not recommended for a single owner.

Decisions needed before M3-P1 closes: option A or B; host and region; passkey or magic link; and whether Google Sheets stays authoritative for budgets and net worth.

## 6. Private origin as built (M3, local SQLite)

Every path in this section is in the private repository `d:\Personal Finance Private`. It is documented here so the design stays readable from the public side; the code and its suites are not in this repository.

```
owner browser ──HTTPS/loopback──▶ server/app.mjs  (session gate → CSRF gate → handler)
                                     │  static: private/index.html, private/sign-in.html, private/assets/*
                                     │  api:    /api/code /api/session /api/logout /api/state /api/backup
                                     │          /api/import /api/rule /api/category /api/budget
                                     │          /api/liability /api/liability/balance /api/review
                                     ▼
                                  db/store.mjs ──▶ engine/*.mjs (parse, stage, report, trend)
                                     │
                                     ▼
                                  db/open.mjs → var/pf-private.db (SQLite, WAL, ignored by Git)
                                     ▲
                                  db/backup.mjs  writeBackup() / restoreBackup()
```

- Every request carries the `__Host-pf_session` cookie; a missing, expired or revoked session is answered `401` for `/api/*` and `302 → /sign-in` for the page. Unknown paths outside `/api/*` are a flat `404`, signed in or not.
- Every mutating call must echo the session's CSRF token in `x-pf-csrf`; the check runs before the handler, so a refused request writes nothing.
- Every store function takes `ownerId` and every statement filters on it. Composite foreign keys `(owner_id, …)` and partial unique indexes (one current revision per statement key, one active rule per description, one current budget line, one current liability balance and snapshot) live in the database, not the application.
- Append-only guards are triggers: ledger entries may change `category` only; statements, budget lines, liability balances and net worth snapshots may gain `superseded_by` only; review items may gain a resolution only; `revision` and `import_log` never change or disappear.
- Integrity views `statement_balance_check` and `statement_chain_check` must stay empty; `tests/m3.test.cjs` asserts both, and asserts that a tampered backup is refused by `restoreBackup()`.
- Logs record method, path and status plus non-sensitive auth events. No amount, description, category, code, token or email reaches a log line.
- Money is integer pennies in every column; weekly budget lines convert once by `(amount * 52 + 6) / 12` and a `CHECK` constraint enforces the stored monthly figure, so no other conversion can drift.
- The public demo in `docs/` remains independent: no session, no key, no network path. Its figures (`£4,755.00` cash, WTD net `£415.00`, debt `£460.00`) are asserted in this repository's `tests/test.cjs`, and the private `tests/m3.test.cjs` pins the matching pennies (`475500`, `41500`, `46000`); the parity assertions that once shared one process were dropped with the split (finding F-16).
- Hosted equivalents, auth and RLS detail, and the remaining owner decisions are in `SUPABASE.md`.

## 7. In-tab statement reader (public repository, v0.11.0–v0.12.0)

`docs/assets/local.js` is a port of the private `engine/` and runs in the page's own tab; `docs/assets/app.js` only builds DOM and formats pounds. The flow is `identifyUpload` → `readUpload` (Amex card CSV; bank CSV with debit, credit and running balance; per-layout evidence; refusals in the reader's own words) → `planImport` (digest, row key, fingerprint; duplicate file, duplicate statement, corrected export, overlap, opening mismatch) → `confirmIntake` (stage, then import all-or-nothing) → `summary`, `totalBalance`, `netWorthTrend` → `setRule` and `setLimit` → `budgetCompare` and the charts.

- **State:** one `createSession()` per tab — `accounts`, `sources`, `statements`, `accountState`, `digests`, `rowKeys`, `fingerprints`, `ledger`, `rules`, `reviews`, `debts`, `limits`. No `localStorage`, no cookie, no network: reload or **Clear this tab** discards it and nothing is recoverable. That is the trust boundary, not a defect.
- **Money:** integer pennies end to end. `poundsToPennies` parses what the owner types, `money` and `signed` only format.
- **Deduplication:** a repeat file is refused by its SHA-256 digest (`duplicate_file`); a statement whose key is already imported is refused (`duplicate_statement`); a changed file for an imported statement (`corrected_export`), an overlapping or gapped period (`week_gap`, `already_covered`), a row fingerprint already in the ledger (`already_imported`) and a statement that does not open at the account's balance (`opening_mismatch`) are each refused with their own reason — never on date and amount alone. A refused or skipped file writes nothing.
- **Budget versus actual (`v0.12.0`):** `BUDGET_CATEGORIES` is the five spending categories a rule can produce (never Review or Transfer); `setLimit` validates before it writes (positive whole pennies ≤ 999999900, or `null`/0 to clear) and touches `state.limits` only; `budgetCompare` reports per category `limit`, `actual` (month to date), `last` (previous complete month), `variance`, `over`, plus `limitTotal`, `actualTotal`, `remainingTotal`, `varianceTotal` and `spendTotal` — the arithmetic done by the engine's own `budgetForPeriod`, `stats` and `spendByCategory`. A category without a limit reports `null`, never zero. Transfers are excluded and review items count as spending, so a debit counts once its category is set.
- **Charts redraw whole:** every rule change, limit change or period change recomputes the report and all four chart panels (cash, income versus expenditure, spending by category, budget versus actual), so no panel can show a stale figure.
- **Tests:** `tests/test.cjs` asserts the golden figures against the browser, `viewBox` geometry, the budget figures and their automatic redraw, no storage write and no extra request (four same-origin assets only).

## 8. Prepared, not built: authenticated Supabase storage from this same page (waits on B-07)

Owner instruction (2026-12-28): prepare for authenticated Supabase cloud storage without introducing another hosted frontend. **Nothing in this section is built or approved.** No key, token, endpoint or `connect-src` may enter `docs/` before the owner approves it (`AGENTS.md` §3 rule 9), and the suite keeps asserting four same-origin requests until then.

**What exists today** (private repository, live since v0.8.0): Supabase project `ykqwbtfcvvnzfyrvctsc`, Edge Function `pf` at `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/`, Supabase Auth (GoTrue) as the sign-in authority for the single address in the `PF_OWNER_EMAILS` function secret, Supabase PostgreSQL with row level security on every domain table (`owner_id = auth.uid()::text` through `pf_current_owner()`), the unchanged `engine/`, `db/` and `server/` code, and five hosted migrations. The function serves an owner-only page of its own and these routes under the `/pf` prefix:

| Route | Method | Input | Answer |
| --- | --- | --- | --- |
| `/api/code` | POST | `{email}` | `200` for the allowlisted address only; GoTrue emails a one-time code |
| `/api/session` | POST | `{email, password}` or `{email, code}` | `200` `{ok, csrfToken}` plus the `__Host-pf_session` cookie (`HttpOnly; Secure; SameSite=Lax`) — an opaque token whose hash alone is stored |
| `/api/password` | POST | `{email, code, password}` | sets the owner password; every live session is revoked |
| `/api/state`, `/api/backup` | GET | cookie | ledger, coverage and figures; `pf-private-backup/1` |
| `/api/intake/check`, `/api/intake/confirm`, `/api/import`, `/api/import/preview`, `/api/import/profiled`, `/api/import/correct`, `/api/history/import`, `/api/profile/recognize`, `/api/profile/draft`, `/api/rule`, `/api/category`, `/api/budget`, `/api/account`, `/api/account/balance`, `/api/liability`, `/api/liability/balance`, `/api/review`, `/api/statement/withdraw` | POST | cookie + `x-pf-csrf` | `200` on success, `403` without CSRF, `401` signed out |
| `/api/logout`, `/api/logout/all` | POST | cookie + `x-pf-csrf` | this session (or every session) revoked |

**Why the public page cannot call it as it stands:** the session is a `__Host-` cookie scoped to the function's own origin, so a page on `kevincreedycars-debug.github.io` never sends it; the function answers no CORS headers and has no preflight handler; and the page CSP is `default-src 'none'`, which forbids any request off its own origin.

**The prepared shape** (recommended option A — a bearer session minted by the existing exchange; no new service, no new frontend, no new database):

1. **Function:** accept `Authorization: Bearer <session token>` on the same `/api/*` routes as an alternative to the cookie. The token is the one the unchanged `/api/session` exchange already mints (opaque, hash stored, idle and absolute expiry, revoked by `/api/logout`), so the session gate learns a second transport and nothing else changes: same engine, same store, same RLS, same append-only triggers, same log-line shape. CSRF stays for the cookie transport; a bearer token is not ambient and needs no CSRF echo. Add `Access-Control-Allow-Origin: https://kevincreedycars-debug.github.io` (never a wildcard, never echoed from the request unchecked), `Vary: Origin`, `Access-Control-Allow-Headers: authorization, content-type, x-pf-csrf` and an `OPTIONS` answer; every other origin is refused before the handler. Deploy through the existing `tools/deploy-edge.cjs`.
2. **Page:** one `connect-src https://ykqwbtfcvvnzfyrvctsc.supabase.co` in the existing `docs/index.html` CSP, and one sign-in panel on the same page beside the report (email and one-time code, or email and password). The token lives in memory only — a reload signs out, consistent with `AGENTS.md` rule 1 and the page's no-storage rule. The panel then offers **Save to the cloud** (`/api/intake/confirm`) and **Load from the cloud** (`/api/state`); the in-tab reader, the budget and the charts keep working offline exactly as they do now, and the synthetic demo is untouched.
3. **Tests:** the request assertion becomes the four same-origin assets plus, only after a deliberate sign-in, the one approved origin; `tests/serve.cjs` still asserts exactly the six `docs/` entries; a signed-out page still makes no cross-origin request; and a new suite drives sign-in, save, load, sign-out and the refusal of a revoked token against the hosted runtime.
4. **Nothing is removed:** the function's own pages stay as the fallback, the local vault stays, the in-tab reader stays the zero-setup path, and the hosted ledger stays the only place rows are stored between visits.

**Rejected:** a second hosted frontend (another host or another Pages site); publishing an anon key, service key or the database URL into `docs/`; `connect-src *`; storing the session token in `localStorage`; exposing the tables through PostgREST directly to the page, which would bypass the engine's validation and the append-only guards.

**Owner decisions needed (blocker B-07 in `TASKS.md`):** approve the bearer transport and CORS allowlist in the Edge Function and its redeploy; approve the single `connect-src` origin in the page CSP and the matching test change; confirm the token stays in memory only; confirm the function's own pages remain as the fallback.
