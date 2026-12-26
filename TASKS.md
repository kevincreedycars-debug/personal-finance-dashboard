# TASKS.md · Outstanding tasks, statuses and blockers

Status values: **TODO**, **IN PROGRESS**, **BLOCKED** (owner action required), **DONE**, **WONTFIX**.
Only open work plus M1 closures are listed; completed history lives in `CHANGELOG.md`.

## 1. Blockers requiring owner intervention

| ID | Blocker | Blocks | Smallest unblocking action |
| --- | --- | --- | --- |
| B-01 | Repository owner, name, visibility, licence and intended audience not confirmed | M2 | Answer the M2 approval questions in §3 |
| B-02 | Permission to run `git init`, commit, create the remote and enable Pages not granted | M2 | Explicit approval of M2-P1 and M2-P4 |
| B-03 | Private backend hosting/runtime and database engine not selected | M3 | Choose provider, runtime and database, or approve a recommendation |
| B-04 | No approved redacted bank exports, and banks/currencies/account ownership unconfirmed | M4 | Provide approved redacted exports with opening and closing balances |
| B-05 | Budget tab, personal share, date locale and debt sign convention unconfirmed | M6 | Review the mapping questions listed in the private `Finance-migration.md` |
| B-06 | Executive Assistant boundary and non-sensitive field allowlist not authorised | M9 | Separate written authorisation when M9 is scheduled |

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

## 3. M2 · GitHub repository and synthetic dashboard deployment — PLAN READY, NOT STARTED

Prepared tasks. None may run before B-01 and B-02 are cleared.

| ID | Task | Status |
| --- | --- | --- |
| M2-P1 | Confirm with the owner: repository owner/name, visibility, licence, audience, permission to publish the synthetic shell | BLOCKED (B-01, B-02) |
| M2-P2 | Confirm no real data in any file, then run `git init` on the approved branch name | TODO |
| M2-P3 | Review the staged file list against the allowlist (expect 18 files) and scan text files for sensitive content | TODO |
| M2-P4 | Create the remote repository, push the reviewed commit, enable Pages from the approved branch with `/docs` | BLOCKED (B-02) |
| M2-P5 | Post-publish verification signed out: 404 for `README.md`, `tests/`, `package.json`; only same-origin assets load; system map and synthetic import work | TODO |
| M2-P6 | Record rollback instructions (revert to last reviewed commit, or disable Pages on suspected exposure) | TODO |
| M2-P7 | Update `TASKS.md`, `ROADMAP.md`, `CHANGELOG.md`, `HANDOVER.md` and mark M2 DONE | TODO |

M2 readiness notes:
- Working tree is clean against the validated baseline: all 12 archived files match byte-for-byte, and only the 6 governance docs are added.
- `.gitignore` was proven in a throwaway repository: 18 tracked files; `Finance-migration.md`, both zips, `node_modules/`, CSVs and unlisted `docs/` files are ignored.
- `tests/serve.cjs` asserts the exact `docs/` file list, so M2 must not add files there. `npm test` is green.

## 4. Later milestones

No tasks are opened for M3–M10 yet; their acceptance criteria are in `ROADMAP.md`. Tasks are opened per milestone once the preceding milestone is DONE and its blockers are cleared.
