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

## 8. Authenticated Supabase storage from this same page — as built (v0.13.0, B-07 resolved 2026-12-28)

The owner's instruction of 2026-12-28 resolved B-07: keep GitHub Pages as the whole user-facing dashboard, keep Supabase as the private store and sign-in authority, add no second hosting, and give the page a simple username and password sign-in with a session that survives visits. This section records what was built and the boundary that is now approved.

**The pieces:** Supabase project `ykqwbtfcvvnzfyrvctsc`, Edge Function `pf` at `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/`, Supabase Auth (GoTrue) as the sign-in authority for the single address in the `PF_OWNER_EMAILS` function secret, Supabase PostgreSQL with row level security on every domain table and the unchanged `engine/`, `db/` and `server/` code inside the function. The private repository's tests cover the additions: `tests/auth.test.cjs` (username sign-in, token in the body), `tests/intake.test.cjs` (bearer reads, bearer write without CSRF refused, unknown token refused), `tests/m5.test.cjs` (recurring detection), `tests/hosted.test.cjs` (the same routes over a real PostgreSQL). `DEPLOY.md` §10.6 there is the runbook.

| Piece | As built |
| --- | --- |
| Sign-in route | `POST /api/session` with `{username, password}`. The staging username (`PF_OWNER_USERNAME`, default `user` since v0.21.0, `finance-admin` before) resolves to the one allowlisted address inside the function; Supabase Auth still decides the password. Wrong username and wrong password both answer `401 Incorrect username or password`, before any Auth call for a wrong username. `{email, password}` and `{email, code}` keep working for the function's own page. **The published dashboard signs in with this form again from v0.21.0 (§8.3); the passkey gate of v0.20.0 (§8.2) was withdrawn from the page at the owner's instruction.** |
| Session | The same opaque `__Host-pf_session` token, returned in the JSON body as `token` as well as in the cookie, with `csrfToken`. The page presents it as `Authorization: Bearer <token>` on every request. Writes still need `x-pf-csrf`: a bearer token is not ambient, but requiring the header costs nothing and keeps one write rule for both transports. |
| CORS | `Access-Control-Allow-Origin` is set to exactly `https://kevincreedycars-debug.github.io` (override `PF_PAGE_ORIGIN`), with `Vary: Origin`; `OPTIONS` answers `204` with `access-control-allow-methods: GET, POST, OPTIONS` and `access-control-allow-headers: authorization, content-type, x-pf-csrf`. No `Access-Control-Allow-Credentials`, no wildcard, no other origin is ever named. |
| Page CSP | `default-src 'none'; style-src 'self'; script-src 'self'; connect-src https://ykqwbtfcvvnzfyrvctsc.supabase.co; form-action 'none'; base-uri 'none'` — one origin, the same one `tests/test.cjs` asserts verbatim. No Supabase key of any kind is in `docs/`. |
| Where the session lives in the browser | `localStorage['pf-live-session-v1']` holds `{token, csrfToken, username}` — the session token only, so the owner does not sign in on every visit (owner requirement). No row, balance, description, category, report or figure is ever written there; those stay in the tab's memory and the render roots are cleared on sign-out. **This is the one deliberate difference from the prepared design**, which had proposed memory only; the owner's instruction asked for a persistent session. |
| Signed out | The gate is a form; `#app` is `hidden`; nothing is fetched and nothing is rendered. `tests/test.cjs` asserts zero rendered nodes in the six data containers, `localStorage` empty, exactly five same-origin requests and no request to the function. |
| State the dashboard draws | `/api/state?period=N` as before, plus `totals {assets, cardOwed, recordedOwed, owed, netWorth}`, `budgetMonth` (the calendar month to date against the stored lines), `budgetCategories`, `recurring` (engine `recurringSpend`) and `accountKey` on each row. All of it is engine arithmetic inside the function. |
| Sign out | `POST /api/logout` revokes this session and the page forgets it; `POST /api/logout/all` revokes every session of the owner. The token is cleared from `localStorage` either way. |

