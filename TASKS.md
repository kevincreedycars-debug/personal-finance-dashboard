# TASKS.md · Outstanding tasks, statuses and blockers

Status values: **TODO**, **IN PROGRESS**, **BLOCKED** (owner action required), **DONE**, **WONTFIX**.
Only open work plus the M1 and M2 closures are listed; completed history lives in `CHANGELOG.md`.

## 1. Blockers requiring owner intervention

| ID | Blocker | Blocks | State | Smallest unblocking action |
| --- | --- | --- | --- | --- |
| B-01 | Repository owner, name, visibility, licence and intended audience not confirmed | M2 | CLEARED 2026-12-26 | — owner confirmed account `kevincreedycars-debug`, repository `personal-finance-dashboard`, public, no licence, personal use |
| B-02 | Permission to run `git init`, commit, create the remote and enable Pages not granted | M2 | CLEARED 2026-12-26 | — owner authorised `git init`, public repository creation, push to `main`, Pages from `main` with `/docs` |
| B-03 | Private backend hosting/runtime and database engine not selected | M3 | OPEN | Approve option A (or B) in `ARCHITECTURE.md` §5.1 and confirm host, region, auth method and the role of Google Sheets |
| B-04 | No approved redacted bank exports, and banks/currencies/account ownership unconfirmed | M4 | OPEN | Provide approved redacted exports with opening and closing balances |
| B-05 | Budget tab, personal share, date locale and debt sign convention unconfirmed | M6 | OPEN | Review the mapping questions listed in the private `Finance-migration.md` |
| B-06 | Executive Assistant boundary and non-sensitive field allowlist not authorised | M9 | OPEN | Separate written authorisation when M9 is scheduled |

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
| F-05 | System-map copy in `docs/index.html` still reads "Public code only · publishing pending" on the live site | Not changed in M2: the brief was to deploy the validated shell without redesigning it. Copy-only edit proposed with owner approval at the next `docs/` change |

## 4. M3 · Private database and authenticated backend — PREPARED, BLOCKED ON B-03

Recommended architecture: `ARCHITECTURE.md` §5.1 — option A (Node 22 + Fastify + managed Postgres on a separate private origin), option B (Cloudflare Workers + D1 + Access) as the serverless fallback.

| ID | Task | Status |
| --- | --- | --- |
| M3-P1 | Owner selects the option and confirms host, region, auth method (passkey or magic link) and the role of Google Sheets | BLOCKED (B-03) |
| M3-P2 | Draft schema and migrations: owner/account/statement/transaction tables, integer pennies, unique statement and row keys per owner, append-only revisions, no raw rows in logs — reviewed before any migration runs | TODO |
| M3-P3 | Extract the deterministic engine (`parse`, `stage`, `stats`, `trend`) into shared modules used by both the public shell and the private service; keep `npm test` green and public behaviour unchanged | TODO |
| M3-P4 | Private origin: owner-allowlist sign-in, HttpOnly SameSite session cookie, CSRF protection, logout, strict headers; unauthenticated requests denied | TODO |
| M3-P5 | Private API and UI on the new origin; replace `ledger.push` with a database transaction; ownership check on every read and write; tests for cross-owner denial, CSRF, session expiry and logout | TODO |
| M3-P6 | Encrypted storage and backups with a tested restore; secrets in a secret manager; log redaction | TODO |
| M3-P7 | Acceptance evidence in `HANDOVER.md`; update `TASKS.md`, `ROADMAP.md`, `CHANGELOG.md`; prepare M4 (blocked on B-04) | TODO |

M3-P3 can start without B-03; everything else waits on the owner's decision.

## 5. Later milestones

No tasks are opened for M4–M10 yet; their acceptance criteria are in `ROADMAP.md`. Tasks are opened per milestone once the preceding milestone is DONE and its blockers are cleared.
