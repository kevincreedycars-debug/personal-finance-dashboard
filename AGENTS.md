# AGENTS.md · Permanent agent instructions

Read this file first, then `HANDOVER.md`, `TASKS.md`, `ROADMAP.md` and `README.md`. This file changes only by deliberate, owner-approved edit.

## 1. Identity and locations

- Local project folder (public repository): `d:\Personal Finance Dashboard` (report absolute paths).
- Local private repository: `d:\Personal Finance Private` — deterministic engine, database, owner auth, private origin and their test suites. It is a separate Git repository and is never pushed to the public remote. See §7.
- Development baseline: `Personal-Finance-Pages-validated.zip`, SHA-256 `52EA30CAEB96E63917BC692181AC393FE4C7A8DD6C2B64D9700DBDDBEAA39001B`, extracted into the folder on 2026-12-26 (v0.1.1 in `CHANGELOG.md`). That archive is the frozen v0.1.1 shell; `docs/` has since been extended (v0.4.0 and later, `CHANGELOG.md`) and no longer matches it byte-for-byte. Every change since v0.1.1 is recorded in `CHANGELOG.md`. Never edit baseline content without recording the change.
- Superseded: `Personal-Finance-Pages.zip` (v0.1.0). Both archives are local artefacts and are deliberately ignored by Git.
- Package: `personal-finance-shell`. Node 22 (validated on v22.19.0). No build step and no runtime dependency; Playwright 1.56.1 is a dev dependency for tests only.
- Published surface (live since 2026-12-26 at `https://kevincreedycars-debug.github.io/personal-finance-dashboard/`, repository `kevincreedycars-debug/personal-finance-dashboard`, public, `main` + `/docs`): `docs/` only — `index.html`, `assets/app.js`, `assets/local.js`, `assets/cloud.js`, `assets/site.css`, `.nojekyll`. Since v0.13.0 the page is the owner's dashboard: signed in as `finance-admin` against the Supabase Edge Function `pf` (project `ykqwbtfcvvnzfyrvctsc`), it reads and writes the owner's private ledger. `assets/cloud.js` is that client; `assets/app.js` and `assets/local.js` remain the synthetic demo and in-tab reader inside the folded Development section.

## 2. Single source of truth

| Question | File |
| --- | --- |
| How do I resume? What is the current state? | `HANDOVER.md` |
| Milestones, dependencies, acceptance criteria | `ROADMAP.md` |
| Open work, statuses, blockers, defects | `TASKS.md` |
| Version history | `CHANGELOG.md` |
| Components, data contracts, trust boundaries | `ARCHITECTURE.md` |

Record each fact once and link to it; never keep two divergent status lists.

## 3. Hard rules (never violate)

