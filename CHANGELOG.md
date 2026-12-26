# CHANGELOG.md · Version history

Format: version, date, source archive or change set, then Added / Changed / Fixed / Verified.
Money and dates always refer to synthetic demo data unless a milestone states otherwise.

## v0.1.2 · 2026-12-26 · M1 development harness

Added — governance documentation, none of it published or served:
- `AGENTS.md` — permanent agent instructions, approval gates, conventions, definition of done.
- `ARCHITECTURE.md` — built components, deterministic engine contracts, trust boundaries, target architecture, open decisions.
- `ROADMAP.md` — milestones M1–M10 with dependencies and acceptance criteria.
- `TASKS.md` — blockers, M1 closures, findings, M2 preparation task list.
- `CHANGELOG.md`, `HANDOVER.md` — version history and current project state.

Changed:
- `.gitignore` — added explicit allowlist entries for the six governance documents (deny-by-default preserved). No other baseline file was modified.

Verified:
- All 12 files of the validated archive match the workspace byte-for-byte.
- `npm test` passes on the validated baseline, including the chart assertions added in v0.1.1.
- Allowlist proven in an isolated throwaway repository: 18 tracked files; `Finance-migration.md`, both baseline archives, `node_modules/`, CSV files and unlisted `docs/` files remain ignored.
- Desktop 1280×900 and mobile 380×850 verified: no horizontal overflow, no page errors, exactly four same-origin requests, system map shows built and planned chains.

## v0.1.1 · 2026-12-26 · validated baseline (`Personal-Finance-Pages-validated.zip`)

Archive SHA-256 `52EA30CAEB96E63917BC692181AC393FE4C7A8DD6C2B64D9700DBDDBEAA39001B`. Adopted as the development baseline for this repository; its own validation record is in `README.md`.

Fixed:
- `.gitignore` was missing `!/docs/assets/local.js`, which would have excluded a published asset from Git.
- Net wealth chart scaled y-values from raw pennies, placing every point outside the `0 0 640 110` viewBox so the trend line was invisible; now normalised by the value span. The peak label was also simplified.
- `tests/test.cjs` now asserts chart points stay inside the viewBox with full horizontal coverage and non-constant values, for all three reporting periods.

## v0.1.0 · 2026-12-26 · original Pages candidate (`Personal-Finance-Pages.zip`)

Archive SHA-256 `404D5A2FA7FDD7D4F5F13BC3B3AF922BA0C91E8AC926D3D2FFB47D0B4E9C12FC`. Superseded by v0.1.1; retained untouched in the workspace and ignored by Git.

Features: static single-page shell (`docs/index.html`, `assets/app.js`, `assets/local.js`, `assets/site.css`) with synthetic River (signed amounts) and Hill (debit/credit) statement layouts; deterministic all-or-nothing parse and stage validation with balance and transfer matching; browser ledger in `localStorage` with JSON backup and restore; deterministic categorisation plus review queue and learned exact-match rules; WTD, MTD and rolling 30-day reporting; monthly cap versus spending; net wealth trend with manual debt snapshots; Playwright regression suite and a static server that asserts the exact `docs/` file list.