**Rejected, unchanged:** a second hosted frontend; publishing an anon key, service key or database URL into `docs/`; `connect-src *`; exposing the tables through PostgREST directly (which would bypass the engine's validation and the append-only guards); a cookie shared across origins. The function's own pages and the local encrypted vault remain as fallbacks; the in-tab reader and the synthetic demo remain in the folded Development section.

### 8.1 Monthly performance, the monthly review and device authorisation (v0.17.0, v0.18.0, v0.19.0; 2026-12-30)

Two owner-directed additions on the same boundary — **no new origin, no new secret, no key in `docs/`** and nothing changed about where data lives.

| Piece | As built |
| --- | --- |
| Monthly model | `engine/monthly.mjs` in the private repository (exported by `engine/index.mjs`): `recurringIncome(ledger, {t, months})` finds credits that repeat in at least three separate months inside the twelve-month window, with the median received as the typical amount; `monthlyPerformance(ledger, {stated, t})` walks every calendar month from the ledger's first statement to the reporting date and returns `income`/`spend`/`net`, `savingsRate` (whole percent, null when nothing came in), `committed` against `variable` (the engine's own `recurringSpend` list), `incomeRecurring` against `incomeExceptional`, `topOut` (three largest debits, marked recurring or not), `movers` (five largest description-level changes against the month before), `vsPrev`/`vsNext`, `coverage {days, of, complete}`, and `stated` — the owner's own sheet's opening, closing and change beside the bank's net, with `unreconciled = change − net`, or `null` where the sheet states nothing. Transfers are excluded, money is integer pennies, and an empty ledger returns nulls. |
| Where the arithmetic happens | Inside the function, as everywhere else: `server/app.mjs` `stateFor()` adds `monthly` plus two gaps (how many months the sheet and the ledger differ on with the largest named, and the baseline month when the sheet is silent). `docs/assets/cloud.js` only formats (`monthPick`, `signed`, `rateText`, `monthSentence`, `renderMonthly`) and `private/assets/app.js` renders the same shape for the private origin. |
| Baseline | The newest month is marked `baseline` and `partial` when its statements stop before the month's last day, and it is never annualised or compared as though it were a whole month. |
| Device codes | `db/auth.mjs` `DEVICE {idleMinutes: 90*24*60, absoluteHours: 365*24, codeTtlMinutes: 10, maxAttempts: 5, codeLength: 8, alphabet: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', labelMax: 60, maxLive: 12}`. `requestDeviceCode` (signed in) stores only `sha256(ownerId + ':' + code)`; `enrolDevice` (signed out, the code is the proof) redeems it once for a `session` row with `kind = 'device'`, which slides 90 days on use and dies at 365 days however often it is used. `deviceList` and `revokeDevice` back the Devices section. A password change revokes device rows too. Migration `0009_device_authorisation.sql` in both dialects; `device_code` in `db/mirror.mjs` `TABLES`. |
| Device routes and transport | `POST /api/device/code`, `POST /api/device/enrol`, `GET /api/devices`, `POST /api/device/revoke`. `enrol` returns that device's own `token` and `csrfToken` in the body and sets no cookie — the same bearer transport as `/api/session`, so the CORS allowlist, the CSP `connect-src` origin and `tests/test.cjs`'s "exactly five same-origin requests" are unchanged. `docs/` still holds no key, token or credential; the page stores the session token under `pf-live-session-v1` as before. |
| Page | `<article id=device-live>` with the nav entry `Devices`; the sign-in gate carries `#device-form` (`#si-code`, `#si-device`, `#si-code-go`) so a new device is authorised by typing the code shown on an already-signed-in one. `<article id=monthly-live>` with the nav entry `Monthly` sits directly after `#worth-live`. Both are cleared on sign-out with the rest of the render roots. |
| Monthly review (v0.19.0) | `engine/decline.mjs` (`REVIEW`, `wealthReview(ledger, {stated, cards, t})`) in the private repository answers *what moved the month* for the last six calendar months: `stated` beside `bank.net` with `unexplained = change − net`, `income {total, recurring, exceptional, change, sources}`, `spend {total, recurring, other, change, cards, cardTotal, prior, withoutCards}`, `largest`, `oneOffSpend`/`oneOffIncome` (described as one-off **in this window**, never as exceptional or avoidable), `recurring` paid this month, `transfers` (rows categorised Transfer), `missing`, and a deterministic `narrative`. A payment is matched to a **card registered in this dashboard** when a whole word of that account's key or name appears in its description — a word match, never a re-categorisation — so a card repayment is told apart from spending. `stateFor()` returns it as `monthlyReview` (named apart from `review`, the review queue) plus two gaps: a month the sheet does not state, and a sheet whose next stated month does not open at the previous close. The page renders the engine's sentences and tables and computes nothing. |
| Revised historical figures (v0.19.0) | Migration `0010_history_supersede.sql` in both dialects: `history_net_worth` gains `superseded_by`/`superseded_at`, its table-level unique becomes the partial index `history_net_worth_one_live` (one live row per month or week), the update guard narrows to those two columns, and `history_revision` records prior and new net worth, actor, reason (3–200 characters) and moment — append-only, owner-scoped, in `db/mirror.mjs` `TABLES`. `db/history.mjs` supersedes only when the caller gives a reason (`tools/import-history.cjs --reason`); the original row keeps its figures for ever. The sheet itself is never written to. `historySummary` lists the live rows plus `revisions`. |
| Private origin parity (v0.19.0, O-09) | `private/sign-in.html` carries `#device-form` (`#device-code-input`); `private/index.html` carries `<article id=devices>`; `private/assets/app.js` keeps the device token in `localStorage['pf-private-device-v1']` and sends it as `Authorization: Bearer`, and forgets it on a 401 or on reaching the sign-in page. Because the private page itself is served only to a session cookie, `/api/device/enrol` also sets the device's own session cookie (its lifetime, a year at most); the published page never sends cookies to the function (`credentials: 'omit'`), so its transport is unchanged. |
| Not built | Nothing on this list as of v0.19.0; the Android Chrome run (`TASKS.md` §11 O-16) is verification, not code, and is recorded in `HANDOVER.md`. |