1. **Processing real financial data inside the browser is permitted; keeping it in a repository is not.** The published page may process the owner's own financial data within the browser: the exports the owner chooses in the upload control are read into the tab's memory by `docs/assets/local.js`, categorised, budgeted and charted there, and that tab is the only place real financial data lives in this project. Keep all personal financial records and credentials out of the public repository — no statement, export, balance, account number, credential, token, key, screenshot of real data or fixture derived from real data in a tracked file, a document, a prompt, a log, a test, a commit message or Git history. Synthetic fixtures are generated in-browser by the app's own `sample()` generator inside `tests/test.cjs`. The published page must never write the owner's data to browser storage or send it anywhere (owner-approved amendments, 2026-12-28). **Owner-directed amendment, 2026-12-28 (v0.13.0, B-07 resolved):** the published page is now the owner's dashboard. It signs in with the staging username and password through the Edge Function — the password is checked by Supabase Auth and no credential is ever stored in `docs/` — and then reads and writes the owner's private ledger over that one function origin as `Authorization: Bearer`. The browser's `localStorage` holds the **session token and CSRF token only** under `pf-live-session-v1` (so the owner stays signed in between visits); it never holds a row, a balance, a description or a report — those live in the tab's memory and are cleared on sign-out. Real statements reach the database only through the owner's authenticated upload; the repository still holds no statement, balance, account number, credential, token or fixture derived from real data.
2. `Finance-migration.md` is a private worksheet. It stays out of Git (already excluded by the deny-by-default `.gitignore`) and out of `docs/`.
3. `.gitignore` is deny-by-default (`*` followed by explicit `!` allowances). A new tracked file requires its own `!` line. Never replace it with a broad allow pattern, and never add a `docs/` wildcard: each published file is listed explicitly so nothing leaks by accident.
4. Money is integer pennies everywhere. Weekly-only budget lines convert once by `52/12` and round to pennies. Never calculate in floating-point pounds.
5. Every parse, categorisation rule and calculation is deterministic and offline. No LLM calls. The page CSP is `default-src 'none'` with `connect-src` naming exactly one origin — the owner's Edge Function `https://ykqwbtfcvvnzfyrvctsc.supabase.co` — and `tests/test.cjs` asserts both that CSP string and exactly five same-origin requests; nothing in the page calls any other origin. The synthetic demo and the in-tab reader make no network call at all.
6. Never fabricate financial records, balances, debt values or reports. If a figure cannot be derived from approved input, leave it empty and report the gap.
7. Preserve working components. The prototype is the foundation: extend incrementally, do not rewrite it.
8. Standing authorisation (owner, 2026-12-27): routine local work in either repository is permanently authorised and needs no further approval — `git init`, commits, tags, branches and pushes in both repositories; local development, migrations and test runs; scratch scripts outside the repositories; documentation edits; and publishing the public synthetic dashboard from `docs/` to GitHub Pages. Commit and publish when the suites pass.
9. Still owner-approval gates — stop and ask before: creating or changing cloud services, hosted databases or billing; connecting banks, email, Google Sheets or the Executive Assistant; reading or writing owner workbooks; copying real statement content into either repository, a document, a prompt, a log or a test; making the private repository public or giving it a remote; **widening the page's network boundary beyond the one approved origin** — a second `connect-src` origin, another endpoint, any Supabase key (`anon`, `service_role` or otherwise), a hosted database key or a token in `docs/`. The boundary approved by the owner on 2026-12-28 is exactly: the Edge Function origin in `connect-src`, a bearer session token obtained from `/api/session`, and nothing else (`ARCHITECTURE.md` §8 as built). **Owner-approved amendment, 2026-12-28 (v0.14.0, M11):** email document collection was directed by the owner and is built as `ARCHITECTURE.md` §9 records — the private Storage bucket `financial-documents` in the existing Supabase project, the `/api/collection/*` routes behind the `PF_COLLECTION_TOKEN` function secret (401 with no token and with the owner's session alone), and the n8n workflow in the owner's existing n8n cloud workspace, imported **inactive**; an inbox is authorised only by the owner's own one-time OAuth/IMAP consent in n8n (blocker B-09). The page's network boundary is unchanged (one `connect-src` origin) and no key, token or credential enters `docs/`. The Dots summary interface stays planned only (B-10): no route is exposed until the owner approves its field list.
10. Report blockers explicitly: what is needed, why it blocks, and the smallest unblocking action for the owner.
11. **The dashboard sign-in password belongs to the owner and is never rotated during an update (owner instruction, 2026-12-31).** Deployments, redeploys, migrations, documentation edits and routine maintenance leave the username `user`, the owner's password and the credential store entry untouched; the password is set or changed only when the owner asks for it explicitly, and its value is never written into either repository, a document, a prompt, a log or a commit — it lives only in Supabase Auth and in the owner's encrypted credential store (`PF_OWNER_PASSWORD`). Supabase Auth's `password_min_length = 10` and `disable_signup = true` stay as they are.

## 4. Commands (run from the project folder)

```powershell
node --version            # expect v22.x
npm ci                    # installs Playwright 1.56.1 (dev only)
npx playwright install chromium
npm run register          # tools/register.cjs: re-embed the milestone register in docs/assets/app.js
npm test                  # public shell regression suite (browser + golden figures + register)
npm start                 # http://127.0.0.1:4173/personal-finance/
```

```powershell
cd 'd:\Personal Finance Private'
npm run test:core         # m3 (database, auth, backup restore) + private origin
npm run test:engines      # m4 imports, m5 rules/budget/reporting, pg adapter
npm test                  # everything above plus the shared reference-fixture comparison
```

