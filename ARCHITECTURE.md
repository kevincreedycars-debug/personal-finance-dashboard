# ARCHITECTURE.md · System architecture, components and integrations

Status legend: **BUILT** (validated in the prototype), **IN PROGRESS**, **PLANNED**, **BLOCKED**, **DISCONNECTED**.

## 1. Current architecture (v0.1.x prototype)

```
Owner workstation                         Browser (single origin, loopback or Pages)
  synthetic CSV export  ──select 2 files──▶  docs/assets/app.js   parse() → stage()
                                             docs/assets/local.js snapshot()/save()/restore()
                                                        │
                                                        ▼
                                             localStorage  pf-demo-v2:<path>
                                                        │
                                                        ▼
                                             draw() → overview, wealth, ledger, history
```

| Component | File | Status | Responsibility |
| --- | --- | --- | --- |
| Static entry point | `docs/index.html` | BUILT | Markup, CSP meta, system map, controls |
| Presentation | `docs/assets/site.css` | BUILT | Layout, responsive flex, flow diagram |
| Parser + reporting engine | `docs/assets/app.js` | BUILT | `parse`, `stage`, `stats`, `draw`, `sample` |
| Persistence + wealth engine | `docs/assets/local.js` | BUILT | `snapshot`, `save`, `restore`, `resetDemo`, `init`, `trend` |
| Regression suite | `tests/test.cjs` | BUILT | End-to-end Playwright checks |
| Static server + doc guard | `tests/serve.cjs` | BUILT | Serves `/personal-finance/`, asserts exact `docs/` file list, rejects symlinks |
| Git repository | `.git` (branch `main`) | BUILT (M2) | Version control; deny-by-default ignore; remote `kevincreedycars-debug/personal-finance-dashboard` (public) |
| GitHub Pages | — | BUILT (M2) | Serves `docs/` only from `main` + `/docs`; HTTPS enforced; live at `https://kevincreedycars-debug.github.io/personal-finance-dashboard/` |
| Private backend + database | — | PLANNED (M3) | Authenticated owner-only ledger |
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

- Periods relative to closing date `t`: WTD `t-6 … t` (Monday start), MTD `YYYY-MM-01 … t`, rolling 30 days `t-29 … t`.
- Income = sum of positive non-transfer rows; spending = sum of negative non-transfer rows; savings = income − spending.
- Weekly comparison uses full Monday–Sunday windows; category impact = prior spend − current spend; positive income movement increases savings.
- Monthly cap applies to all external debits inside the MTD window and is independent of the selected period.
- Net wealth = both cash balances − last known aggregate debt. Debt snapshots are dated at each Sunday close and carry forward; daily cash is reconstructed backwards from closing balances. The trend polyline is normalised by the value span (`90/span`) so every point stays inside the `0 0 640 110` viewBox, and `tests/test.cjs` asserts that for all three periods.
- Not modelled: investments, refunds, pending transactions, credit cards as accounts, partial weeks, property value, interest accrual, principal split.

### 2.6 Persistence

Snapshot `version: 2` → `{version, batches, budget, rules, debts}` written to `localStorage['pf-demo-v2:' + pathname]`. `restore()` replays and re-validates every batch before replacing the ledger and rolls back on failure. Limits: 520 batches, 100 KB per CSV, 12 MB backup. Saving pauses when storage is unavailable or changed in another tab.

## 3. Trust boundaries

- Pages serves **code only**. Every browser value is synthetic. Storage is unencrypted and readable by other scripts on the same origin; paths are not security boundaries.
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

### 5.1 Recommended private backend for M3 (awaiting owner decision, B-03)

**Recommendation — option A: one owner-only Node 22 service on a separate private origin, with managed Postgres.**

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
