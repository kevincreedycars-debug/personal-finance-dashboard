# Personal finance · Pages candidate
Open this folder in VS Code. See SETUP.md for the exact assistant prompt. This is the original offline prototype split into one static entry point and relative assets. No build, account or runtime dependency is required. Never use real data.

## Local preview
With Node 22, run npm start and open http://127.0.0.1:4173/personal-finance/ . Stop with Ctrl+C. Expand View system map. In Import next week, download River and Hill outside the project and select both together. Confirm the preview. Reload preserves the demo in localStorage on the same browser origin and path. Use one tab. Export an unencrypted JSON backup outside the project before clearing site data. Restore replays and reconciles all batches before replacing the ledger. Reset demo removes saved edits. If storage fills or another tab changes it, export unsaved work and reload. Downloaded files remain on disk.

## Browser tests
Run npm ci then npx playwright install chromium then npm test. Alternatively set CHROME to an installed Chromium executable before testing. The suite starts an isolated loopback server, uses browser-generated synthetic fixtures in temporary storage, verifies the file picker, rejection paths, cancellation, successful import, budget and category edits, periods, network requests and reset. It checks the docs file list and rejects symlinks. It cannot detect sensitive content manually inserted into allowed files. Review every diff. No CSVs belong in the repository.

## Publication gate · cleared 26 December 2026
1. Confirm owner, repository name, visibility, intended audience and permission to publish the synthetic shell. Treat all served bytes as public regardless of repository privacy. No real data even in private Git history, logs, screenshots, issues, test fixtures or URLs.
2. After approval only, review the exact staged files, run the tests and push the reviewed branch to the confirmed repository. Select Settings → Pages → Deploy from a branch → approved branch → /docs → Save. Only docs/index.html, docs/assets/site.css, docs/assets/app.js, docs/assets/local.js and docs/.nojekyll belong there. Never publish the repository root. Later pushes to that source can publish changes.
3. Open the resulting project URL signed out. Confirm the map and synthetic imports work, only expected resources load, and README and test paths are inaccessible via Pages. Revert a faulty change to the last reviewed version. Disable Pages if exposure is suspected.
[GitHub publishing source guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Publication record · 26 December 2026
- Repository: https://github.com/kevincreedycars-debug/personal-finance-dashboard (public, branch main, no licence, personal use). Pages: Deploy from a branch → main → /docs, HTTPS enforced.
- Live: https://kevincreedycars-debug.github.io/personal-finance-dashboard/ — signed-out check returned HTTP 200, four same-origin requests, zero page errors, working system map and synthetic import.
- Confirmed 404 on the deployed URL: README.md, tests/test.cjs, tests/serve.cjs, package.json, package-lock.json, SETUP.md, AGENTS.md, .gitignore.
- Rollback: revert the commit and push, or disable Pages if exposure is suspected (steps in TASKS.md §3.1).

## Trust boundaries
Pages serves code only. The browser generates fictional values, reads selected files locally and stores the working ledger in unencrypted browser storage. CSP blocks network connections. There is no login, analytics or server sync. Other scripts on the same origin can access these values. Paths are not security boundaries. A separate private deployment is required before real use. Keep this shell disconnected.
Use a separate protected origin for both private UI and API. Authenticate with an owner allowlist and secure HttpOnly SameSite sessions. Deny unauthenticated requests and enforce account ownership on every read and write. Verify cross-owner denial, CSRF protection and logout before launch. Limit Sheets access to the approved private workbook with server-side credentials kept in a secret manager. Do not send financial content to EA. Only separately approved public-safe qualitative text could cross that boundary unless private access is verified and additional disclosure explicitly authorised.
The fixed starting Sunday is 28 June 2026. WTD starts Monday, MTD starts on day one, rolling includes the closing day and 29 prior days. The monthly cap applies to all external debits and stays independent of the selected period. Savings here means cash surplus, including all external credits as income. Weekly comparisons use full Monday–Sunday periods. Category impacts equal prior spend less current spend. Positive income changes increase savings. This model does not handle investments, refunds, pending transactions, credit cards or partial weeks.

## Integration sequence before private use
1. Confirm banks, currencies, account ownership, desired period and budget categories. Obtain approved redacted exports with opening and closing balances. Never load them in this demo. Mock labels validate structure only and cannot authenticate provenance.
2. Add a versioned parser per export using a proper quoted CSV reader. Current restricted format has a MOCK header with bank, account, GBP, ISO start/end and opening/closing integer pennies. Then a column header and unquoted rows. River uses signed GBP, Hill uses separate debit/credit. Replace parse with adapters producing the same account, statement and row fields. Verify account against an owner-controlled registry and source against the original. Test missing dates, corrected exports, signs and overlapping weeks.
3. Keep stage as the all-or-nothing validation boundary. Current statement key uses bank/account/start for fixed weeks. Row IDs use bank/account/source ID. MOVE allows one equal opposite same-day pair. For production add file digest, immutable account UUID, period end and revision history. Queue missing IDs, overlaps, potential duplicate fingerprints, refunds and uncertain transfers for manual resolution. Never deduplicate solely on date and amount.
4. Replace ledger.push with an authenticated private database transaction. Enforce unique statement and row keys per owner, integer pennies, statement foreign keys, account-level locking and append-only review and budget revisions. Encrypt storage and backups, isolate secrets, omit raw rows from logs, test restore and cross-owner denial. Keep demo data separate.
5. Check House Budget and Organiser mappings read-only with permission. Compare one closed period against authoritative figures. Prefer the private ledger for transactions. If Sheets is selected, verify restricted sharing and test idempotent keyed writes in a private staging tab, RAW values and read-back reconciliation before any approved sync. Leave Organiser NW untouched.
6. Later isolate business records by entity, pair owner draws to avoid double-counting turnover. Keep EA disconnected. Any future cue needs separate authorisation and a non-sensitive allowlist. No financial records on a public deployment.


## Local rules and wealth
Correct categories applies an exact case-sensitive description rule to all matching debits except transfers. Review reverses a rule and returns matches to the queue. Net wealth here covers only the two cash balances less the manually entered aggregate amount owed. Set total debt at each Sunday close, including cards and loans once. Earlier values carry forward until the next update. The chart starts at the prior close and shows daily cash reconstructed from the ledger less the last known debt. No property valuation, interest accrual or loan principal split is inferred. Do not treat this as full net worth. Use synthetic figures only.

The parser is deterministic and runs entirely in the browser. Support additional CSV bank layouts only after testing redacted examples. Later PDF adapters should extract text locally by known template, require manual verification for scanned pages, and reject mismatched totals before staging. No LLM calls.

## Local baseline validation · 26 December 2026
- Continued the supplied Pages candidate; no Git repository or remote was created.
- Fixed the missing `docs/assets/local.js` Git allowlist entry.
- Corrected the wealth chart's vertical scaling and added a regression check for all reporting periods.
- Node 22.24.0: clean dependency installation and full Playwright test suite passed with Chromium 141. Preview started at the documented project path. System map and dashboard inspected at desktop and mobile widths; no horizontal overflow. The original OS Chromium wrapper did not work in this environment; Playwright's bundled headless Chromium did.
- Next: confirm the GitHub owner and repository name before publishing the synthetic shell. Separately obtain approved redacted exports and confirm budget/NW mappings before private integration. The demo is not an authenticated finance service, and no real data, credentials, workbook contents or external integrations are included.