- Run `npm run register` after editing the `ROADMAP.md` milestone table, the `TASKS.md` blocker table or the `CHANGELOG.md` current-version heading; `npm test` fails with `register is stale` when the embedded copy disagrees with the documents. `tools/register.cjs` is required for the suite and is tracked, so it must never be omitted from a commit.
- Expected public suite output: `PASS · ...` with the checks named in `tests/test.cjs`; the exact line is in `HANDOVER.md`.
- `tests/serve.cjs` asserts the exact `docs/` file list and rejects symlinks. Never add a file to `docs/` without updating that list and the README publication gate.
- Keep scratch and verification scripts outside both repositories (for example `%TEMP%`), as done in M1.
- `npm test` needs no network at runtime; only the one-off Chromium download does. The private suites need no install at all.
- Commit and publish are authorised (§3 rule 8): run the suites, `git add` only the intended paths, commit, then `git push origin main`. GitHub Pages republishes `docs/` from `main`; nothing outside `docs/` is published.

## 5. Definition of done for a milestone

1. Acceptance criteria in `ROADMAP.md` are met and evidenced with commands plus output.
2. `npm test` passes with no reduction in coverage.
3. No real data, secret or unapproved `docs/` file introduced.
4. `TASKS.md`, `ROADMAP.md`, `CHANGELOG.md` and `HANDOVER.md` updated in the same change.
5. Report covers: workspace location, files created/reviewed, test results, milestone status, blockers, recommended next action.

## 6. Code conventions in this codebase

- `docs/assets/*.js` are classic scripts: no modules, no bundler, no dependency. Compact single-purpose style, small pure helpers at the top of the file, `$()` for lookup, `check(ok, msg)` for validation failures.
- Validation is all-or-nothing: `parse()` then `stage()` throw before anything touches `ledger`. Keep that boundary.
- Row shape `{id, d, m, amount, cat}`; statement shape `{key, i, from, to, open, close, rows}`; snapshot version 2 in `localStorage` under `pf-demo-v2:<path>`.
- Tests are one Playwright script using `assert` and fixtures generated by the app's download buttons. Extend it; do not replace it with a framework. Golden figures are pinned in `tests/reference.json` (synthetic, generated from the demo's own `sample()` output) and asserted in the browser by `tests/test.cjs`; the private repository carries a byte-identical copy and its `tests/reference.test.cjs` asserts the engine against the same file, so the two implementations can only agree if both suites pass.

## 7. Two repositories

| Repository | Path | Holds | Remote |
| --- | --- | --- | --- |
| Public | `d:\Personal Finance Dashboard` | `docs/` (in-tab statement reader `assets/local.js` + synthetic demo), governance docs, `tests/test.cjs` + `tests/serve.cjs` + `tests/reference.json`, `tools/register.cjs`, `package.json` | `kevincreedycars-debug/personal-finance-dashboard`, branch `main`, published from `/docs` |
| Private | `d:\Personal Finance Private` | `engine/` (incl. `recognize.mjs`), `db/` (incl. `db/pg.mjs`, `db/vault.mjs`), `server/`, `private/`, private tests + `tests/reference.json`, `tools/backup-repo.cjs`, `tools/launch.ps1`, `Personal Finance.cmd`, its own `AGENTS.md`, `SUPABASE.md`, `DEPLOY.md`, `BACKUP.md` | local only; no remote is created without owner approval |

Rules: never copy private code, data, credentials or configuration into the public repository; never push the private repository to the public remote; the published files stay free of real data forever — the only real data that may touch Pages is a file the owner chooses in the upload control, processed inside the browser in the tab's memory and forgotten on reload (owner-approved amendment, 2026-12-28). `docs/assets/app.js` in the public shell is a self-contained browser demo, `docs/assets/local.js` is its in-browser reader, and `docs/assets/cloud.js` is the owner's live client for the Edge Function `pf` — it carries the function URL and no key, token or credential. `engine/` in the private repository is the authoritative implementation; the live dashboard runs that engine inside the function, and its suites pin the same golden figures as the public demo. The page stays the only public frontend (owner instruction 2026-12-28): `ARCHITECTURE.md` §8 records how it was wired (B-07). Never add a Supabase key, a database connection string or a second origin to `docs/`; the function's service-role connection stays a function secret on Supabase.
