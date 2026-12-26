# HANDOVER.md · Current project state

Last updated: 2026-12-26 · Milestone: **M2 DONE**, M3 prepared and blocked on B-03.

## 1. Where things are

- Workspace: `d:\Personal Finance Dashboard` (Windows, PowerShell, Node v22.19.0, git 2.53.0).
- Repository: branch `main`, remote `origin` = `https://github.com/kevincreedycars-debug/personal-finance-dashboard` (public, no licence, personal use). Commit `44d406b` is the reviewed baseline.
- Live dashboard: `https://kevincreedycars-debug.github.io/personal-finance-dashboard/` — GitHub Pages from `main` + `/docs`, HTTPS enforced. Synthetic demo only: no authentication, unencrypted browser storage, never enter real data.
- Workspace colour: `.vscode/settings.json` sets `window.activeBorder` `#B76E92` and `window.inactiveBorder` `#7A4A62` for this folder only; other workspaces, global settings, the editor theme and the completion alerts are untouched. `.vscode/` is not allowlisted, so it is local-only and never published.
- Development baseline: `Personal-Finance-Pages-validated.zip`, SHA-256 `52EA30CAEB96E63917BC692181AC393FE4C7A8DD6C2B64D9700DBDDBEAA39001B`, extracted into the workspace; all 12 of its files are byte-identical to the workspace copies (version v0.1.1, see `CHANGELOG.md`).
- Superseded artefact: `Personal-Finance-Pages.zip` (v0.1.0), left untouched and ignored by Git. Safe to delete if the owner has no further use for it.
- Private worksheet: `Finance-migration.md` — never committed, never copied into `docs/`.
- `node_modules/` holds Playwright 1.56.1 only; Chromium 141 is installed in the user profile cache.
- Verification scratch scripts live in `%TEMP%` (`pf_m1_shots.cjs`, `pf_m1_spark.cjs`, `pf_m2_serve_check.cjs`, `pf_gitcheck/`) — deliberately outside the repository.

## 2. Tracked file set (18 files)

Baseline (12): `.gitignore`, `README.md`, `SETUP.md`, `package.json`, `package-lock.json`, `tests/serve.cjs`, `tests/test.cjs`, `docs/index.html`, `docs/.nojekyll`, `docs/assets/app.js`, `docs/assets/local.js`, `docs/assets/site.css`.

Governance (6, added in M1): `AGENTS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `HANDOVER.md`.

Ignored by design: `Finance-migration.md`, both baseline archives, `node_modules/`, `.vscode/`, any CSV or backup, and any file added to `docs/` without an allowlist line.

## 3. Validation evidence (M1 and M2, all green)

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
| Baseline fidelity | SHA-256 comparison of all 12 validated files | All identical |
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

No application code was changed in M1 or M2. Baseline files edited: `.gitignore` (allowlist entries for the governance docs, M1) and `README.md` (publication record, M2). `docs/` is byte-identical to the v0.1.1 archive, so the live site matches the validated build exactly.

## 4. Known issues and notes

- None open. The two baseline defects found during inspection (missing `local.js` allowlist entry, invisible wealth chart) were already fixed by the validated archive and are reverified; see `TASKS.md` findings F-01–F-04.
- Local Node is v22.19.0; the validated archive's record cites v22.24.0. Both are Node 22 and behaviour matched.
- `tests/serve.cjs` fails the suite if `docs/` contains any file outside the six known entries — never add files there casually.
- The demo remains a synthetic-only prototype: no authentication, unencrypted browser storage, aggregate debt only, no partial weeks and no real statement formats.
- Every push to `main` that touches `docs/` republishes the public site within a minute or two; review before pushing.
- Open finding F-05: the live system map still reads "publishing pending" (copy-only; deliberately not changed in M2, `TASKS.md` §3.2).
- Rollback steps for the deployment are in `TASKS.md` §3.1.

## 5. How to resume

```powershell
cd 'd:\Personal Finance Dashboard'
node --version      # expect v22.x
git status -sb      # expect ## main...origin/main, clean tree
npm test            # expect the PASS line
npm start           # http://127.0.0.1:4173/personal-finance/
gh auth status      # expect kevincreedycars-debug active
```

Live site: https://kevincreedycars-debug.github.io/personal-finance-dashboard/ · repository: https://github.com/kevincreedycars-debug/personal-finance-dashboard

Then read `AGENTS.md` for the operating rules, `TASKS.md` for open work and blockers, and `ROADMAP.md` for the current milestone's acceptance criteria. Update this file at the end of every milestone.

## 6. Recommended next action

M3 is prepared and blocked only on B-03: the owner picks the private backend. Recommended is option A in `ARCHITECTURE.md` §5.1 — Node 22 + Fastify + managed Postgres on a separate private origin, sharing the deterministic engine with the public shell, passkey sign-in behind an owner allowlist, secrets in a host secret manager, nightly encrypted backups with a tested restore. Option B (Cloudflare Workers + D1 + Access) is the zero-operations fallback. The owner needs to confirm: option A or B, host and region, passkey or magic link, and whether Google Sheets stays authoritative for budgets and net worth.

M3-P3 (extracting the deterministic engine into shared modules) can start immediately: it needs no decision and changes nothing public.

Independently, the owner can unblock M4 and M6 by confirming banks, currencies, account ownership and budget/net-worth mappings with approved redacted exports (`Finance-migration.md` lists the exact questions).

Do not push anything touching `docs/` without reviewing it first: `main` now publishes to the public internet.
