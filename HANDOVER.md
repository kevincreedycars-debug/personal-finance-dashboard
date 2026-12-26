# HANDOVER.md · Current project state

Last updated: 2026-12-26 · Milestone: **M1 DONE**, M2 prepared and blocked on owner approval.

## 1. Where things are

- Workspace: `d:\Personal Finance Dashboard` (Windows, PowerShell, Node v22.19.0, git 2.53.0 installed but **no repository initialised**).
- Development baseline: `Personal-Finance-Pages-validated.zip`, SHA-256 `52EA30CAEB96E63917BC692181AC393FE4C7A8DD6C2B64D9700DBDDBEAA39001B`, extracted into the workspace; all 12 of its files are byte-identical to the workspace copies (version v0.1.1, see `CHANGELOG.md`).
- Superseded artefact: `Personal-Finance-Pages.zip` (v0.1.0), left untouched and ignored by Git. Safe to delete if the owner has no further use for it.
- Private worksheet: `Finance-migration.md` — never committed, never copied into `docs/`.
- `node_modules/` holds Playwright 1.56.1 only; Chromium 141 is installed in the user profile cache.
- Verification scratch scripts live in `%TEMP%` (`pf_m1_shots.cjs`, `pf_m1_spark.cjs`, `pf_gitcheck/`) — deliberately outside the repository.

## 2. Tracked file set (18 files)

Baseline (12): `.gitignore`, `README.md`, `SETUP.md`, `package.json`, `package-lock.json`, `tests/serve.cjs`, `tests/test.cjs`, `docs/index.html`, `docs/.nojekyll`, `docs/assets/app.js`, `docs/assets/local.js`, `docs/assets/site.css`.

Governance (6, added in M1): `AGENTS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `HANDOVER.md`.

Ignored by design: `Finance-migration.md`, both baseline archives, `node_modules/`, any CSV or backup, and any file added to `docs/` without an allowlist line.

## 3. Validation evidence (M1, all green)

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

No application code was changed in M1. The only baseline file edited is `.gitignore` (allowlist entries for the governance docs).

## 4. Known issues and notes

- None open. The two baseline defects found during inspection (missing `local.js` allowlist entry, invisible wealth chart) were already fixed by the validated archive and are reverified; see `TASKS.md` findings F-01–F-04.
- Local Node is v22.19.0; the validated archive's record cites v22.24.0. Both are Node 22 and behaviour matched.
- `tests/serve.cjs` fails the suite if `docs/` contains any file outside the six known entries — never add files there casually.
- The demo remains a synthetic-only prototype: no authentication, unencrypted browser storage, aggregate debt only, no partial weeks and no real statement formats.
- Do not run `git init`, create a remote, push, or enable Pages until the owner clears B-01 and B-02 in `TASKS.md`.

## 5. How to resume

```powershell
cd 'd:\Personal Finance Dashboard'
node --version      # expect v22.x
npm test            # expect the PASS line
npm start           # http://127.0.0.1:4173/personal-finance/
```

Then read `AGENTS.md` for the operating rules, `TASKS.md` for open work and blockers, and `ROADMAP.md` for the current milestone's acceptance criteria. Update this file at the end of every milestone.

## 6. Recommended next action

M2 is fully prepared but cannot start: ask the owner to clear B-01 and B-02 by confirming (1) the GitHub owner and repository name, (2) visibility, (3) licence, (4) intended audience, (5) explicit permission to run `git init`, push the reviewed tree and enable Pages from the approved branch with `/docs`. On approval, execute M2-P2 to M2-P7 in `TASKS.md` in order.

In parallel, and independently of M2, the owner can unblock M4 and M6 by confirming banks, currencies, account ownership and budget/net-worth mappings with approved redacted exports (`Finance-migration.md` lists the exact questions). Nothing else is required to keep working locally.