### 8.2 Passwordless sign-in — passkeys (v0.20.0, 2026-12-30)

The owner's urgent instruction of 2026-12-30: remove the dashboard's username-and-password screen and
its login friction, replace it with passwordless access (a passkey), set up once **without** the
existing password, keep the database private, introduce no further password and no email-verification
workflow. **The boundary is unchanged: one function origin in `connect-src`, the bearer session token
plus the CSRF header, no key or credential in `docs/`, nothing financial in browser storage.** A
passkey adds no origin, no key and no credential to the page — it is a WebAuthn credential whose
private key never leaves the owner's own device or password manager.

| Piece | As built |
| --- | --- |
| Migration `0011_passkey` (both dialects, private) | `passkey` (credential id = base64url credential id; label; `public_key` as the COSE key the authenticator handed over; `alg`; `rp_id`; `origin`; `sign_count`; `transports`; created/last used/revoked) — **a public key only**; `passkey_setup` (one-time setup code: `sha256(ownerId + ':' + code)`, attempts, ten minutes, single use, the challenge bound to the row so setup needs no server state between calls); `passkey_login` (one-time sign-in challenge, five minutes, single use). Row level security on, `anon`/`authenticated` revoked, `before delete` guard (no row is ever deleted; revocation is a column). `db/mirror.mjs` `TABLES` carries all three. |
| Verification (`db/passkey.mjs`, private) | `node:crypto` only: a minimal CBOR decoder, COSE → JWK for ES256 (P-256), EdDSA (Ed25519) and RS256/384/512; `verifyRegistration` checks the challenge, the page origin, `sha256(rpId)`, user presence, the attested credential id and that the credential id matches the answer; `verifyAssertion` checks the type, challenge, origin, rpId hash, user presence, a non-regressing counter (a backwards counter after a non-zero reading is refused) and the signature over `authenticatorData ‖ sha256(clientDataJSON)`. Attestation statements are not judged; every mismatch throws a sentence the owner can read. |
| Routes (`server/hosted-passkey.mjs`, mounted in `hosted/edge/index.ts`) | POST only, on the same one origin: `/api/passkey/setup-code` (signed-in session → a one-time setup code), `/setup` (code → creation options), `/enrol` (code + attestation → stores the public key; a signed-in caller keeps its session, a signed-out one is signed in), `/begin` (→ one-time challenge and the credentials this page may use), `/signin` (challenge + assertion → the ordinary hosted session, labelled `Passkey: <device>`), `/list` (signed-in → the owner's passkeys), `/revoke` (signed-in → `revoked_at`). The relying party is `PF_PAGE_ORIGIN`'s host (`kevincreedycars-debug.github.io`); a passkey made for any other origin or host is refused on registration and on sign-in. |
| First setup needs no password | `tools/passkey-setup.cjs` (private, run through the credential runner) writes one hashed, attempt-limited setup code and prints it once to the console. The owner types it on the page under **Set up a passkey**; the browser makes the passkey and the device is signed in. A device that is already signed in uses **Devices → Set up a passkey on this device**: the page takes the code from its own session and nothing is typed. |
| Page (`docs/index.html`, `docs/assets/cloud.js`) | `<article id=signin>` has **Sign in with a passkey** (`#si-passkey`), `#setup-form` (`#si-setup`, `#si-setup-go`), the existing `#device-form` and no username field, no password field and no `signin-form`. `#device-live` gains a **Passkeys** block (`#passkey-new`, `#passkey-refresh`, `#passkey-body`). WebAuthn bytes cross as base64url; the page calls neither `/api/session` nor `/api/password`. `tests/test.cjs` asserts the absence of both fields, the absence of `signin-form`, and that `cloud.js` names only the one origin and no key or token literal. |
| What the browser stores | `localStorage['pf-live-session-v1']` = `{token, csrfToken, kind, label}` — the session token and its CSRF token only, exactly as before. A passkey itself lives in the device's own key store, never here. |
| Private origin and the function's own pages | Unchanged: password/code sign-in as before, plus the device-code form of v0.19.0. The published dashboard is the only surface the owner's instruction concerned. |

### 8.3 Username-and-password sign-in restored (v0.21.0, 2026-12-31)

The owner rejected the passkey gate of §8.2 and asked for the simple login interface back. **Nothing
about the boundary changed** — one function origin in `connect-src`, one `Authorization: Bearer`
session token plus the `x-pf-csrf` header on writes, no key, token or credential in `docs/`, nothing
financial in browser storage, database row level security and Supabase Auth's own rate limit untouched.

| Piece | As built |
| --- | --- |
| The gate (`docs/index.html`) | `<article id=signin>` is one form, `#signin-form`: `#si-user` (`autocomplete=username`) and `#si-pass` (`type=password`, `autocomplete=current-password`) with **Sign in** (`#si-go`), `#si-status` for the answer. §8.2's `#si-passkey`, `#setup-form`, `#si-setup`, `#si-setup-go`, `#si-setup-status` and §8.1's `#device-form`, `#si-code`, `#si-code-go`, `#si-device` are removed, so no passkey, set-up code, device code or emailed code is asked for. |
| The client (`docs/assets/cloud.js`) | `signIn(username, password)` posts `{username, password}` to `POST /api/session` — the §8 route, server unchanged. The passkey, setup-code and device-code client paths, the WebAuthn helpers (`b64u`, `unb64u`, `passkeyReady`, `askCredential`) and the Passkeys block are deleted, and `tests/test.cjs` asserts none is left. |
| The username | `PF_OWNER_USERNAME` function secret, set to `user` (code default in `hosted/edge/index.ts`, previously `finance-admin`). The username is only a name: it resolves to the single address in `PF_OWNER_EMAILS` inside the function, and a wrong username answers `401 Incorrect username or password` before any Auth call. |
| The password | Decided by Supabase Auth through `/auth/v1/token?grant_type=password`; never in `docs/`, never in Git, never logged. The project's minimum length is ten characters, so a shorter temporary password is refused by Supabase (`422`) and is not worked around (`TASKS.md` B-14). Supabase Auth's own `429` is relayed as `429 Too many attempts`, never as a wrong password. |
| Remembered session | `localStorage['pf-live-session-v1']` = `{token, csrfToken, username, kind: 'password'}` — the session token only, re-tried once on load so desktop and mobile both stay signed in between visits. **Sign out** clears it here and revokes it on the server. |
| Devices | `<article id=device-live>` keeps `#device-refresh`, `#device-body` and the revoke button as the record of device authorisations issued before v0.21.0; the page issues no code and lists no passkey. |
| Private origin and the function's own pages | Unchanged: password or emailed code, plus the device-code form of v0.19.0, plus the passkey routes of §8.2 (still served; the published page no longer calls them). |

### 8.4 The January 2027 position: baseline, plan, projections and the action centre (v0.23.0, 2027-01-02)

The owner's January directives asked the dashboard to say four more things — what the ledger reads as at a
date, what the Farnborough Budget sheet allocates, what income and saving look like from here, and what
the data still cannot state. **All of the arithmetic stays inside the function; the page formats and
renders.** Nothing in the boundary moves: one `connect-src` origin, the bearer session token plus
`x-pf-csrf` on writes, no key or credential in `docs/`, no balance or report in browser storage.

| Piece | As built |
| --- | --- |
| Baseline (private `engine/baseline.mjs`) | `monthBaseline(ledger, date)` gives the position at a date: every account's latest known balance with the date it was known at, `assets`, `owed`, `netWorth`, and a `status` of `reconciled` only when **every** account is stated on that date — otherwise `partial`, with each account's own coverage gap quoted in days. A manual balance the owner recorded is a dated balance like any other and is never dressed up as a statement. `nextMonthStart` gives the first day of the following month, which is where the baseline date comes from. |
| Plan (private `engine/plan.mjs`) | `budgetPlan(ledger, {t, ...})` reads the budget sheet as a plan: per-line daily and monthly allocations, the shared bills, the caps each with `effectiveFrom` and the `label` it was set under, `totals {income, spending, saving, debt, duplicate, committed, allocated, gap, gapBeforeSaving}`, and every line behind the sheet's own cap so a cap can always be traced to what builds it. A cap that is not in force for the month being compared is not compared with anything, and a category with no cap is named as having none rather than shown as a zero limit. |
| Projections (private `engine/projections.mjs`) | `incomeProjection` sets the annual income the owner directed beside the income the sheet states and names the difference as its own figure; `savingsProjection` gives the observed window **two ways** — the run rate net of one-off spend, and the observed saving rate — each with the median month, the months under water and the one-off total quoted, and the two are shown side by side and **never blended**; `projections` also carries the sheet-stated saving and a `setAside` block that holds a wedding and a honeymoon apart with **no amount**, because neither the sheet nor the ledger states one. `engine/decline.mjs` `exceptionalSpend` separates one-off and exceptional months from the ordinary run rate and quotes the share of the window they account for. |
| `server/app.mjs` `stateFor` | Adds `plan`, `baseline` and `projections` to `/api/state`, and gives each budget cap `effectiveFrom` and `label`. No new route, no new secret, no new table: every figure is engine arithmetic over the ledger the function already reads (`db/store.mjs` `currentLiabilities`, `budgetLinesOn`). |

| The page (`docs/index.html`, `docs/assets/cloud.js`) | `#ov-gaps` is replaced by three containers: **`#ov-actions`** (the action centre), **`#ov-baseline`** and **`#ov-projections`**. `actionItems()` builds the checklist from the payload — one line per thing the data cannot state yet, what would close it, and a tick quoting the figures that closed it; a tick is never given to a gap that is still open. `renderProjections()` draws income against the directed figure, the observed-month table, the exceptional-spend table, the two savings projections side by side and the held-apart wedding/honeymoon as "no amount stated". `renderPlan()` (called from `renderBudget`) draws the plan totals, the D/M allocation table, shared bills, the caps table with the lines each is built from, the missing-cap note and every line of the sheet behind a folded *details*. `renderBudget` adds a `CAPS START <date>` banner when caps exist but none is in force for the month on screen, the budget-versus-actual chart carries the matching hint, and each cap line prints the date it starts. The accounts table gains a **Recorded balance** column and a trailing hint naming any balance recorded by hand that is dated after the last statement, so a dated liability is visible and explained without pretending a statement exists. The empty inbox table states the consent order (nothing is read until the one-time sign-in, the first **Scan now** covers 24 months, the daily 06:00 UK run takes over, attachments only). |
| Data contracts | Read-only additions to `/api/state`: `baseline {asOf, opensOn, status, assets, owed, netWorth, accounts[], unknown[], sheet{difference}, notes[]}`, `plan {label, effectiveFrom, caps{}, totals{}, lines[]}`, `projections {income{base, stated}, savings{window, observed, fromRunRate, fromRate}, statedSaving, setAside}`. Existing fields unchanged, so the synthetic demo and the in-tab reader are untouched. |
| Tests | Private `tests/o26.test.cjs` pins the three engines (a `reconciled` baseline only when every account is stated on the date, the cap dates, the two savings projections never averaged, no invented wedding or honeymoon figure); private `tests/hosted.test.cjs` asserts the `stateFor` budget shape with `effectiveFrom` and `label`. Public `tests/test.cjs` asserts the three new containers exist and that `#ov-gaps` is gone, with the asset request list, the CSP string, the five same-origin requests and the golden figures unchanged. |
| Owner data | The card balance recorded by hand and the four caps are the owner's own figures and live in the live ledger only — no balance, cap or statement figure is restated in a tracked file (`AGENTS.md` §3 rule 1). |

**Genuine gaps left open by this version (they are the checklist, not defects):** the card has no statement
and no December 2026 close, so the baseline is `partial` and says so; the owner's own net-worth sheet
states a different net worth from the one this dashboard can read, and the difference is named
`unreconciled` rather than explained away; the sheet states no wedding or honeymoon amount; and
`TASKS.md` B-09 — the owner's one-time Gmail / Outlook consent — is still the one step no code can take.

## 9. Automated financial document collection — as built (v0.14.0, 2026-12-28; workflow active and end-to-end verified v0.16.0, 2026-12-29)

Owner milestone: collect statements, payslips, invoices and other financial documents from the owner's approved inboxes through n8n, keep every original once in a private Supabase Storage bucket, reuse the statement engine for import and deduplication, and show coverage, inboxes, payslips and subscription analysis on the same Pages dashboard. Existing infrastructure only: the same Supabase project `ykqwbtfcvvnzfyrvctsc`, the same Edge Function `pf`, the owner's existing n8n cloud workspace `https://silver17.app.n8n.cloud`. No new hosting platform, no second project, no key in `docs/`.

**Pieces (all in the private repository unless stated):**

| Piece | As built |
| --- | --- |
| Migration `0008_documents` (both dialects) | `document` (one row per distinct file per owner: SHA-256 unique per owner, type, institution, account key, classification personal/household/business, filename, bytes, mime, storage path, period, received/collected/processed dates, parse status, reconcile status, statement key, review reason, evidence, source), `document_source` (one row per mailbox + message + attachment a file was seen in — traceability across inboxes), `mailbox` (owner-chosen key, provider, label, status, enabled, cursor, last scan, last error — never an address or a credential), `mail_scan` (execution log: counts and status only), `payslip` (figures read beside the document, plus the ledger row its net pay reconciled to). RLS and one owner policy each; anon revoked. |
| Private bucket | Supabase Storage bucket `financial-documents`, `public: false`, no storage policy for anon or authenticated; created and probed by `tools/ensure-bucket.cjs` (write/read with the service role, anonymous list/read/write refused). Objects are content-addressed `u/<owner>/<hash[0..1]>/<hash>/<filename>`; a large attachment the workflow uploads itself goes to a random `incoming/` path and the function hashes it on completion, writes the canonical object from the bytes it read back and removes the incoming copy (v0.16.0 fix, F-45) — so a collected original always downloads. |
| `engine/documents.mjs` | Deterministic, offline: `sniffDocument` (magic numbers + extension; macro, script and archive formats refused before storage), `readableText`, `classifyDocument` (cues scored from filename and text, named layout evidence), `parsePayslip` (labelled figures, YTD, missing-field refusal — unstated is null, never zero), `reconcilePayslip` (one matching bank credit within 7 days; none or several is reported), `missingPeriods`, `subscriptionAnalysis` (monthly typical, projected year, trailing twelve months actually paid, next expected renewal from the observed cadence, annual alternative and saving only when a document states the price). |
| `server/collection.mjs` + `server/storage.mjs` | `receiveDocument`: hash, sniff, store once, classify, then process — a CSV statement is imported automatically only when the engine's check accepts it, its account is already registered and no opening figure is missing; a payslip is read and reconciled; anything else is stored with its review reason. No figure is computed outside the engine. Storage is Supabase Storage REST with the service-role key the function already holds. |
| Collection API | `/api/collection/*`, authenticated by `PF_COLLECTION_TOKEN` (a function secret) as `Authorization: Bearer`, constant-time compared; with no token configured every collection route answers 401. `GET targets`, `POST run/begin`, `POST run/end`, `POST upload-url`, `POST complete`; the inline `POST intake` exists for small attachments. The owner's session alone never opens these routes. |
| Owner API | `GET /api/documents` (filters type/parse/reconcile/classification/account/date/query), `GET /api/documents/file?id=` (base64 through the session, never a bucket URL), `POST /api/document` (type, institution, account, classification, closing a review), `POST /api/mailbox`, `POST /api/mailbox/scan` (calls the n8n webhook with `x-pf-scan-token`; answers honestly when the webhook is not active). `/api/state` gains `documents {summary, recent}`, `mailboxes` with each last scan and its totals across every scan (`discovered`, `stored`, `duplicates`, `imported`, `needsReview`, `scans`), `inbox {links, canScan}` (v0.16.0 — the n8n credential screens, derived inside the function from `PF_N8N_SCAN_URL` and the credential-id secrets `PF_N8N_CRED_GMAIL` / `PF_N8N_CRED_OUTLOOK`, so `docs/` holds no n8n address), `payslips`, `subscriptions`, `statementGaps`. |
| n8n workflow | `hosted/n8n/finance-document-collector.json` (id `tdmLj5Kdp4NWKYrd`), **active since 2026-12-29 (v0.16.0)**: schedule `0 6 * * *` Europe/London plus `POST /webhook/pf-manual-scan`; reads the mailbox register; Gmail `message getAll`, Outlook `message getAll`, IMAP with `postProcessAction: nothing` (read-only, attachments only, `receivedAfter` from the cursor, 24 months on first scan); posts each attachment by a function-issued signed upload; records counts only. Credentials are bound by name and id only: `PF Collection Token` (Header Auth, five function calls), `PF Manual Scan Header` (webhook), `PF Gmail - statements inbox` and `PF Outlook - statements inbox` (OAuth shells the owner consents to once). The IMAP branch is disabled until an IMAP credential exists — n8n refuses to activate a workflow with a node whose credential is missing. With no inbox registered the daily run reads nothing. `tools/collector-n8n.cjs` in the private repository does the binding and activation idempotently; `tests/n8n.test.cjs` pins the contract; `hosted/n8n/README.md` is the owner's connection guide. |
| Dashboard (this repository) | Tabs **Financial Documents** (library with type/date/query filters, download/view through the session, Account coverage with missing periods and documents awaiting review, Inbox connections), **Income & Payslips** (verified net pay apart from payslips awaiting verification, bank income credits kept separate), **Business Finances** (Under Construction; business-classified documents counted and excluded from personal totals) and Subscriptions now showing projected annual cost, trailing twelve months, next expected renewal and document-verified annual savings. **Inbox connections (v0.16.0):** **Connect Gmail** and **Connect Outlook / Hotmail / Live** register the inbox and open its n8n credential screen for the owner's one-time read-only sign-in; each inbox shows connection status, last successful scan, documents discovered, imported and needing review, its last run, an **Open n8n** link while it waits for authorisation, and totals across inboxes above the table. **Scan now** asks the workflow to run immediately. The by-key form stays, folded under *Add an inbox by key*. |
| Dots summary interface | Planned only (`TASKS.md` B-10): no route exists and nothing is exposed. The design is a single read-only `GET /api/summary` on the function, authenticated by its own scoped token, returning approved scalar fields only — net worth, monthly income and expenditure, budget performance, savings achieved, upcoming bills, potential savings, missing documents — never a document, a row, a description or the database. |

**Trust boundary:** the collection token exists only as a function secret and as an n8n Header Auth credential; the storage service-role key stays in the function; the n8n workflow holds no token in its JSON and never executes, evaluates or forwards email content; the page still names exactly one `connect-src` origin and carries no key. Document bytes travel n8n → Storage (signed URL) → function; the browser only ever sees `GET /api/documents/file` over its own session. Synthetic fixtures only in both repositories' tests.


### 9.1 Manual upload from the dashboard — as built (v0.22.0, 2027-01-01)

The owner uploads a financial document by hand from the same page. Nothing in the trust boundary
moves: the bytes travel inside the bearer session the page already holds, so `docs/` still names one
`connect-src` origin and holds no key, no bucket name and no Storage URL.

| Piece | As built |
| --- | --- |
| `POST /api/documents/upload` (private `server/app.mjs`) | Owner session plus `x-pf-csrf`. Body `{filename, base64, receivedOn}` — one document per request, `UPLOAD_BODY` cap `ceil(8 MB × 4/3) + 64 KB`. The base64 is validated before use, then `receiveDocument({source:'manual'})` hashes, sniffs, stores once, classifies and processes exactly as a collected document. Answers `{ok, duplicate, stored, document}` where `document` is `presentDocument(...)`: `duplicate: true` means the SHA-256 was already in the library and nothing new was stored. No storage configured (a bare local server) answers `400 Document storage is not configured`. |
| `server/collection.mjs` | `putDocument` / `addSource` take a `source` parameter instead of hardcoding `'email'` — `'manual'` here, `'email'` on `/api/collection/*`. A `.xls` is stored as `application/octet-stream`, since the document `mime` check allows no `application/vnd.ms-excel`; the document type is what the page shows. |
| `engine/documents.mjs` | `sniffDocument` recognises an OLE2 workbook named `.xls` (`{kind:'xls'}`) and printable text under those names, instead of refusing both. Macro, script and archive formats are still refused before anything is stored. |
| `docs/index.html` + `docs/assets/cloud.js` | Control `#cloud-files`, `multiple`, `accept` = `.pdf,.csv,.txt,.xls,.xlsx` plus the MIME types Android, iOS and desktop browsers report. `STATEMENT_NAME = /\.csv$/i`: only a `.csv` name takes the statement path (`/api/intake/check`, opening-balance prompt, **Confirm and import**). Every other file is read with `arrayBuffer()`, base64-encoded in 8 KB chunks (`String.fromCharCode.apply` + `btoa`) and sent one at a time, so no file is read as text and no refusal stops the batch. `MAX_FILES = 12`, `MAX_DOC = 8 MB` matching the engine ceiling; a larger file is refused in the page before anything is sent. Each card shows the engine's document type, institution, account, size, MIME type and review reason, and the library redraws once a batch has stored anything. |
| Data contracts | Unchanged. `presentDocument` fields the page reads: `id, docType, institution, accountKey, classification, filename, bytes, mime, period, receivedOn, collectedAt, processedAt, parseStatus, reconcileStatus, statementKey, reviewReason, evidence, source`. |
| Tests | Private `tests/documents.test.cjs` covers the route: session and CSRF required, base64 validated, PDF/CSV/`.xls`/text classified, duplicate by hash, a refused executable, and a byte-for-byte download through the session. Public `tests/test.cjs` pins the CSP string, the five same-origin requests, `accept` and `multiple`, and asserts at source level that only a `.csv` name is read as text and that the bytes are chunked into base64. |

**Unlinked documents (live behaviour, 2027-01-01).** A document whose account is not in the owner's
ledger register is stored **unlinked** rather than refused: `accountKey: null`,
`parseStatus: 'needs_review'`, and `reviewReason` naming the account and what to do —
`"<Account> is not registered yet — register it in Upload, then import <file>"`. Nothing is imported
from it. A CSV statement is typed from the layout the recogniser actually read
(`file.layout.id`), so a file whose name carries no cue word is still `bank_statement` when its header
says so.

**Live since 2027-01-01:** the deployed function `pf` serves the route — `supabase functions list`
shows it ACTIVE at **version 28** — and the whole path was probed against the owner's own ledger
(33 checks, `ALL OK`, exit 0) with the ledger byte-identical before and after; record in private
`HANDOVER.md` §0.11.1 and `DEPLOY.md` §10.8. From that date **no synthetic financial row is written to
the live ledger**: live verification is read-only and the write paths are proven on an isolated or
disposable database.

**Where the write path is proven (2027-01-02, `TASKS.md` O-27 DONE).** Private
`tests/write-path.test.cjs` runs the hosted handler (`createHosted`, the real mailer, memory storage
and collection token over a loopback server) against a **disposable PostgreSQL** — PGlite in process,
all eleven hosted migrations applied by `db/pg.mjs` — and asserts, through the routes, the
PostgreSQL rows and both integrity views: `/api/intake/check` writing nothing and `/api/intake/confirm`
writing exactly once; a `pdf/2` statement's own balance walk; a batch of several files planned **in
the upload's own order**; an overlapping export trimmed; two consecutive weeks in one upload; a
duplicate skipped; a corrected export refused into a review item; and the collection API's
`Already in the ledger: …` review reason. It writes 9 statements and 18 rows into the disposable
database and nothing anywhere else, and it is the reason the live ledger stays read-only. That suite
also found and fixed the batch defect it pins: `server/intake.mjs` `planIntake` read every file of an
upload against the ledger as it stood **before** the request, so a second week of the same account in
one upload was refused and an already-covered file was not recognised. Files are now read in order
and each accepted statement is folded into the in-memory ledger the next one is read against
(`chainAccepted`). The deployed function `pf` is ACTIVE at **version 29** (2027-01-02 11:56:36 UTC)
with that fix, and a read-only live `/api/intake/check` of three synthetic files confirmed it against
the owner's ledger without writing a row (private `HANDOVER.md` §0.12, `DEPLOY.md` §10.9).
