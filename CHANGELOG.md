# CHANGELOG.md · Version history

Format: version, date, source archive or change set, then Added / Changed / Fixed / Verified.
Money and dates always refer to synthetic demo data unless a milestone states otherwise.
## v0.23.0 · 2027-01-02 · The January 2027 directives on the page: baseline, plan, projections, action centre (O-26)

The January directives were engine work first; this is the version that puts them in front of the owner.
The page now says what the ledger can be read as at a date, what the Farnborough Budget sheet allocates,
what income and saving would look like from here, and — in a checklist instead of a paragraph of gaps —
what the data still cannot state. Nothing was invented to fill a hole: a figure that cannot be derived is
still shown as missing, and the two savings projections are shown side by side and never averaged.

Added (private):
- **`engine/baseline.mjs`** — `monthBaseline(ledger, date)` reads the position at a date: every account's
  latest known balance with its own date, assets, amount owed, net worth, and a status of `reconciled`
  only when every account is stated on the date itself, otherwise `partial` with each account's coverage
  gap spelled out in days. A balance the owner recorded by hand is a dated balance like any other and is
  never treated as a statement.
- **`engine/plan.mjs`** — `budgetPlan` reads the budget sheet as a plan rather than a set of limits: daily
  and monthly allocations per line, the shared bills, the caps with the date each takes effect and the
  label it was set under, totals for income, spending, saving, debt and duplicate cover, the committed and
  allocated totals, and the gap against income both before and after saving. A cap that is not in force for
  the month in question is not compared with anything.
- **`engine/projections.mjs`** — `incomeProjection` compares the annual income the owner directed with the
  income the sheet states and names the difference as its own figure; `savingsProjection` gives the same
  window two ways (the observed run rate net of one-off spend, and from the observed saving rate) with the
  median month, the months under water and the one-off total quoted; `projections` also carries the
  sheet-stated saving and a `setAside` block that holds the wedding and the honeymoon apart with **no**
  amount, because neither the sheet nor the ledger states one.
- **`engine/decline.mjs` `exceptionalSpend`** — one-off and exceptional months separated from the ordinary
  run rate, with the percentage of the window they account for.
- `db/store.mjs` `currentLiabilities` and `budgetLinesOn`; barrel exports; private `tests/o26.test.cjs`.
- **`server/app.mjs` `stateFor`** now carries `plan`, `baseline` and `projections`, and each budget cap
  with `effectiveFrom` and `label` so the page can say when a cap starts and where it came from.

Changed (public page):
- **`#ov-gaps` is gone.** It is replaced by `#ov-actions` (the action centre), `#ov-baseline` and
  `#ov-projections`.
- **The action centre is a checklist**, derived from the payload: each line is what the data cannot yet
  state, what would close it, and whether it is done — a ticked line quotes the figures that closed it, an
  open line names the smallest action that would. The median-month line quotes both savings projections
  rather than picking one, and the cap line says from which date the comparison runs.
- **The baseline card** states the position at the baseline date with the partial/reconciled label, the
  account table behind it, and the owner's own net-worth sheet quoted beside it with the difference named
  as unreconciled rather than explained away.
- **The projections card** shows income against the directed annual figure, the observed-month table, the
  exceptional-spend table, the savings projections side by side, and the wedding and honeymoon held apart
  as "no amount stated".
- **The Budget page reads the plan** (`renderPlan`, called from `renderBudget`): plan totals, the D/M
  allocation table, shared bills, caps with the lines each is built from, a note where no cap exists for a
  category, and every line of the sheet behind a folded *details*.
- **A `CAPS START <date>` banner** appears on the Budget page when caps exist but none is in force for the
  month on screen, and the budget-versus-actual chart carries the matching hint; each cap line prints the
  date it starts.
- **The accounts table gained a "Recorded balance" column**, with a hint naming any balance the owner
  recorded by hand that is dated after the last statement — the card balance at the baseline date is
  therefore visible and explained without pretending a statement exists.
- The empty inbox table now states the consent order plainly: nothing is read from mail until the owner's
  one-time sign-in is finished, the first **Scan now** reads the last 24 months of attachments, the daily
  06:00 UK run takes over after that, and attachments only are read.
- `docs/assets/site.css`: the checklist styles (`.check`, `.mark`, `li.open` / `li.done`) and the three new
  card headers.

Verified:
- Private `npm test` exit 0 with `tests/o26.test.cjs` and the updated `stateFor` budget-shape assertion;
  the function redeployed through the credential runner and read back live — `plan`, `baseline` and
  `projections` present, the baseline `partial` with the card's dated manual balance and the bank
  statement's eight-day gap named, caps carrying `effectiveFrom` and `label`.
- Public `npm test` PASS: `tests/test.cjs` asserts the three containers exist, `#ov-gaps` does not, and the
  asset request list, CSP and golden figures are unchanged.
- An offline probe of the published page against the saved payload rendered every new block with
  `ERRORS: none`, 7 open and 1 done action lines, and 13 tables.

## v0.22.1 · 2027-01-02 · The statement write path proven on a disposable PostgreSQL (O-27)

The 2027-01-01 rule keeps the owner's live ledger read-only for verification, so the write paths had
to be proven somewhere else. They are now proven against a real PostgreSQL — disposable, in process,
never the live project — through the hosted function itself.

Fixed:
- **`server/intake.mjs` `planIntake` read a whole upload against the ledger as it stood before the
  request.** Every file was read with `readItem` and all candidates were judged in one
  `E.planImport` call, so an earlier file's acceptance never reached the ledger the next file of the
  same upload was read against. Two consequences, both found while building this version's suite: two
  consecutive weeks of one account uploaded together were refused (`week_gap`, or a statement that did
  not open where the chain had closed), and a file lying inside a period an earlier file of the same
  upload had accepted was not recognised as already covered. `planIntake` now walks the files in the
  order they were chosen and folds each accepted statement into the in-memory ledger the next one is
  read against (`chainAccepted`: digests, statement key, account state, row keys, fingerprints, and the
  coverage entry with `pending: true` so the summary still reports the account as not yet registered).
  `E.planImport` is unchanged. (`TASKS.md` F-66.)

Added:
- **Private `tests/write-path.test.cjs` (route-level, off the live ledger).** The hosted handler —
  `createHosted` with the real mailer, memory storage and collection token over a loopback server —
  against a **disposable PostgreSQL** (PGlite in process) with all eleven hosted migrations applied by
  `db/pg.mjs`, signed in through `/api/code` and `/api/session` like the page. 32 requests, every
  fixture synthetic and written inside the file. Section 0 proves the planning rule on its own
  (`duplicate_fingerprint`); §1 that `/api/intake/check` writes nothing and `/api/intake/confirm`
  writes one statement · 2 rows · 1 account (`cash 293886`, `integrity true`); §2 a `pdf/2` statement
  read out of printed x positions, a closing balance that disagrees with the walk refused `400`, the
  next period chained onto it, a gap refused `['rejected','week_gap']`; §3 one upload of three files
  planned **in order**, the third `skip`/`already_covered`; §4 an export that straddles the chain
  trimmed to its new days (`2026-08-29→30`, overlap `{rows:3, from:'2026-08-26', to:'2026-08-28'}`)
  with the account opening where the chain closed; §5 two consecutive weeks in one upload chained
  `226246→223000→221180` with `statement_chain_check` returning no violations; §6 a duplicate file
  skipped and writing nothing, and a corrected export of the same statement key opening a
  `corrected_export` review item with no row or balance change; §7 the collection API — `401` with no
  token and with the owner's session alone, `POST /api/mailbox` registering `gmail-main`, a statement
  already in the ledger stored with `parseStatus: 'stored'`, `reconcileStatus: 'reconciled'` and
  `reviewReason` matching `^Already in the ledger: …`, the same email twice reporting
  `duplicate: true, stored: false`; §8 the final state — accounts `Amex/Platinum −5794`,
  `Halifax/Acct-5678 220860`, `Hill/Saver 89440`, `cash` = `220860 + 89440 − 5794`, `integrity true`,
  counts `9/18/3`, 1 review, 2 documents, both PostgreSQL integrity views empty, and the log free of
  the sign-in code, every description and every amount. In `npm test` and available alone as
  `npm run test:write-path`; prints `SKIP` without `@electric-sql/pglite` installed, exactly like the
  existing hosted suite. Private `npm test` exit 0, 21 suites.

Verified:
- **Function `pf` redeployed ACTIVE at version 29** (`2027-01-02 11:56:36` UTC) carrying the batch fix;
  no secret, migration, function secret or Supabase Auth setting changed (the owner's password and
  username were untouched).
- **Live and read-only, against the owner's own ledger:** a three-file `/api/intake/check` for an
  unregistered synthetic account — week 1 accepted at the declared opening `25000` and closing
  `33766`, week 2 accepted and opening at `33766`, periods `2027-01-25→27` then `2027-01-28→31`, the
  third file (week 1 again) `skip`/`duplicate_file` — with the `/api/backup` fingerprint and
  `/api/state` counts byte-identical before and after: `ALL OK · 7 live read-only checks`, exit 0. No
  route that writes a financial row was called. Record: private `HANDOVER.md` §0.12, `DEPLOY.md` §10.9;
  the test is described in `ARCHITECTURE.md`.
- **Next:** `TASKS.md` O-26 — the remaining January 2027 directive items.
## v0.22.0 · 2027-01-01 · Any financial document uploaded from the dashboard (PDF, CSV, XLS, XLSX, TXT)

Owner directive (January 2027): the CSV-only upload must take any financial document, work from a
phone, keep every file private, and never let one bad file block a batch.

Fixed:
- **Why a statement PDF chosen on a phone could not be read.** `docs/assets/cloud.js` read every
  chosen file with `File.text()` and posted `{name, text}` to `/api/intake/check`. A PDF or a workbook
  read as text is destroyed before it is ever sent (every byte above `0x7F` becomes `U+FFFD`), and the
  file control itself offered CSV alone (`accept=".csv,text/csv"`). Both are corrected: a CSV export
  keeps the statement path, everything else leaves the page as bytes.
- **Two defects found by the live verification and fixed in `server/collection.mjs`** (private
  `HANDOVER.md` §0.11.1). `csvLayout()` returned the layout summary's object rather than its id, so a
  CSV whose filename carried no cue word was typed `other` instead of `bank_statement`; it now returns
  `file.layout.id`. And a document for an account that is not in the ledger was written with that
  `accountKey`, which the store's `updateDocument` refuses — a `400` after the file had already been
  stored, leaving no review reason. `linkedKey(f)` (`f.account.registered ? f.account.key : null`) is
  now used in every branch, so such a statement answers `200` with `parseStatus: 'needs_review'`,
  `accountKey: null` and the reason `"<Account> is not registered yet — register it in Upload, then
  import <file>"`, and imports nothing.

Added:
- **`POST /api/documents/upload`** (private `server/app.mjs`): one document per request, base64 in the
  body, inside the same bearer session and `x-pf-csrf` header as every other write, `UPLOAD_BODY` cap
  `ceil(8 MB × 4/3) + 64 KB`, delegating to `receiveDocument({source:'manual'})`. The bytes travel
  only inside the session the page already has: no Storage URL, bucket name, key or second origin
  reaches `docs/`, and the CSP string is unchanged (`tests/test.cjs` asserts it verbatim).
- `server/collection.mjs` threads a `source` (`'email'` on the n8n collection routes, `'manual'` on
  the dashboard route) through every `putDocument` / `addSource` instead of hardcoding `'email'`; a
  `.xls` is stored as `application/octet-stream` (the document `mime` check has no
  `application/vnd.ms-excel`); the unsupported-statement review reason now says whether a PDF text
  layer was actually read.
- `engine/documents.mjs` `sniffDocument` recognises an OLE2 workbook named `.xls` (`{kind:'xls'}`) and
  printable text under those names (`{kind:'text'}`) instead of refusing both outright.
- **The page** (`docs/index.html`, `docs/assets/cloud.js`): the control offers PDF, CSV, TXT, XLS and
  XLSX — extensions plus the MIME types Android, iOS and desktop browsers report for them — and stays
  `multiple`. A `.csv` name takes the statement path as before (`/api/intake/check`, the opening-balance
  prompt, **Confirm and import**). Every other file is read as bytes, base64-encoded in 8 KB chunks and
  sent one at a time; the card below the batch shows what the engine made of it — document type,
  institution, account, size, MIME type, and the engine's own review reason — with a duplicate named
  as already in the library (same SHA-256) and a refusal (`.exe`, a damaged or empty file) shown in the
  engine's words without stopping the batch. A file over 8 MB is refused in the page before anything is
  sent, and the library redraws once a batch has stored any document. If the deployed function does not
  serve the route yet, the page says the function needs its next deployment rather than blaming the file.
- `tests/documents.test.cjs` (private): session, CSRF and base64 validation on the new route, PDF, CSV,
  `.xls` and text-document classification, duplicate by hash, a refused `.exe` and a byte-for-byte
  download through the session. A later case — `PASS · CSV statements: typed from the layout the
  recogniser read, unregistered accounts kept for the owner` — pins the two live defects: a cue-less CSV
  is `bank_statement` / `Monzo` / `needs_review` with `accountKey null` and the unregistered-account
  reason, no rows added; the CRLF re-export of an already-imported week is `stored` / `reconciled` /
  `/Already in the ledger/`, no rows added.
- `tests/test.cjs`: the renamed section and button, the accept list, `multiple`, and static pins that
  only a `.csv` name is read as text, that the bytes are chunked into base64, and that the client
  ceiling is the engine's own 8 MB.

Changed:
- Section heading and button: **Upload statements and documents**, with one paragraph saying what
  happens to each format and that nothing but your own dashboard is contacted.

Known limit:
- The new route needs document storage, which the hosted function has and a bare local server does not:
  locally a non-CSV upload answers `400 Document storage is not configured` and a CSV export still
  imports through `/api/intake/*`.

Verified:
- Private `npm test` exit 0 — 20 suites, including `documents` (new cases), `hosted`, `local-mode`,
  `n8n`.
- Public `npm test` exit 0 — CSP unchanged, five same-origin requests, no request to any other origin.
- **Live (2027-01-01):** Edge Function `pf` redeployed through the private credential runner
  (`tools/deploy-edge.cjs`) and `supabase functions list` shows it **ACTIVE at version 28**. A scratch
  probe outside both repositories then ran **33 checks, `ALL OK`, exit 0** against the owner's own
  ledger — sign-in; a synthetic PDF stored once, classified `utility_bill · Octopus Energy`,
  duplicate by hash refused, downloaded byte-for-byte through the session, `401` without a session,
  bucket not public; `/api/intake/check` reading a CSV as a statement and writing nothing; a CSV
  statement for an unregistered account waiting unlinked with its review reason; a mixed batch (`.txt`
  read as text, `.xlsx` and `.xls` kept for review, `.exe` refused with nothing stored, statement PDF
  text layer read); `/api/import/preview` refusing an unregistered key and reading 3 rows for the
  owner's registered key, writing nothing. The ledger was byte-identical before and after
  (`accounts=2 statements=1 rows=665 documents=0`, backup fingerprint `1d33f0cbc15c…`, 7 gaps) and the
  probe's 7 document rows and 6 stored objects were deleted afterwards — the bucket lists `0 objects`.
- **The incident and the rule that follows it.** The first live run of the day appended 8 synthetic
  probe rows to the owner's ledger (with a statement and a revision). They were removed by the
  owner-approved repair, which ran a dry run first, deleted only the probe's own ids and asserted the
  ledger back to its baseline with the backup fingerprint unchanged. From 2027-01-01 **no synthetic
  financial data is written to the live ledger**: live verification is read-only (upload → read the
  engine's verdict → preview → delete the probe's rows and objects → prove the baseline), and the
  write paths (`/api/intake/confirm`, `/api/import/profiled`, mixed-batch imports, a chained statement)
  are proven on an isolated or disposable database. Full record: private `HANDOVER.md` §0.11.1,
  `DEPLOY.md` §10.8.


## v0.21.1 · 2026-12-31 · Dashboard password set at the owner's direction; B-14 cleared

Owner instruction: set the dashboard password to the value the owner chose (at least ten characters, so
the project's own policy accepts it), clear B-14, verify sign-in live on desktop and mobile, keep the
session persistent, and never rotate the password during future updates.

Changed:
- The owner's Supabase Auth password was set to the value the owner specified, through the documented
  admin update with the service role (`PUT /auth/v1/admin/users/{id}`, run from the credential runner;
  Supabase Auth answered `200`). The username stays `user`; the project's `password_min_length = 10` was
  **not** lowered and `disable_signup` stays `true`. The value is not written into this repository or the
  private one — it is held by Supabase Auth and, for the operator, in the owner's encrypted credential
  store only.
- `TASKS.md` B-14 is **CLEARED 2026-12-31**: the password the owner asked for exists, the gate accepts it
  and no policy changed.
- `AGENTS.md` §3 gains **rule 11**: the dashboard password belongs to the owner and is never rotated as
  part of a deployment, redeploy, migration, documentation edit or routine maintenance; it is set or
  changed only on the owner's explicit instruction and never recorded in either repository.
- Nothing else changed: no page file, no client code, no migration, no route, no boundary. Row level
  security, the one `connect-src` origin, the bearer plus `x-pf-csrf` transport and the login rate limit
  are as they were; the session is still `localStorage['pf-live-session-v1']`
  (`{token, csrfToken, username, kind}`) and is still remembered between visits.

Verified:
- Live function, through the credential runner (statuses only printed): `user` with a wrong password →
  `401 Incorrect username or password`; `finance-admin` with the owner's password → `401`;
  `user` with the owner's password → `200` with a session token and CSRF token; `/api/logout` with the
  CSRF header → `200`.
- The published page, fresh Chromium, **desktop 1280×900 and a Pixel 7 viewport**: the gate is the one
  Username/Password/Sign in form; a wrong password answers `Incorrect username or password` with `#app`
  still hidden and nothing stored; `user` with the owner's password signs in (`Signed in as user`,
  overview tiles drawn); a reload keeps the **same** session token with the gate hidden; the page fits
  the viewport; **Sign out** clears `pf-live-session-v1`; zero page errors — desktop and mobile alike.
- Public `npm test` exit 0; private `npm test` green.

## v0.21.0 · 2026-12-31 · Username-and-password sign-in restored; passkeys withdrawn from the page

Owner instruction (urgent): the passkey process is rejected. Restore the simple username-and-password
login interface on the existing Supabase password grant, map the temporary username `user` to the
existing authorised owner account, validate the credentials server-side, keep every credential out of
the page and out of Git, remember the session on desktop and mobile, remove passkey setup, device codes
and email verification from the normal login interface, keep the database access restrictions and the
login rate limiting, and preserve every record and every feature. No statement, balance, row or rule
changed; the engine, the ledger and the migrations are untouched.

Changed:
- **The gate is the form again.** `docs/index.html` `<article id=signin>` is one form, `#signin-form`:
  `#si-user` (`autocomplete=username`), `#si-pass` (`type=password`, `autocomplete=current-password`) and
  **Sign in**. `#si-passkey`, `#setup-form`, `#si-setup`, `#si-setup-go`, `#si-setup-status`,
  `#device-form`, `#si-code`, `#si-code-go` and `#si-device` are gone, so the gate asks for no passkey,
  no setup code, no device code and no emailed code.
- **`docs/assets/cloud.js` posts the form to the existing grant.** `signIn(username, password)` posts
  `{username, password}` to `/api/session` — v0.13.0's mechanism, unchanged on the server. The passkey,
  setup-code and device-code paths, the WebAuthn helpers and the Passkeys block are removed from the
  page. The session is written exactly as before: `{token, csrfToken, username, kind: 'password'}` under
  `localStorage['pf-live-session-v1']`, so the session is remembered on desktop and mobile and the
  password is never stored in the browser or in a file.
- **Devices** keeps the record of every device authorisation with one press to revoke it; the page no
  longer issues a code.
- **Private repository:** `PF_OWNER_USERNAME` is set to `user` as a function secret and the code default
  in `hosted/edge/index.ts` is `user` (it was `finance-admin`); `server/hosted-auth.mjs` relays Supabase
  Auth's own 429 on the token endpoint as `429 Too many attempts — wait a minute and try again` instead
  of reporting a wrong password. The function was redeployed. Database access restrictions are
  unchanged: row level security on every table, `anon`/`authenticated` revoked, the service role only
  inside the function; the wrong username is refused before any Auth call and Supabase Auth still
  decides every password.
- `tests/test.cjs` asserts the restored gate (two inputs and one button, both labels, `type=password`,
  `autocomplete=current-password`), the absence of every passkey, setup-code and device-code element,
  and that `cloud.js` posts `{username, password}` to `/api/session`, names only the one origin and
  carries no key, token or credential literal.

Password — **the requested temporary password cannot be set, and no policy was weakened:**
- The project's own password policy refused the requested temporary password: Supabase Auth answered
  `422 — Password should be at least 10 characters.` on the admin update. Reported, not worked around —
  the project-wide minimum length was **not** lowered and no other password was substituted (the
  requested one is deliberately not written into this file). The owner's existing password is unchanged
  and is the password that works with the username `user`.
- `TASKS.md` B-14 carries the owner's decision: keep the existing password, or name a replacement of at
  least ten characters to set through the same admin update.

Verified:
- Live function, through the finance credential runner (statuses only printed): `user` with a wrong
  password → `401 Incorrect username or password`; `finance-admin` with the owner's password → `401`
  (only `user` is mapped now); `User` with the owner's password → `200` with a session token and CSRF
  token; `/api/logout` with the CSRF header → `200`.
- `npm test` (public) exits 0 with the restored-gate assertions; private `npm test` is green.
- The published page (commit `89049b1`) was verified live afterwards in a fresh desktop Chromium
  session and in a Pixel 7 viewport: the gate is the Username/Password/Sign in form only, a wrong
  username and a wrong password each answer `Incorrect username or password` with nothing rendered and
  nothing stored, `user` with the owner's password signs in, a reload keeps the session, **Devices**
  offers no code form, **Sign out** clears the session token, zero page errors. Detail in `HANDOVER.md`.
  The probe printed booleans and the page's own messages only — no password, token or figure.



## v0.20.0 · 2026-12-30 · Passwordless sign-in: the password screen is gone, a passkey replaces it

Owner instruction (urgent): remove the dashboard's username-and-password screen and the login friction
around it; use passwordless access such as a passkey, set up once **without** the existing password;
keep the financial database private; introduce no further password and no email-verification workflow;
preserve every record and every feature. Done on the same one-origin boundary — no new origin, no key
and no credential in `docs/`.

Added:
- **Passkeys (WebAuthn) on the published dashboard.** Private `db/passkey.mjs` verifies the
  authenticator's answer itself (CBOR, COSE key → JWK, ES256 / EdDSA / RS256 signatures, `node:crypto`
  only): registration is bound to the setup challenge, the page's origin and its host; sign-in is a
  signature over the authenticator's own data and the digest of the client data; a counter that goes
  backwards is refused. Only the **public** key is stored, so the database cannot be used to sign in.
  Migration `0011_passkey.sql` in both dialects adds `passkey`, `passkey_setup` (one-time setup code:
  hashed, ten minutes, five attempts, single use) and `passkey_login` (one-time sign-in challenge,
  five minutes), with row level security on, anon/authenticated revoked and no row ever deleted;
  `db/mirror.mjs` carries all three. `server/hosted-passkey.mjs` holds seven POST routes mounted
  beside the existing auth routes: `/api/passkey/setup-code`, `/setup`, `/enrol`, `/begin`, `/signin`,
  `/list`, `/revoke`. `tools/passkey-setup.cjs` (private) prints a one-time setup code from the
  owner's own PC through the credential runner.
- **One-time setup that needs no password.** A new device is enrolled with that setup code: the
  device makes its passkey (fingerprint, face, screen lock or password manager) and is signed in at
  once. A device that is already signed in adds a passkey in one press — **Devices → Set up a passkey
  on this device** — because the function issues the setup code to that session and nothing is typed.

Changed:
- **The sign-in gate has no username field, no password field and no Sign in submit.** It offers
  **Sign in with a passkey**, the one-time **Set up a passkey** code form and the existing one-time
  device-code form. `docs/assets/cloud.js` no longer calls `/api/session` or `/api/password` and
  sends no username or password; a passkey sign-in mints the ordinary hosted session (7 days idle,
  30 days at most) labelled `Passkey: …`, kept in `localStorage['pf-live-session-v1']` (token and CSRF
  token only). The **Devices** section lists every passkey with when it was added and last used and
  one press to remove it; a removed passkey is refused at its very next sign-in.
- The private origin's own password/code sign-in and the function's `/api/session` grant stay exactly
  as they were for the function's own pages and the private workspace — the published dashboard no
  longer exposes either.

Unchanged: every figure, account, statement, budget line, history row and section; the one
`connect-src` origin; `Authorization: Bearer` plus `x-pf-csrf` on every write; no key, token or
credential in `docs/`; no financial row in browser storage.

Verified: private `npm test` green including new `tests/passkey.test.cjs` (a software P-256
authenticator proves the genuine answer passes and every altered one fails, the store rules, and the
routes over a real PostgreSQL in process); public `npm test` exit 0 with the new gate assertions
(no password input, no username input, no `signin-form`, passkey routes on the one origin); Edge
Function `pf` redeployed and probed live; live browser enrolment and sign-in on desktop Chromium and
Pixel Android emulation; GitHub Pages serving v0.20.0 (details in `HANDOVER.md`).

## v0.19.0 · 2026-12-30 · Revised net-worth figures, the monthly review and Android Chrome verified

The owner supplied an updated net-worth sheet (Sep–Dec 2026), asked for a month-by-month reconciliation
of the apparent autumn decline that does not assume it is discretionary spending, and asked for the
private origin's device authorisation and a mobile multi-file upload to be finished and verified.
All three, with the owner's own rows only.

Added:
- **Monthly review** section on the published dashboard (nav `Monthly review`, `<article
  id=review-live>`): for any month in the last six — what the net-worth sheet states beside the
  current account's own net, the difference named **unexplained by this account**, money in and money
  out against the month before, the largest payments, payments to **cards registered here** (money
  moving to settle card spending that is not in the ledger until the card's statement is imported),
  payments seen in no other month of the window, rows marked `Transfer`, and a plain-English account
  of the month. Private `engine/decline.mjs` (`REVIEW`, `wealthReview(ledger, {stated, cards, t})`)
  computes it; `/api/state` carries `monthlyReview` and two more gaps (a month the sheet does not
  state, and a sheet whose next stated month does not open at the previous close).
- **Audited supersede for a revised historical figure** (private migration
  `0010_history_supersede.sql` in both dialects, `db/history.mjs`, `tools/import-history.cjs
  --reason`): the earlier row keeps its figures for ever and is marked superseded, the revised row is
  appended, and `history_revision` records prior and new net worth, actor, reason and moment. A
  changed figure with no reason is still refused. Revised figures are listed in **Net worth** on the
  dashboard with who revised them, when and why.
- O-09: device authorisation on the private origin — `#device-form` on `private/sign-in.html`,
  `#devices` on `private/index.html`, bearer token in `localStorage['pf-private-device-v1']`, and a
  device session cookie from `/api/device/enrol` so the device opens the private page without signing
  in.
- O-10: Android Chrome verification (Playwright Pixel 7 profile): two CSV exports in one upload
  checked and confirmed on the private origin, and the live dashboard's multi-file picker, one-time
  device code, persistent device session and revocation exercised on a phone profile.

Changed:
- The Oct, Nov and Dec 2026 monthly rows imported from the sheet as it now stands (`3` rows added,
  `62` already recorded, `5` skipped; the weekly block was already recorded through 11/10/26); the
  live monthly view states 11 of 12 months.
- `README.md` navigation list and **Monthly review** section; `ARCHITECTURE.md` §8.1 records the
  supersede, the review and the private origin's device cookie; `TASKS.md` B-11/B-12 narrowed, O-07
  partly closed, §11 opened for this change; register re-embedded at v0.19.0.

Verified: private `npm test` **87 PASS, 0 failures** (new assertions in `history`, `monthly`,
`private`, `m3`, `pg`, `hosted`); public `npm test` PASS; Edge Function `pf` redeployed and live
`/api/state` carrying `monthlyReview` with twelve months, eleven stated, one unstated, a chain-break
gap and one revoked device authorisation created and revoked by the mobile verification. **No month
total, balance, counterparty name or statement figure appears in this file** — `AGENTS.md` §3 rule 1.

## v0.18.0 · 2026-12-30 · Monthly performance: one line per month, and the newest month is the baseline

The owner asked to see how each month actually went — money in, money out, what was saved, what was
committed, and what their own net-worth sheet states beside the bank ledger — and to have the
August–November 2026 deterioration explained rather than described. The figures now come from the
engine, one row per calendar month, and the page renders them without calculating anything itself.

Added:
- **Monthly performance** section on the published dashboard (nav `Monthly`, `<article
  id=monthly-live>`): tiles for the baseline month (net, money in with its savings rate, money out,
  months on record), a month selector that explains any month, the whole record as one table (money
  in, regular income, one-off income, money out, committed payments, net, savings rate, what the sheet
  states, what is unreconciled, days covered), and a plain-English paragraph per month.
- Private `engine/monthly.mjs` (exported from `engine/index.mjs`, `MONTHLY = {incomeMonths: 3,
  movers: 5, largest: 3}`): `recurringIncome(ledger, {t, months})` — credits from the same description
  in at least three separate months inside the twelve-month window, median typical — and
  `monthlyPerformance(ledger, {stated, t})` — `income`, `spend`, `net`, `savingsRate`, `committed`
  against `variable`, `incomeRecurring` against `incomeExceptional`, `topOut` (three largest debits),
  `movers` (five biggest description changes against the month before, none for the first month),
  `stated` (opening, closing, change and `unreconciled = change − net`, null when the sheet is silent),
  `vsPrev`/`vsNext`, `coverage {days, of, complete}`, the newest month flagged `baseline` with
  `partial`. Transfers are excluded and money is integer pennies throughout; an empty ledger returns
  nulls, never zeros.
- `/api/state` carries `monthly`, and two gaps name what the model cannot resolve: one naming the count
  and the largest of the months where the sheet and the ledger differ, one when the baseline month has
  no stated figure (private `server/app.mjs` `stateFor()`).
- Private `private/index.html` + `private/assets/app.js` render the same section from the same state.
- Documentation: `ARCHITECTURE.md` §8.1 records the monthly model and device authorisation as built (one
  `connect-src` origin, bearer session only); `README.md` gains a **Monthly performance and authorised
  devices** section and the navigation list; `ROADMAP.md` M12 and `TASKS.md` §10 carry the criteria and
  the tasks. `npm run register` re-embedded the register — now 12 milestones and 13 blockers — and
  `tests/test.cjs` asserts 12 milestones plus `M12` in the progress tab.

Verified live (2026-12-30, Edge Function `pf` redeployed by `tools/deploy-edge.cjs`): `/api/state`
returns twelve months, 2026-01 → 2026-12, `from` 2026-01-02, `asOf` 2026-12-24, the newest month
flagged `baseline` and `partial`, the recurring committed list, the recurring income list, and the
gaps naming how many months the sheet and the ledger differ on (and the largest) plus the baseline
month's missing stated figure. Read from the owner's own rows only; nothing is estimated. GitHub
Pages now serves the register at v0.18.0 with the `Monthly` and `Devices` sections in the page.
**No month total, balance, counterparty name or statement figure appears in this file** — `AGENTS.md`
§3 rule 1: the owner reads them on the dashboard.

What the record says about the August–November deterioration (shape only, deliberately no figures):
- It is an **income** fall, not a spending rise. Committed outgoings barely moved all year at about the
  same monthly figure, and November's money out was close to August's.
  Money in fell, and the fall sits entirely in the two repeating credit streams — one of them swings
  widely from month to month, the other eased slightly — together with one-off receipts in August and
  none in November. Nothing in the ledger supports calling it a cost-of-living story.
- October's dip has a different cause: money out was near its highest of the year, nearly three-quarters
  of it not committed, and the largest single line was a card payment, the biggest debit of the year
  and far larger than the same payment the month after; income that month was well above average.
  November's spending came back near its usual level; its income was among the lowest of the year.
- The stated November change sits below the bank's own net for the month. That
  difference is named **unreconciled**, not explained: it cannot be derived without the card statement
  the owner has not yet imported (B-08) and the five skipped weekly statements (B-12), and a card
  repayment inside the bank ledger still counts as money out until that description is categorised
  Transfer (B-13).

Open, recorded rather than papered over: the net-worth sheet's stated months still stop at Aug 26 and
revisions have no supersede path (B-11); every row is still category `Review` and no budget line is
set, so category totals and budget-versus-actual are empty (B-13); the Amex statement and its opening
are still missing (B-08).

## v0.17.0 · 2026-12-30 · Persistent device authorisation: one code, once per device

The owner asked not to be asked for a sign-in code again on their own devices. A device is now
authorised once, with an eight-character code shown on a device that is already signed in.

Added:
- Private migration `0009_device_authorisation.sql` in both dialects (the `device_code` table and the
  `kind`/`label` columns on `session`), `device_code` added to `db/mirror.mjs` `TABLES`, and
  `db/auth.mjs` `requestDeviceCode`, `enrolDevice`, `deviceList` and `revokeDevice`. A device
  authorisation is a session row with `kind = 'device'`: idle for 90 days, dead after 365 days however
  often it is used, revocable on the device itself, from the owner's device list, or by a password
  change. The code lives ten minutes, is single use, allows five attempts, is never stored in clear
  (`sha256(ownerId + ':' + code)`), and its alphabet (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`) omits the
  characters that are easy to confuse between two screens. At most twelve live devices.
- Routes on the function: `POST /api/device/code` (signed in), `POST /api/device/enrol` (the code is
  the proof; the response carries that device's own session token and sets no cookie),
  `GET /api/devices`, `POST /api/device/revoke`. The bearer transport the published page already uses
  is unchanged, so no new origin, key or secret enters `docs/`.
- On the published page: a **Devices** section (nav `Devices`, `<article id=device-live>`) listing
  every authorisation with its label, when it was created, last used and revoked, which one is the
  device asking, an **Authorise a new device** button that shows the one-time code once, and a revoke
  button per device; and on the sign-in gate a device-code form (`#device-form`, `#si-code`,
  `#si-code-go`, `#si-device`) that exchanges the code for this device's own authorisation. A 401 now
  says the device is no longer authorised and returns the page to the gate with `endSession`.
- `tests/device.test.cjs` (private) plus updated m3/pg/hosted/private suites; `tests/test.cjs` gains
  the markup assertions and a source guard for the four device routes.

Verified live (2026-12-30): `/api/device/enrol` answers 400 for an unknown or short code, and
`/api/device/code`, `/api/devices`, `/api/device/revoke` answer 401 rather than 404 when not signed
in, so the deployed function is the build that carries the routes. Signed in, `GET /api/devices`
answers with no device authorised yet, and `POST /api/device/code` returns an eight-character code
usable for ten minutes; the probe session was logged out afterwards. No device was enrolled from
here on purpose: the first real authorisation is the owner's own, on the phone.

## v0.16.0 · 2026-12-29 · Inbox connections made one-click, and the collection path verified live

Owner priority work: activate automated financial document collection. The mailboxes themselves are
authorised in n8n by the owner's own one-time, read-only sign-in; everything else — the credentials
behind the workflow, the storage, the deployment and this page — is configured and verified.

Added:
- **Financial Documents → Inbox connections**: **Connect Gmail** and **Connect Outlook / Hotmail /
  Live** buttons. A press registers the inbox in the register the scan reads (`gmail-personal` /
  `outlook-personal`) and opens the n8n credential screen for that mailbox, where the owner signs in
  once; the page never holds an address, password or token. Each connected inbox is listed with its
  connection status, last successful scan, documents discovered, imported, needing review, its last
  run and an **Open n8n** link while it still waits for authorisation, with totals across inboxes
  above the table. The old by-key form is kept, folded under *Add an inbox by key*.
- The authorisation links arrive in `/api/state` (`inbox.links`), derived inside the function from its
  own secrets: the workspace address from the scan webhook URL and the two credential ids from
  function configuration. **No n8n address appears anywhere in `docs/`** — `tests/test.cjs` asserts
  that across every published file — and the page's network boundary is unchanged (one `connect-src`
  origin).
- Per-inbox totals across every scan (`discovered`, `stored`, `duplicates`, `imported`,
  `needsReview`, `scans`) in `/api/state`, from `mailScanTotals` in the private store.

Fixed (private repository, deployed and verified live):
- A document collected through the signed-upload route — the route the n8n workflow uses — was
  registered against its content-addressed path while its bytes stayed at the random `incoming/`
  path, so the original would not have downloaded. The canonical copy is now written from the bytes
  the function reads back and the incoming copy is removed; `tests/documents.test.cjs` asserts the
  stored path, the removal and a byte-identical download through the session.

Verified live (2026-12-29, Edge Function `pf` version 17, project `ykqwbtfcvvnzfyrvctsc`):
- Signed in as the owner through Chromium-free HTTP: `/api/state` carries `inbox.links` naming the
  Gmail and Outlook credential screens and `canScan: true`; `/api/collection/targets` answers 401
  with no token and with a wrong one, 200 with the collection token.
- Authenticated end-to-end on the live function, synthetic files only: a `pdf/2` preview read six
  rows from printed x positions (the v0.15.0 engine is deployed, not only committed), a `csv/2`
  preview read seven rows, and the full email path — signed upload URL, PUT to the private bucket,
  completion, one stored document, byte-identical download through the session, a second upload of
  the same bytes refused as a duplicate, the library and recent list showing it — then the probe
  document and its object were removed and the library, ledger and integrity check were back
  exactly as before.
- The n8n workflow `Personal Finance - Document Collector` (id `tdmLj5Kdp4NWKYrd`) is **active**
  with its Header Auth credentials bound to all five function calls and the webhook; a manual scan
  from the dashboard reached the webhook, authenticated (`PF Manual Scan Header`), called
  `/api/collection/targets` with the collection token and ended cleanly with no inbox registered.
  The IMAP branch is disabled in both the live workflow and the tracked JSON until an IMAP credential
  exists, and the workflow text's earlier mojibake is repaired.
- Private suite 17 files green (`PASS · …`, pg live half `SKIP` without `PF_PG_URL`); public `npm
  test` green.

Owner action remaining (blocker B-09 in `TASKS.md`): press **Connect Gmail** / **Connect Outlook /
Hotmail / Live** in the dashboard and complete the sign-in on the n8n screen that opens. The daily
06:00 UK scan then reads the last 24 months.

## v0.15.0 · 2026-12-29 · PDF statements addressed by where each column is printed (`pdf/2`)

Owner priority work in the private repository. A real bank PDF does not fill every column on every row
— the money column a row has no figure in is simply not printed — and its figures are right-aligned,
so a column *index* cannot address it. The new declared dialect `pdf/2` addresses each column by the
x position its layout prints it at. No real statement content is recorded in either repository; every
new assertion runs on synthetic files generated inside the suite.

Added:
- Private repository: `engine/pdf.mjs` gives every reconstructed line `xs` and `xe` beside `cells`
  (the rounded left and right edge of each cell in the page's own text space); `engine/profiles.mjs`
  accepts `pdf/2` — an integer anchor per column, `tolerance` (1–40, default 8) and `dateCarry` — and
  refuses `tolerance` and `dateCarry` on every other dialect while `filterColumn`/`filterValue` stay
  `csv/2`-only; `engine/adapters.mjs` `pdfAnchorRows` is the reader (a text column anchors on a cell's
  left edge, a money column on its right edge, nearest anchor of its kind within tolerance, two cells
  in one column refused, a figure within reach of no anchor refused as `Unmapped money cell` — never
  dropped, a leading `£` stripped before the strict penny grammar, and `dateCarry` letting a row
  inherit the date printed above it); `engine/stage.mjs` and `server/app.mjs` treat a `pdf/2` upload as
  binary exactly as `pdf/1`.
- Private repository tests: `tests/ingest.test.cjs` gains a synthetic anchored layout parsed through
  `parseProfiled` to six rows and the full statement shape (header, right-aligned figures, rows in both
  money columns, two rows carrying the date printed above them, a closing line), `xs`/`xe` pinned on
  the reconstructed lines, the statement identical with `open`/`close` undeclared, wrong opening and
  wrong closing refused, the same file without `dateCarry` refused, the `£`-stripped variant identical,
  another layout refused, and each refusal named; and a Type0/Identity-H fixture whose text is glyph
  codes read through the font's own ToUnicode CMap, on the page and inside a form XObject whose
  resources name a *different* font object, so the form's text can only be read with the form's map.

Verified:
- Private `npm test`: 17 suites, exit 0 (the pg live half SKIPs without `PF_PG_URL`); public `npm test`
  exit 0 with the register re-embedded for this version.

Still open: the pipeline rollout in `TASKS.md` (n8n credentials, workflow activation, owner mailbox
consent, the 24-month scan, payslip validation). A real statement's `pdf/2` profile is an
owner-confirmed declaration written per layout — a layout is never guessed.

## v0.14.0 · 2026-12-28 · Automated financial document collection (M11)

Owner milestone: collect financial documents from the owner's approved inboxes with n8n, keep every
original once in a private Supabase Storage bucket, reuse the statement engine for import and
deduplication, and show the library, coverage, inboxes, payslips and subscription analysis on the
published dashboard. Existing infrastructure only — no new hosting, no second project, no key in `docs/`.

Added:
- Private repository: migration `0008_documents` in both dialects (`document`, `document_source`,
  `mailbox`, `mail_scan`, `payslip`, RLS and owner policies, anon revoked), applied live; the private
  bucket `financial-documents` (created and probed by `tools/ensure-bucket.cjs`: service-role
  write/read 200, anonymous list 0 entries, anonymous read/write 400); `engine/documents.mjs`
  (recognition, classification, payslip reading, payslip reconciliation, missing periods, subscription
  analysis); `server/collection.mjs` and `server/storage.mjs`; the `/api/collection/*` routes behind a
  collection token and the owner routes `/api/documents`, `/api/documents/file`, `/api/document`,
  `/api/mailbox`, `/api/mailbox/scan`; `/api/state` gains `documents`, `mailboxes`, `payslips`,
  `subscriptions` and `statementGaps`; the n8n workflow `hosted/n8n/finance-document-collector.json`
  with its `README.md`, imported into the existing n8n workspace **inactive**; `tests/documents.test.cjs`
  and `tests/n8n.test.cjs`.
- This repository: **Financial Documents** tab (library with type/date/query filters, download and view
  through the session, Account coverage with missing periods and documents awaiting review, Inbox
  connections with last scan counts and **Scan now**), **Income & Payslips** tab (verified net pay apart
  from payslips awaiting verification, bank income credits kept separate), **Business Finances** tab
  labelled Under Construction, and Subscriptions now showing projected annual cost, trailing twelve
  months, next expected renewal and document-verified annual savings; `tests/test.cjs` extended for the
  new tabs, sections and the signed-out empty state.

Changed:
- Function secrets `PF_COLLECTION_TOKEN`, `PF_N8N_SCAN_URL` and `PF_N8N_SCAN_TOKEN` set in the project;
  the staging password was rotated (the earlier value had been exposed) and the new one delivered only
  through the owner's encrypted credential store. The register stays at the version of this change.

Verified:
- Private suites: 17 files, all passing (15 existing plus `documents` and `n8n`); public `npm test`
  exit 0. Live: migration `0008` applied (`document`, `document_source`, `mailbox`, `mail_scan`,
  `payslip` present); `/api/collection/targets` answers 401 with no token and 401 with the owner's
  session alone; signed in as `finance-admin`, `/api/state` reports the new fields (13 recurring
  payments, integrity true), `/api/documents` answers 0 documents, and **Scan now** reaches the n8n
  webhook, which answers 404 because the workflow is imported inactive (the honest answer until the
  owner authorises an inbox).

## v0.13.0 · 2026-12-28 · The published page is the owner's live dashboard (B-07 resolved, real data in the private database)

Owner priority directive, 2026-12-28: make the published GitHub Pages page the operational dashboard over
the existing Supabase project, with a simple username and password sign-in, a persistent session, real
financial data and a weekly multi-file upload. Implemented as directed, reusing everything already built:
the private repository's Edge Function `pf`, its engine, store, intake, history import and overlap trimming
are the whole backend, and the public page is now its client.

Added:
- `docs/assets/cloud.js`: the dashboard client. Posts `{username, password}` to `/api/session` on the Edge
  Function; keeps `{token, csrfToken, username}` in `localStorage['pf-live-session-v1']` (session token
  only — never a row, balance, description or report) so the owner stays signed in; presents the token as
  `Authorization: Bearer`; sends `x-pf-csrf` on writes; renders Overview (figures, budget and wealth
  verdicts, net-worth trend, income versus expenditure by month, spending by category, budget versus
  actual), Budget (editable monthly limits, month-to-date actuals, and the historical household budget kept
  separate), Transactions (search, per-row category, optional learned rule), Accounts (balances, source,
  last update, unknown marked unknown; record a balance; register an account), Net Worth (current
  reconciled figures apart from historical stated figures), Subscriptions (recurring payments) and Upload
  Statements (one button, several files, check then confirm, opening-balance prompt per file).
- `docs/index.html`: sign-in gate, the seven-section navigation, and the synthetic demo, in-tab reader,
  system map and progress register folded into `<details id=dev>`. CSP is now
  `default-src 'none'; style-src 'self'; script-src 'self'; connect-src https://ykqwbtfcvvnzfyrvctsc.supabase.co; form-action 'none'; base-uri 'none'` — one origin, no key.
- `docs/assets/site.css`: the v0.13.0 block (gate, status, over/under banners, bars, tables, forms).
- `docs/assets/local.js`: the D-17 correction — an export whose overlap is trimmed joins the chain at the
  chain's own balance, so the opening typed for the first import no longer refuses an extended card export.
- `tests/serve.cjs` and `.gitignore`: `assets/cloud.js` (seven `docs/` entries).
- `tests/test.cjs`: asserts the exact CSP, the gate and its labels, the seven nav items, nothing rendered
  while signed out, no token in storage, five same-origin requests, no call to the function while signed
  out, and a fresh-session in-tab card-overlap case pinning D-17. All earlier demo and reader assertions
  still pass.
- Private repository (engine, store and function, redeployed through `tools/deploy-edge.cjs`): the staging
  username (`PF_OWNER_USERNAME`, default `finance-admin`) in `server/hosted-auth.mjs` mapping to the one
  allowlisted address with Supabase Auth still deciding the password, and the session token returned in the
  JSON body; `Authorization: Bearer` accepted by `server/app.mjs` with CSRF still required on writes; CORS in
  `hosted/edge/index.ts` naming only `https://kevincreedycars-debug.github.io` (override `PF_PAGE_ORIGIN`)
  with a `204` preflight; `engine/recurring.mjs` (deterministic recurring-payment detection: same
  description, a debit in three separate months within a year, amounts within a quarter of the median);
  state gains `totals`, `budgetMonth`, `budgetCategories`, `recurring` and `accountKey` on each row.

Changed:
- The page's primary surface is the owner's dashboard; the synthetic demonstration and in-tab reader are
  no longer the primary product and live in the Development section. `#private-entry` is removed — there
  is no longer a separate hosted frontend to link to.
- `AGENTS.md` rules 1, 5, 9 and §7 amended (owner-directed, 2026-12-28): the page's network boundary is the
  one approved origin; the session token (not financial data) may live in `localStorage`.
- `ARCHITECTURE.md` §8 rewritten as built; `TASKS.md` B-04 and B-07 cleared, B-08 opened (the Amex export
  carries no running balance, so its opening is missing, not zero), new §8 with D-18–D-26 and F-36–F-40.

Verified:
- Private suite: 62 PASS, 1 SKIP (the pg live half without `PF_PG_URL`), exit 0 — including the new
  username/bearer assertions (`tests/auth.test.cjs`, `tests/intake.test.cjs`), the recurring detector
  (`tests/m5.test.cjs`) and the card-overlap case pinning D-17 (`tests/intake.test.cjs`). One intermittent
  failure the run exposed — two codes issued in the same millisecond tying on `created_at` (F-41) — was
  fixed in `db/auth.mjs` with strictly increasing timestamps, re-tested 5×, and redeployed.
- Public suite: `npm test` exit 0 — `PASS · project path, isolation, overview, periods, charts, accounts,
  imports, review, budget, debt, persistence, reset, backup restore, progress register, upload path, in-tab budget`.
- Edge Function redeployed (`tools/deploy-edge.cjs`, exit 0); live checks through the private credential
  runner: preflight `204` with `access-control-allow-origin: https://kevincreedycars-debug.github.io`;
  a wrong password and a wrong username both `401 Incorrect username or password`; sign-in `200` with a
  token; `/api/state` `200` with the bearer token and `401` with a bogus one; a request from another origin
  receives no CORS header; Supabase Auth `disable_signup` true.
- Live data (owner-directed, through the live API, never copied into either repository): both historical
  sheets were already imported (net worth 24 monthly + 38 weekly rows; household budget 59 items) and are
  shown; the owner's real bank export was accepted as `BANK/CSV` and imported (665 rows, one statement,
  integrity true); the American Express export was recognised as `AMEX/ACTIVITY` and its account registered
  with its opening **unknown** — the missing opening as at 2025-12-31 is B-08.
- Anonymous denial re-checked live with the anon key: every private table (`owner`, `account`, `statement`,
  `ledger_transaction`, history tables, `session`, `login_code`) answers `401` over Supabase REST, and the
  function answers `401` to `/api/state`, `/api/backup` and `/api/intake/check` without a session.
- Live page verification is recorded in `HANDOVER.md` §3 (row `v0.13.0 · live`): `LIVE v0.13.0 OK` at
  380×850 against the published URL — sign-in, twelve overview tiles, gaps, charts, transactions,
  accounts, historical net worth, household budget, subscriptions, budget inputs, a reload keeping the
  session, a duplicate re-upload skipped, the Amex opening prompt, zero overflow, sign-out clearing the
  page and the token, two hosts only and zero page errors. Commit `5b0470b` fixed the one defect that
  check found: long key-value values overflowed a 380 px viewport until `#app .kv b` was allowed to wrap.

## v0.12.0 · 2026-12-28 · Budget versus actual in the tab, and every chart redrawn from the same figures

The public page's **Read your statements** path now compares spending with the monthly limits the owner types
in the tab. A **Budget versus actual** section sits ahead of the category review queue: one row per spending
category (`Groceries`, `Travel`, `Home`, `Dining`, `Other`) with its editable monthly limit, the
actual spent this month, last month's complete-month figure and a tag — `LEFT £x`, `OVER £x` or `NO LIMIT` —
plus totals over the categories that carry a limit. A fourth chart panel, **Budget versus actual**, draws one
progress bar per limited category against its limit (over-limit bars marked). Changing a rule or a limit
recomputes the whole report and all four panels, so no chart can show a stale figure. Limits live in the same
session as the rows: integer pennies, never written to `localStorage`, never sent anywhere, forgotten on
reload. A category without a limit is reported as no limit, never as a zero guess; a limit that is not a
positive whole number of pounds is refused with `Nothing changed · Invalid pounds amount`.

Added:
- `docs/assets/local.js`: `BUDGET_CATEGORIES`; `limits: new Map()` on the session; `setLimit(state,{category,pennies})`
  (validates the category and a positive safe-integer pennies amount ≤ 999999900 before writing; `null` or 0
  clears); `budgetCompare(state, ledger)` — per category `limit`, `actual` (month to date, via
  `spendByCategory`), `last` (previous complete month), `variance`, `over`, plus the totals `limitTotal`,
  `actualTotal`, `remainingTotal`, `varianceTotal` and `spendTotal`, all through the engine's own
  `budgetForPeriod`, `stats` and `spendByCategory`. Exported from `ENG`.
- `docs/assets/app.js`: `upSetLimit`, `upBudget`, the `#up-budget` table (inputs `#up-lim0`…, Enter or blur
  commits), the budget bar panel in `upCharts` (`progress[data-budget]`); wired into `renderUpReport`.
- `docs/assets/site.css`: the v0.12.0 block (`progress.over`, `#up-budget` table and input widths).
- `tests/test.cjs`: an in-tab budget block — a limit on uncategorised spend, learning a rule moving the
  actual, a second limit, `-5` refused with `Nothing changed · Invalid pounds amount`, clearing a limit with
  `0`, `localStorage` byte-identical before and after, the `progress[data-budget]` count scoped to
  `#up-charts`, and, after a reload, the limits gone.

Changed:
- `docs/index.html`: the upload copy mentions monthly budgets typed in the tab; the footnote records that
  limits, like the rows, are forgotten on reload.
- `AGENTS.md` (owner-approved amendment, 2026-12-28): §3 rule 1 restated as *processing real financial data
  inside the browser is permitted; keeping it in a repository is not*; rule 9 adds connecting the public page
  to Supabase Auth, database or storage to the approval gates; §7 says the page stays the only public
  frontend and points at `ARCHITECTURE.md` §8.
- `ARCHITECTURE.md`: a trust-boundary bullet for in-tab processing, then §7 (the in-tab reader as built,
  deduplication, the budget, redraw-everything, tests) and §8 (prepared, not built: authenticated Supabase
  storage from this same page — the routes as they exist, why the page cannot call them today, the
  bearer-plus-CORS shape, what is rejected, the owner decisions).
- `HANDOVER.md`, `README.md`, `TASKS.md`, `ROADMAP.md`: the v0.12.0 state, evidence rows, blocker B-07 and
  the open findings this change recorded.

Verified: `npm test` exit 0 → `PASS · reference fixture self-check`, `PASS · reference engine parity skipped
(engine/ lives in the private repository; tests/test.cjs compares the browser against this fixture)`,
`PASS · project path, isolation, overview, periods, charts, accounts, imports, review, budget, debt,
persistence, reset, backup restore, progress register, upload path, in-tab budget`; zero page errors, four
same-origin requests, no `localStorage` write. Committed `d7ba83f` and pushed to `main`; the rebuilt Pages site
was then checked live from a scratch Playwright script (outside both repositories, `C:\Users\Public\pf-live-12.cjs`):
register `0.12.0`, B-07 listed in the progress tab, the upload → check → confirm path with two synthetic fixtures
(`Imported 2 statements · held in this tab only`, `£2,880.92`), a `Groceries` limit giving `LEFT £30.00` and one
bar, a learned rule turning it into `OVER £15.60`, a second limit on `Travel` (`Overall monthly limit · 2 set`,
`+£4.40`, two bars), `-5` refused with `Nothing changed · Invalid pounds amount` leaving both limits in place,
`localStorage` free of every description, account name and category, a reload forgetting the rows, zero page
errors, the same four same-origin files per load and no horizontal overflow at 380 px. The published CSP is
unchanged (`default-src 'none'`, no `connect-src`). No real data was used: every fixture is synthetic.

## v0.11.0 · 2026-12-28 · The public page reads your own statement exports in this tab

The public GitHub Pages page is no longer only a synthetic demonstration. It now opens with
**Read your statements**: choose American Express card and bank CSV exports together, **Check statements**
writes nothing and reports per file the layout it matched and the evidence for that, the account and its
basis (card / cash), the period and the balances it states, and what an import would do — `WOULD IMPORT`,
`NEEDS OPENING`, `SKIPPED` or `REFUSED` — with a card export that carries no running balance asking for the
one opening figure (`enter what Amex/Platinum stood at on 2026-08-20 in pennies`). **Confirm and save**
appends to a ledger held in the tab's memory only, and the report below renders income, expenditure, net
savings, savings rate, weekly and monthly wealth change, a this-week-versus-last-week explanation with its
drivers, the category review queue, learned rules and three chart panels for five reporting periods: cash
across the imported accounts (a line per day, reconstructed backwards from the closing balances the
statements state), income versus expenditure (bars per week or month) and spending by category (one bar per
category against the period total). The synthetic demonstration keeps working unchanged, demoted into a foldable
`<details id=demo open>` below the real path.

Everything is computed in the browser by `docs/assets/local.js`, a port of the private `engine/` — the same
intake (recognition, unknown opening balances, duplicate digests, overlapping periods), the same all-or-
nothing stage boundary, the same integer pennies and the same golden figures, so the two implementations
can only agree if both suites pass. **Nothing leaves the tab**: no network request beyond the four
same-origin assets, no `localStorage`, no server; reloading or **Clear this tab** forgets every row. A
`Transfer` rule set in the review queue takes card repayments and internal moves out of both income and
spending. No debt balance is recorded here, so the charts say so and "Net worth" equals cash.

Added (public repository):
- `docs/assets/local.js`: integer-penny money helpers, the Amex card and bank CSV readers with per-layout
  evidence, recognition and account proposal, duplicate-digest and overlap detection, `stage`/`importInto`
  with review rows and per-description rules, `summary`/`totalBalance`/`accountCoverage` for the five
  periods, `setRule`, and `debtAt`/`netWorthTrend` for the trend charts (`VIEWBOX`, `MAX_FILES`, `LIMITS`
  and `REASON` exported alongside).
- `docs/assets/app.js`: the upload block — `up` state, `h()` DOM builder, `upRequest`/`upCheck`/`upConfirm`,
  `upCard`, `renderUpload`, `renderUpReport`, `upCharts`, `upAccountRow`, `upPick`, `upTable`, the clear
  handler and the report-period change handler — mounted ahead of the demo, which is untouched.
- `docs/index.html`: `#upload` first, a `nav` (Upload / Report / Progress / Demo / System map),
  `#up-report`, `#up-charts`, the report-period `select#up-period`, the demo wrapped in
  `<details id=demo open>`, the owner-dashboard entry kept below the report, and the system map in
  `<details id=map>`.
- `docs/assets/site.css`: `#status,#up-status`, `.ufile`, `#up-files-list`, and `.ufile .kv b`
  (`white-space:normal;text-align:right`) so long account names wrap instead of overflowing at 380 px.
- `tests/test.cjs`: the upload suite — refusals (an empty file and a CSV whose running balance does not add
  up, both `REFUSED` in the reader's own words while the other two files still check), Check →
  Confirm, page-versus-engine figure parity (`£2,880.92` cash, `£2,000.00` income, `£119.08` expenditure,
  `£1,880.92` net, `94%`, `-£57.94` Amex), the five periods, SVG `viewBox` geometry, no `localStorage`
  write, duplicate re-upload reported `SKIPPED`, the Transfer rule through
  `select[aria-label="Category for AMEX PAYMENT"]` (`Category review · 2` → `Learned rules · 1`,
  `£1,942.06`, `97%`), reload and Clear both forgetting the rows, no extra network requests, and `fits()`
  at 380×850 — plus the `#demo` fold and the `#up-report` empty state.

Changed (public repository):
- `README.md`: a **Read your own statements in this tab** section, and the trust-boundary paragraph now says
  the upload section keeps rows in memory only while the published files still contain no real data.
- `HANDOVER.md`: the v0.11.0 state, the new page's entry in §1, four §3 evidence rows, a §4 note on the
  in-memory upload path, the §5 resume commands and a new first step in §6 (try the public page with your
  own exports — zero risk, nothing stored). One earlier sentence in §6 repeated a bank export filename that
  carries an account number; it now describes that export without the digits.
- Git history scrub (owner instruction, 2026-12-28): `main` was rewritten from the v0.10.0 commit forward
  so the digit-bearing `HANDOVER.md` blob no longer exists — the redaction now applies to v0.10.0 too — and
  force-pushed with lease. Only the three newest commits changed: `e5a0077` → `445a9c6`, `9c89975` →
  `f66f32c`, `4099ed3` → `bb118e5`; the tip tree is byte-identical (`e399dee`), author, committer, dates
  and messages preserved. Reflogs expired and `git gc --prune=now` run; a fresh GitHub clone scans 156
  objects with zero digit hits. GitHub itself can still serve a superseded commit by exact SHA (`git fetch`
  of `4099ed3…` succeeded) until GitHub purges its cache; only GitHub Support can force that.
- One Cline checkpoint ref (`refs/cline/checkpoints/1798300740564_0pi3c/2`) held an "untracked files"
  commit (`873191b`) carrying private-repository files — `engine/`, `db/`, `server/`, `private/`,
  `SUPABASE.md`, `tests/m3.test.cjs`, `tests/private.test.cjs` — in this repository's object database, from
  an early session in which the private folder was untracked here. It was local only and never pushed
  (`git ls-remote origin` lists `HEAD` and `refs/heads/main` only); that ref was deleted, reflogs expired,
  objects pruned, and `git rev-list --objects --all` now lists zero paths under those directories.
- `AGENTS.md` (owner-approved amendment, 2026-12-28): §3 rule 1 allows the published page to read the
  owner's exports at runtime into the tab's memory only; §7's public row and rules describe `docs/` as the
  in-tab reader plus the synthetic demo and require the published files to stay free of real data.

Verified: `npm test` → `PASS · project path, isolation, overview, periods, charts, accounts, imports,
review, budget, debt, persistence, reset, backup restore, progress register, upload path`; scratch scripts
(`%TEMP%`) that drive the engine port directly (`pf-parity.mjs`, `pf-parity2.mjs`, `pf-parity3.mjs`,
`pf-up.cjs`) and the page in Chromium (`pf-ui4.cjs`) print `PARITY OK` / `PARITY2 OK` / `PARITY3 OK` with
zero page errors and only the four same-origin requests. Not attempted: reading a real statement through
this page (B-04 still needs the owner's own export), and no real data was used anywhere.

## v0.10.0 · 2026-12-27 · Owner password sign-in, historical spreadsheets imported, overlap trimming, reports

The hosted dashboard (Supabase Edge Function `pf`, private repository) is now usable end to end by the
owner in Chrome: **sign in with email and password** (Supabase Auth decides; an emailed one-time code
remains the fallback and the way to set the password), the session persists between visits (7 days idle
sliding, 30 days absolute, `__Host-pf_session; HttpOnly; Secure; SameSite=Lax`), **Sign out everywhere**
revokes every browser, and changing the password revokes every live session. GoTrue sign-up is disabled
and its password minimum raised to 10. The two historical Google Sheets are imported read-only into the
new `history_*` tables (migration `0007`): the **NW** tab as 24 monthly and 38 weekly net-worth rows (the
sheet's own Net Worth is Current + Savings + Mortgage; the 36 weeks whose stated net worth differs from
cash less debt keep the difference in a residual column rather than being "corrected"), and the
**Farnborough Budget** tab as 59 household budget items in 8 sections whose 7 stated totals all equal
their own items. Neither original is ever written to. The upload path now reads the owner's two real
export shapes: the American Express `activity` export (exact header `Date, Description, Card Member,
Account #, Amount`, charges positive so figures are inverted, one liability account proposed) and the
main bank export (debit/credit/running balance, newest-first rows, amounts under a pound written `.50`,
account number read from its own column), and **overlapping exports are trimmed at transaction level**:
rows already imported are left out and counted, only the new days become the next statement, the file's
own running balance proves the boundary, and a file wholly inside the imported period is skipped with its
reason. `/api/state` gained named reporting windows (selected period, WTD, MTD, YTD, lifetime), spending
by category, budget versus actual, the latest import date per account and an explicit list of missing or
incomplete data; the dashboard renders them and keeps personal figures apart from the household sheet.

Live on 2026-12-27: function redeployed; **found and fixed a live blocker** — Supabase's edge gateway
rewrites `text/html` responses from Edge Functions on the shared `*.supabase.co` domain to `text/plain`,
so the hosted pages had been arriving as source text; the pages are now served as `Text/Html; charset=utf-8`
(media types are case-insensitive; Chrome renders them as `text/html` with scripts, styles and our CSP
intact) and are also well-formed XHTML — `DEPLOY.md` §10.5 in the private repository records the finding
and the durable alternatives (custom domain). Verified in Chromium: page renders, forms present, refusal
paths reach the server. Live `pg` checks passed against the project; the JSON backup restore drill passed.
Still unproven end to end: the owner's own first sign-in (the password is theirs to set) and email
delivery of the one-time code; `pg_dump` restore needs PostgreSQL client tools.

Changed (public repository):
- `docs/index.html`: the owner-dashboard banner says to sign in with the owner password (set once with a
  one-time code); the architecture flow names the password with the one-time code as fallback. Still one
  labelled outbound link, four same-origin requests and the unchanged `default-src 'none'` CSP.
- `HANDOVER.md`: hosted state, suite counts (private: fifteen suites, 61 PASS + 1 SKIP) and next actions.

## v0.9.0 · 2026-12-27 · The hosted dashboard leads with "Upload latest financial statements"

The operational dashboard (hosted Supabase Edge Function `pf`, private repository) now opens on the
owner's real job: choose one or more CSV exports, **Check statements** writes nothing and shows a
per-file summary (recognised layout, account, period, balances, outcome, flags, the one opening figure
a card export with no running balance asks for), then **Confirm and save** registers any new account
from the file's own evidence, imports what the ledger accepts and refreshes every figure. Accounts are
remembered per export signature, duplicates and overlapping periods are reported rather than imported
twice, and a file that cannot be read never blocks the others. Migration `0006_account_source` was
applied to the live Supabase database and the function redeployed; the live page and `/api/intake/check`
were re-verified (page `200` with the new action, signed-out check `401`). Still synthetic-only evidence:
no real statement has been uploaded yet.

Changed (public repository):
- `docs/index.html`, `docs/assets/site.css`: the owner-dashboard banner is now the first thing on the
  page and carries a primary **Open the owner dashboard →** button; the synthetic demonstration banner
  follows. Still one labelled outbound link to the function URL, no cross-origin request, four
  same-origin requests and the unchanged `default-src 'none'` CSP.
- `HANDOVER.md`: hosted state updated (upload intake live, `0006` applied, auth user confirmed and a
  live sign-in code request accepted by Supabase Auth; email delivery still the one unverified link).

## v0.8.0 · 2026-12-27 · Hosted dashboard live on Supabase (Edge Function `pf`) and linked from the Pages entry

The private dashboard is hosted and reachable from any device:
`https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/` (Supabase project `ykqwbtfcvvnzfyrvctsc`,
Edge Function `pf`). Supabase Auth is the sign-in authority — the owner requests the emailed
one-time code, `/api/session` verifies it and issues the private session cookie and CSRF token — and
the unchanged engine, store, routes and private UI run inside the function over Supabase PostgreSQL.
The dashboard pages and assets are bundled into the function by `tools/deploy-edge.cjs`. The
production ledger is **empty**: the synthetic end-to-end run was purged afterwards and every
append-only trigger re-enabled. No real statement, balance, account number or credential was entered.

Changed (public repository):
- `docs/assets/app.js`: `PRIVATE_DASHBOARD` now carries the live address, so the public page shows
  its labelled "Owner dashboard" link. It is a top-level navigation only — nothing on the public page
  calls the private origin's API, so no cross-origin cookie is involved and the four same-origin
  requests are unchanged.
- `docs/index.html`: the system map now says the sign-in, owner check, private ledger and hosted
  dashboard are live; no other demo copy, figure or behaviour changed.
- `TASKS.md` (B-03 cleared, M3-P6/P8/P9 updated, new M3-P10, findings F-27…F-30), `ROADMAP.md` (M3
  status and evidence rows), `ARCHITECTURE.md` (hosted rows), `HANDOVER.md` — hosted state recorded.
- `HANDOVER.md` correction pass after the publish: the tracked-file count recounted against
  `git ls-files` (21 files, §2 said 22), the private suite count in §1 and §5 now twelve suites
  (hosted runtime suite included), the `pg` `SKIP` wording matched to the private suite's current
  message, the stale "`AGENTS.md` is an uncommitted owner edit without `npm run register`" note
  withdrawn, the private commit list extended with `0da7d98` and `e835bcb`, and §5 now shows the
  clean-tree state plus the hosted URL. §6 item 3 also now records the inspection finding that the
  sign-in form imposes no length or pattern on the code (`#code` has no `maxlength`, the handler trims
  and forwards it to Supabase Auth), so email delivery is the only unproven link. No code, figure,
  register object or blocker changed.

Verified against the live project (synthetic data only):
- HTTP: `/functions/v1/pf` → 302 to `/functions/v1/pf/`; `/functions/v1/pf/` signed out → 302 to
  `sign-in`; `/sign-in`, `/assets/app.js`, `/assets/site.css` → 200; `/api/state` with no session →
  401; a direct anon REST read of `owner` → 401.
- Session: `/api/code` → 200 for the allowlisted owner address and 400 for any other; `/api/session`
  → 200 with session cookie and CSRF token; `/api/state` → 200; `/api/logout` → 403 without CSRF and
  200 with it; `/api/state` → 401 afterwards.
- Ledger: two accounts registered; `AMEX/CSV` (3 rows, opening 0, closing −6114) and `BANK/CSV`
  (opening 100000, closing 228886) recognised, previewed with nothing written, imported once and
  refused on a second identical import; cash `£2,227.72`, integrity `true`, coverage complete;
  `/api/backup` → 200, format `pf-private-backup/1`, 2 accounts / 2 statements / 6 transactions.
- Cleanup: all synthetic rows deleted, append-only triggers re-enabled and counted (`0` disabled),
  `/api/state` confirms accounts 0, statements 0, cash 0.

Not verified: delivery of the sign-in code by Supabase Auth email (the code route, its acceptance
and the allowlist are proven; the mailbox is not), the live `pg_dump` restore drill, and any real
statement — M4 stays PLANNED and B-04 stays open.

## v0.7.0 · 2026-12-27 · Hosted deployment runtime (Supabase PostgreSQL, emailed owner sign-in) and the Pages entry

Owner direction recorded 2026-12-27: the local-only dashboard is not the final operating
architecture; the owner requires a hosted dashboard reachable from any device without this PC. This
release is the **runtime** for that deployment, built and tested against a real PostgreSQL in the
private repository; **nothing is provisioned** — every cloud account, key and region is the owner's
to create (`DEPLOY.md` §2 in the private repository). No real statement, balance, account number or
credential has been read, entered or committed anywhere; no paid service was touched; the private
repository still has no remote.

Added (all in `d:\Personal Finance Private`):
- `db/mirror.mjs` — hosted storage without a second implementation of any rule. One request loads
  the owner's rows out of the Supabase tables into a throwaway in-memory SQLite copy of the same
  schema, the unchanged `db/store.mjs` and `db/auth.mjs` run against it, and the rows that changed
  are written back inside the transaction the load opened. Column types are read from
  `information_schema` and `PRAGMA table_info` (never assumed); a mismatch fails closed; values
  cross as text converted by kind, so the result does not depend on the driver's own parser.
  Updates are applied before inserts because the store supersedes a row before inserting its
  replacement and the hosted partial unique indexes depend on that order.
- `server/hosted.mjs` — the hosted request cycle: advisory lock, load, run the unchanged handler
  into a held reply, write the changes, commit, and only then release the reply; the one-time code
  is emailed after the commit. `createHostedFromEnv` reads the environment, creates the `pg` pool,
  applies the hosted migrations and provisions the allowlisted owner row. `pgConfig` strips any
  `sslmode` from the connection string and lets `PF_PG_SSL` (`verify` default, `require`, `disable`)
  and `PF_PG_CA` decide verification.
- `server/hosted-start.mjs` (`npm start`), `api/handler.mjs` + `vercel.json` + `.vercelignore` —
  the long-lived host entry and the Vercel serverless entry (every path rewritten to one function,
  `private/**` included, a pre-parsed JSON body handed back to the handler as a stream).
- `server/mail.mjs` — the one channel a sign-in code leaves by: Resend's send API over HTTPS, key
  from the environment, code never logged, destination always the allowlisted address.
- `tests/hosted.test.cjs` — nine sections against a real PostgreSQL (PGlite, PG 19 in process, with
  the Supabase `auth`/role shim): the five hosted migrations, RLS on all 15 domain tables and both
  integrity views; allowlisted sign-in by emailed code (no code in the response or a log, single
  use, `__Host-` cookie flags); a synthetic Amex and bank export imported over the hosted routes
  with the figures and the PostgreSQL rows checked; rules, categories, a superseding budget line and
  a revised liability balance persisting; a second instance reading the same figures back; `/api/backup`
  restoring to the same figures; a failed commit writing nothing and sending 500; a failed mail
  being logged after the commit; what a hosted log line may carry. Reports `SKIP` when
  `@electric-sql/pglite` is not installed.

Changed:
- `server/app.mjs` — `createPrivateHandler()` is the handler on its own (the hosted runtime drives
  one request against its own working copy); `createPrivateServer()` wraps it for local mode, and
  the `/api/code` route gains the `deliver` hook the hosted mailer uses. Local behaviour unchanged.
- `db/store.mjs` `exportOwner` and `db/backup.mjs` — the JSON backup now carries `account_balance`
  (manual balances) and `account.opening_known`; a document written before those existed still
  restores (an absent `opening_known` reads as 1). Before this, restoring a backup would have turned
  an unknown balance into £0.00 and dropped every manual balance.
- `package.json` (private) — `pg` is the only dependency and is imported dynamically by the hosted
  path only, so local mode and every suite still run with no install; new `start` and `test:hosted`
  scripts.
- `DEPLOY.md` (private) rewritten as the owner runbook: the six decisions that are the owner's
  (D1–D6), the exact Vercel CLI and Render steps, the environment table, first-run checks, access
  review, hosted backup and restore drill, troubleshooting.
- `SUPABASE.md` (private) — the local-to-hosted table now describes what is implemented, and the
  migration steps it used to list are what the service does on first start.
- Private `.gitignore` allowlist extended for every new tracked file; `AGENTS.md` §1, §3 rule 8 and
  11, §4 and §5 record the one dependency, the hosted invariants and the commands.

Public (this repository):
- `docs/index.html` and `docs/assets/app.js` — one clearly labelled "Owner dashboard" entry, hidden
  until `PRIVATE_DASHBOARD` in `docs/assets/app.js` is set to the hosted https address. The Pages URL
  is unchanged, the demo stays synthetic and still makes exactly four same-origin requests.
- `TASKS.md`, `ROADMAP.md`, `HANDOVER.md`, `ARCHITECTURE.md`, `README.md` — owner direction, B-03
  restated as owner account actions, M3 hosted build recorded, findings F-22 to F-25.
- Register `0.7.0` (`npm run register`).

Verified (2026-12-27): private `npm test` exit 0 — twelve suites, **47 PASS, 1 SKIP** (`pg` live
half); public `npm test` exit 0. Not verified, because it needs the owner's accounts: a real
Supabase project, the deployed host, mail delivery to a real address, and the `pg_dump` half of the
restore drill.

## v0.6.0 · 2026-12-27 · Local operating mode (encrypted vault, one-click launcher) and statement recognition

Private-repository change only: `docs/` differs solely by the register object `npm run register` rewrote (version `0.6.0`, validated `2026-12-27`), so the published synthetic demo is behaviourally identical to the `0.5.0` build. No real statement, balance, account number or passphrase has been read, entered or committed anywhere; the private repository still has no remote; nothing is hosted (B-03 remains open and is no longer needed for daily use).

Added (all in `d:\Personal Finance Private`):
- `db/vault.mjs` — the owner's private database is one encrypted file, `var/vault.pfdb`, sealed with AES-256-GCM under a scrypt key (N=65536, r=8, p=1, 16-byte salt, 12-byte IV), format `pf-vault/1`, header authenticated as additional data. The decrypted database lives only in a per-session scratch folder that is swept on open and removed on close; a lock file refuses a second dashboard on the same vault; a save is a no-op when nothing changed.
- `tools/launch.ps1` and `Personal Finance.cmd` (repository root) — the one-click launcher: checks Node 22, asks for the passphrase hidden (twice on first run), asks the owner address once and keeps it in `var/owner-email.txt`, starts `server/start.mjs` on loopback against the vault, waits for the port and opens the browser. `-Check` prints diagnostics without prompting; `-NoBrowser` and `PF_LAUNCH_PASSPHRASE` exist so a scripted run can drive the real launcher with no window and no prompt. No editor, assistant or installer is needed.
- `server/start.mjs` local mode: `PF_VAULT_PASSPHRASE` unlocks the vault (read once, then removed from the environment), `PF_VAULT_DIR` defaults to `var/`, SIGINT/SIGTERM seals and closes; the plain `PF_DB_FILE` development path is unchanged.
- `engine/recognize.mjs` — named layouts `AMEX/CSV` (a card export: one Amount column, the file names American Express, positive figures inverted unless the file already carries a minus) and `BANK/CSV` (separate debit, credit and running balance columns), each with the evidence that named it, an automatic header-row finder for preamble rows, and the reader's verdict in `reads` (`ok` or the reader's own refusal). A file no layout claims is still drafted and labelled unnamed.
- `engine/reconcile.mjs` — `applyRule` (a Transfer rule moves either side of a repayment, a spending rule only moves a debit out of Review) and `transferHints` (descriptions that read like a card repayment or an internal transfer, shown in the preview; never applied automatically).
- `db/migrations/sqlite/0005_local_mode.sql` and `db/migrations/supabase/0005_local_mode.sql` — `account.opening_known` (an opening balance nobody knows is unknown, not zero), `account_balance` (manual balance snapshots, revised never overwritten; hosted side adds RLS, one policy and two grants) and a `category_rule` that may name `Transfer`.
- `db/store.mjs` — `addAccount` accepts an unknown opening, `recordAccountBalance` / `accountBalances` / `accountBalanceOn` (the later of a statement closing and a manual balance wins, and the source is named), `setRule` accepts `Transfer`, `setRowCategory` accepts every category the ledger column allows.
- `server/app.mjs` — `POST /api/profile/recognize`, `POST /api/account/balance`; `/api/state` reports each account's balance with its source and `coverage.unknown`; a `persist` hook re-seals the vault after every request.
- `private/index.html`, `private/assets/app.js` — **Recognise layout** and **Draft profile only**, the manual balance form, the accounts table with balance, source and `unknown`, a **Rule** button per ledger row with the rules list, and the transfer hints in the preview.
- `tests/local-mode.test.cjs` — vault opacity, every refusal, close/reopen figures, crash recovery, the backup and restore drill (module and command line), the launcher diagnostics and the vault-mode server over HTTP.
- `tests/upload-flow.test.cjs` — recognition of both layouts with their refusals, an unknown opening, manual balance snapshots, and a card repayment kept out of spending and income by a Transfer rule; then the same through the routes.

Changed:
- `engine/report.mjs` — `summary(ledger, periodIndex, asOf)` takes an optional reporting date; the demo and the shared reference fixture never pass it, so their figures are unchanged.
- `engine/adapters.mjs` — the drafter takes a single unsigned money column that is neither a debit/credit pair nor a balance as the amount, naming the decision and the `invertAmount` it implies.
- Cash, the derived snapshot and coverage count each account at the later of its statement closing and a manual balance, else the opening the owner declared; an account with no figure at all is named as unknown and adds nothing.
- `tools/backup-repo.cjs` — `--with-data` now includes `var/*.pfdb` (the vault) and still never includes the plaintext scratch folder.
- `tests/pg.test.cjs`, `tests/m3.test.cjs`, `tests/real-adapters.test.cjs`, `tests/backup.test.cjs` — five migrations, the new table count, `coverage.unknown` and the data-file list.
- `AGENTS.md` in both repositories — standing authorisation: routine commits, branches, pushes, local development and public synthetic deployment need no further approval; hosting, external services, real statement content in a repository and publishing private code remain owner gates.
- Private `HANDOVER.md`, `README.md`, `BACKUP.md`, `DEPLOY.md`, `SUPABASE.md` — local operating mode, the launcher, the vault, the restore drill and migration `0005` in both dialects.

Fixed:
- **F-20** `setRowCategory` refused `Transfer` and `Income` (it validated against the six spending categories) while the ledger column and the page's category list allow all eight, so a card repayment could not be marked as a transfer at all — found by the browser check of the new Rule button. It now accepts every category the column allows; pinned in `tests/upload-flow.test.cjs`.
- **F-21** The account form forced an opening balance (`value=0`), so an account whose balance nobody knew was recorded as `£0.00` and counted in cash. The opening is now optional and stored as unknown (`opening_known = 0`); such an account adds nothing to cash and is named in `coverage.unknown` until a statement or a manual balance states a figure.

Verified:
- `d:\Personal Finance Private`, `npm test` → exit 0; eleven suites pass and `tests/pg.test.cjs` ends `SKIP · pg live checks (PF_PG_URL is not set; blocker B-03)`. New suites: `tests/upload-flow.test.cjs` (five sections) and `tests/local-mode.test.cjs` (seven sections: vault, reopen and refusals, backup and restore, launcher diagnostics, the launcher driven end to end, the vault-mode server, local mode), 38 `PASS` lines in all plus the one `SKIP`.
- The backup and restore drill ran inside `tests/local-mode.test.cjs` on synthetic data: the archive is opaque, the restored vault is byte-for-byte the archive content, it opens with the same passphrase and reproduces one statement, two rows and the manual balance, and the command line's create, `--verify` and `--restore` all exit 0.
- Browser check of the private dashboard in local (vault) mode (Chromium from this repository's Playwright, scratch script outside both repositories, temporary vault folder, server killed and folder removed at the end) → exit 0, no page errors, no `4xx`: register `Amex/Platinum` with no opening balance → the accounts table shows `unknown` and the coverage line names it → **Recognise layout** names `American Express card CSV export` and reports `would not be read: needs an open balance` → set the opening to 0 → preview shows 3 rows, `accepted`, and `1 row read like a card repayment or a transfer` → import → set that row to `Transfer` and press **Rule** → rules list shows `AMEX PAYMENT RECEIVED → Transfer` → record a manual balance → `Coverage complete to 2026-08-27`, integrity `pass · 1 statements · 3 rows`. The server log carried `method path status` only, no account and no description.
- This repository: `npm run register` → `register updated · 10 milestones, 6 blockers` at version `0.6.0`, `npm test` → exit 0, then the commit was pushed to `main`.

## v0.5.0 · 2026-12-27 · Owner-ready import path in the private repository (csv/2, drafter, accounts, preview)

Private-repository change only: `docs/` differs solely by the register object `npm run register` rewrote (version `0.5.0`, validated `2026-12-27`), so the published synthetic demo is behaviourally identical to the `0.4.1` build. Nothing here is hosted, no real statement, balance or account number has been read or entered, and the private repository still has no remote.

Added (all in `d:\Personal Finance Private`, uncommitted pending the owner's commit gate):
- `engine/adapters.mjs` — a third declared layout `csv/2` for a real export of any registered account over any date range, with a running-balance walk per account; `detectCsvColumns` and `draftCsvProfile` propose a profile from a file and name every decision in `notes`, refusing anything ambiguous instead of guessing.
- `engine/profiles.mjs` — `invertAmount` (a card export whose positive figure means money spent; applied to the stated balance too, so the walk still ties) and `filterColumn`/`filterValue` (one account inside a multi-account export; rows for other accounts are counted in `filtered`, never merged).
- `engine/reconcile.mjs` — `unmatchedTransfers`: a Transfer row with no equal and opposite row in another account within 3 days is named for review, never netted.
- `db/migrations/sqlite/0004_description.sql` and `db/migrations/supabase/0004_description.sql` — description `CHECK` raised to 200 characters, matching `LIMITS.description`.
- `db/store.mjs` — account registry (`addAccount`, `listAccounts`, `accountCoverage`), owner-scoped review queue (`openReview`, `openReviewItems`, `resolveReviewItem`), `candidateFromParsed` accepting any registered account key.
- `server/app.mjs` — `POST /api/account`, `POST /api/import/preview` (the same reading and plan as the import, written nowhere), `POST /api/profile/draft`; `/api/state` computes cash from the registered accounts and hands the page `periods`, `categories`, `accounts` and `coverage`.
- `tests/real-adapters.test.cjs` — ten sections over synthetic fixtures: drafting and refusing `csv/2`, debit/credit exports and the balance walk, unmatched transfers, the account registry, chained statements with gap and opening refusals, the review queue, the trend anchored on the owner's own cash, and the account, draft, preview and import routes over HTTP.
- `private/index.html`, `private/assets/app.js`, `private/assets/site.css` — Accounts article and table, coverage line, and the draft → preview → import flow showing the profile's decisions, accepted/skipped/refused outcome with reason, reviews, unmatched transfers and the rows, all before anything is written; the synthetic demo pair moved last and marked as the only place a demo file is accepted.

Changed:
- `engine/model.mjs`, `engine/report.mjs` — `ledgerAccountKey`, `balanceOf`, and `totalBalance` covering every account key in the ledger rather than the prototype's two indices.
- `engine/trend.mjs` — `debtAt` returns `0` when no balance was recorded; `netWorthTrend` accepts the caller's `closing` figure.
- `LIMITS.description` 60 → 200 and the `tests/ingest.test.cjs`, `tests/m3.test.cjs`, `tests/m5.test.cjs`, `tests/pg.test.cjs` boundaries pinned to it.
- Private `HANDOVER.md`, `README.md`, `DEPLOY.md` and `SUPABASE.md` — the new files, the four hosted migrations in order, and nine suites.

Fixed:
- An owner with no demo seed saw cash `£3,400.00` and net worth `NaN`: cash is now the sum of the registered accounts (each at its latest closing balance or at the opening the owner declared), net wealth is walked back from that same figure, and an owner with nothing registered sees `£0.00` with a coverage line that says no account is registered rather than claiming completeness.

Verified:
- `d:\Personal Finance Private`, `npm test` → exit 0; nine suites pass and `tests/pg.test.cjs` ends `SKIP · pg live checks (PF_PG_URL is not set; blocker B-03)`. New suite: ten `PASS` lines, last one `PASS · real-layout adapters, registry and routes`.
- Browser check of the private page (Chromium from this repository's Playwright, scratch script outside both repositories, in-memory database on a loopback port closed at the end) → exit 0, no page errors: register `Amex/Platinum` → draft from a synthetic card CSV → preview → import → re-preview reports `skipped (duplicate_file)`; cash `-£57.94`, coverage complete to `2026-07-28`, net wealth `-£57.94` opening `£0.00`, no `NaN`.
- This repository, `npm run register` then `npm test` → exit 0, `PASS · …progress register` with the register object at version `0.5.0`.

## v0.4.1 · 2026-12-26 · Shared reference fixture closes F-16

Test-and-documentation change only: no application behaviour changed, and `docs/` differs only by the register object `npm run register` rewrites from these documents.

Added:
- `tests/reference.json` — one synthetic five-week demo ledger (10 statements, 31 rows) with every figure the dashboard derives from it: totals, the five reporting periods with start dates and nets, week-over-week deltas and drivers, month-to-date spend and budget status. It is byte-identical to `tests/reference.json` in the private repository (SHA-256 `040C41AEB0A83EA981346046573731F91D5B90CED6CC89B144C8DFAA74DC8F95`).
- `tests/reference.test.cjs` — self-check that recomputes the fixture's arithmetic from its own rows, plus an engine-parity half that runs only where `engine/` exists (the private repository). Byte-identical in both repositories (SHA-256 `296A25FB9B50302DA160394A1851308E6469FA708CDBB8708A8DFEA352A48978`).

Changed:
- `tests/test.cjs` — line 2 requires `./reference.test.cjs`, and a new block compares the live demo against every figure in the fixture (totals, five periods, deltas and drivers, month-to-date spend, budget status), so the browser shell and the private engine are pinned to one file instead of two sets of constants.
- `.gitignore` — two `!` lines for the new test files; deny-by-default preserved, `docs/` untouched.
- `TASKS.md` — F-16 closed by the shared fixture, F-15 updated (the private suites now exist); `ROADMAP.md` M4/M5 notes point at the private suites; `HANDOVER.md` §3 and §4 updated; `README.md` browser-test paragraph names the fixture.
- `docs/assets/app.js` — register object only (`npm run register`; version `0.4.1`, validated `2026-12-26`).

Verified:
- `npm test` → `PASS · reference fixture self-check`, `PASS · reference engine parity skipped (engine/ lives in the private repository; tests/test.cjs compares the browser against this fixture)`, `PASS · project path, isolation, overview, periods, charts, accounts, imports, review, budget, debt, persistence, reset, backup restore, progress register`.
- `Get-FileHash` on both copies of `tests/reference.json` and `tests/reference.test.cjs`: identical digests.
- Private repository, same day (not published): `npm test` passes all seven suites — m3, private origin, m4 imports, m5 budget, reference fixture, pg adapter and the encrypted local backup tool; the pg suite ends `SKIP · pg live checks (PF_PG_URL is not set; blocker B-03)`. New there: `db/migrations/supabase/0003_revisions.sql`, `db/pg.mjs`, `tools/backup-repo.cjs`, `BACKUP.md` and the suites that cover them.

## v0.4.0 · 2026-12-26 · Public demo dashboard rebuild and progress register

Synthetic-only work on the published surface (`docs/`), the register tool, the regression suite and the documents. No milestone state changed here: M4 and M5 stayed PLANNED in this release because their acceptance criteria target the private ledger. Committed and published to the live site on 2026-12-26; the commit, the Pages build and the post-publish verification are recorded in `HANDOVER.md` §3.

Added:
- `tools/register.cjs` (+ `npm run register`) — reads the `ROADMAP.md` milestone table, the `TASKS.md` blocker table and the newest `CHANGELOG.md` heading, and writes one compact JSON object between `/* register:start */` and `/* register:end */` in `docs/assets/app.js`. `tests/test.cjs` re-reads the three documents and fails when the embedded copy disagrees, so the dashboard can never show a status the documents do not state.
- `docs/assets/app.js` — `PERIODS` (Week to date, Month to date, Rolling 30 days, Year to date, Lifetime) with `periodStart`, the daily `series` and `netOn`, `bucketize` (weekly buckets up to 31 days, monthly beyond), `line` and `bars` SVG builders, `renderOverview`, `renderAccounts` (`ACCOUNTS` registry of two synthetic feeds, three placeholders and the business placeholder), `budgetBars`, `renderBudget` with per-category limits and last-month comparison, `renderProgress` (`REGISTER` plus the `CAPABILITIES` map, printing the document text with markdown emphasis and backticks stripped), and the review counter, reconciliation panel and import history.
- `docs/index.html` — sticky section navigation, live-demo banner, `#version` badge, and the `#accounts`, `#charts` and `#progress` panels; the system map now names the blockers (B-04) and shows the private chain as in progress.
- `docs/assets/site.css` — navigation, banner, tiles, tables, status tags, bars and key/value rows (v0.4.0 sections).
- `tests/test.cjs` — period iteration (five options, each checked for its own start date, wealth polyline inside `0 0 640 110`, full horizontal coverage and a non-constant series), chart geometry inside the viewBox, account panel, uncategorised review resolved to zero, category limits with over/under states, budget-versus-actual chart, reconciliation panel, duplicate block counter, debt snapshot, backup round trip, the refusal of a backup carrying a tampered category limit (negative pennies, or a category outside the budget set) and, above all, `register()` equality with the embedded copy.
- `docs/assets/local.js` — `limits` in the snapshot (version 2, validated on restore), `debtAt()` carry-forward so a period starting before the first snapshot is never empty, and the net-worth panel moved under `#wealth`.

Changed:
- `docs/index.html` — the reporting-period select now offers five periods instead of three; the import, budget, progress and data panels were regrouped into one page with anchors.
- `tests/test.cjs` — `has()` now polls briefly, because the import checks render after the selected files are read.
- `package.json` — `register` script added; `start` and `test` unchanged.
- `.gitignore` — two `!` lines for `tools/` and `tools/register.cjs`; deny-by-default preserved.
- `ROADMAP.md`, `TASKS.md`, `ARCHITECTURE.md`, `README.md`, `HANDOVER.md` — v0.4.0 record, the two-repository split note (private stack now in `d:\Personal Finance Private`), the corrected public-surface evidence row and the new findings F-11 to F-16.

Verified:
- `npm test` → `PASS · project path, isolation, overview, periods, charts, accounts, imports, review, budget, debt, persistence, reset, backup restore, progress register`.
- The suite still asserts zero page errors and exactly four same-origin requests, and `tests/serve.cjs` still asserts the exact six `docs/` entries.
- Mobile 380 px and desktop 1280 px: no horizontal overflow.

Caveat recorded, not fixed: the M3 local stack described in v0.3.0 (`server/`, `db/`, `engine/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs`, `SUPABASE.md`) is no longer in this repository. It was moved into its own local repository, `d:\Personal Finance Private` (single commit `3ee637c`, clean tree, no remote), and the public `.gitignore` allowlists no private path; `AGENTS.md` §7 records the two-repository split. Consequences: this repository no longer carries the `private` or `test:m3` scripts, and the engine-parity assertions v0.3.0 added to `tests/test.cjs` went with the code. The v0.3.0 record stands as history; the M3 suites still pass where they now live (`npm run test:core` in the private repository), and M3 stays IN PROGRESS pending B-03. In that repository `npm test` currently fails at `tests/m4.test.cjs` because the M4, M5 and Postgres-adapter suites are named in its script and `README.md` but not yet written (finding F-15).

## v0.3.0 · 2026-12-26 · M3 local private stack (uncommitted)

Everything below is local and synthetic. Nothing is hosted, no provider account exists, no real financial data has been entered, and the work is uncommitted pending the owner's gate. Paths below (`engine/`, `db/`, `server/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs`, `SUPABASE.md`) now live in `d:\Personal Finance Private`; see the v0.4.0 caveat.

Added:
- `engine/` — shared deterministic ES modules: `money`, `dates`, `model`, `parse`, `stage`, `report`, `trend`, `digest`, `reconcile`, `demo`, `index`. Integer pennies only; no network, no dependency.
- `db/` — `open.mjs` (SQLite via `node:sqlite`, WAL, migration runner), `store.mjs` (owner-scoped reads and writes, transactional import), `auth.mjs` (allowlist, single-use hashed sign-in codes, sessions, CSRF tokens), `backup.mjs` (SHA-256 JSON backup, integrity-checked restore).
- `db/migrations/sqlite/0001_init.sql` — 14 domain tables, owner-scoped composite foreign keys, partial unique "one current" indexes, `STRICT` tables, integer pennies, `CHECK` constraints including the weekly-to-monthly budget conversion.
- `db/migrations/sqlite/0002_guards.sql` — 11 triggers (ledger may change `category` only; supersede-only columns; revisions and import log immutable), 2 integrity views, 8 indexes.
- `db/migrations/supabase/0001_init.sql`, `0002_rls.sql` — PostgreSQL 15+ mirror of the same schema with `deferrable initially deferred` supersede keys, `pf_append_only()` / `pf_immutable_except()` trigger functions, 11 triggers, 2 `security_invoker` views, RLS on all 14 tables, `owner_self` plus 11 owner policies, no policy on `session` / `login_code`, and privileges granted per column to match the triggers, with no DELETE grant.
- `server/app.mjs`, `server/start.mjs` — private origin: strict headers and exact CSP, `__Host-pf_session` gate (401 for `/api/*`, 302 → `/sign-in` for the page, 404 for unknown non-API paths), CSRF check before every write, redacted logging, loopback-only `PF_DEV_CODE=1`.
- `private/index.html`, `private/sign-in.html`, `private/assets/app.js`, `private/assets/site.css` — owner-only UI for sign-in, ledger, categorisation, budget, liabilities, review and backup.
- `tests/m3.test.cjs` — `PASS · engine parity, migrations, append-only guards, import planning, ownership isolation, budget, debt, snapshot, auth, backup restore`.
- `tests/private.test.cjs` — `PASS · private origin gate, strict headers, session cookie, CSRF, ownership, import, backup, logout, redacted logs`.
- `SUPABASE.md` — what exists locally, auth design, access control, local-to-hosted table mapping, the five B-03 owner decisions, steps once approved, non-goals.

Changed:
- `tests/test.cjs` — engine-parity assertions: the browser shell reproduces `engine/` figures (`£4,755.00` cash, WTD net `41500`, delta `7000`, driver `Dining 9200`), the same 8-point trend polyline, and byte-identical generated fixtures. No existing assertion weakened.
- `package.json` — scripts `private` (`node server/start.mjs`) and `test:m3` (`node tests/m3.test.cjs && node tests/private.test.cjs`); `start` and `test` unchanged.
- `.gitignore` — 36 explicit `!` lines added for `engine/`, `db/` and both migration trees, `server/`, `private/`, `tests/m3.test.cjs`, `tests/private.test.cjs` and `SUPABASE.md`. Deny-by-default preserved; `var/` deliberately stays ignored.
- `docs/index.html` — one status line: "Public code only · publishing pending" → "Public code only · live demo" (finding F-05). Copy only; no script, style or markup change. **Not yet published.**
- `ARCHITECTURE.md` — component table updated with the built private stack; §6 added describing the private origin, its guards and its trust boundary.
- `ROADMAP.md` — M3 status `PREPARED` → `IN PROGRESS`, with an acceptance-criteria evidence table and the remaining B-03 items.
- `TASKS.md` — M3 task rows M3-P2 to M3-P7 updated, M3-P8 added; blocker B-03 narrowed to hosting; §4.1 added with findings F-06 to F-10; F-05 marked resolved locally.
- `HANDOVER.md` — state, file set, evidence, notes, resume commands and next action for M3.

Verified:
- `npm test` → `PASS · project path, isolation, generated fixtures, imports, review, budget, debt, persistence, reset, backup restore`.
- `npm run test:m3` → both PASS lines above.
- Hosted-schema parity: `PRAGMA table_info` on the live SQLite database against `db/migrations/supabase/0001_init.sql` → 14 of 14 tables, 0 column mismatches; `$$` count even, parentheses balanced.
- Launcher smoke on a temporary database: sign-in 200, session 200 with `HttpOnly`/`Secure`/`SameSite=Strict`/`Path=/`, `/api/state` 200, logout 200, subsequent `/api/state` 401, log lines redacted.
- `git check-ignore` confirms `var/pf-private.db`, `.env` and `Finance-migration.md` are ignored.
- `docs/` still holds exactly the entries `tests/serve.cjs` expects (`.nojekyll`, `index.html`, `assets/` with `app.js`, `local.js` and `site.css`); no private file is reachable from the published surface.

## v0.2.0 · 2026-12-26 · M2 GitHub repository and Pages publication

Repository `https://github.com/kevincreedycars-debug/personal-finance-dashboard` (public, branch `main`, no licence), published at `https://kevincreedycars-debug.github.io/personal-finance-dashboard/`. No application code changed: `docs/` is published exactly as validated in v0.1.1.

Added:
- Local Git repository on `main`; initial commit `44d406b` with the 18 allowlisted files, reviewed file-by-file before the commit was created.
- `.vscode/settings.json` setting `window.activeBorder` `#B76E92` and `window.inactiveBorder` `#7A4A62` (workspace-scoped border, following the border convention of the other VS Code workspaces; theme and completion alerts untouched). Not allowlisted, so never committed or published.

Changed (documentation only):
- `README.md` — publication gate marked cleared, publication record added.
- `AGENTS.md` — published-surface line updated from "not yet published" to the live URL and repository (status line only; rules unchanged).
- `ARCHITECTURE.md` — Git repository and GitHub Pages marked BUILT; §5.1 added with the recommended private backend for M3.
- `ROADMAP.md`, `TASKS.md`, `HANDOVER.md` — M2 closed, M3 prepared, M2 rollback recorded.

Verified:
- Staged set was exactly the 18 allowlisted files; pattern scan found no email, token, key, credential or account number, and the only 8+ digit sequences are demo constants (`86400000`, validation bounds).
- Remote tree contains exactly those 18 blobs; `Finance-migration.md`, both archives, `node_modules/`, `.vscode/` and CSVs are absent.
- `npm test` on the committed tree: `PASS`.
- Pages: build `built`, `https_enforced: true`. Signed-out probes — `/` 200, `assets/app.js` 200, `assets/local.js` 200, `assets/site.css` 200, `.nojekyll` 200; `README.md`, `tests/test.cjs`, `tests/serve.cjs`, `package.json`, `package-lock.json`, `SETUP.md`, `AGENTS.md`, `.gitignore`, `docs/index.html` all 404.
- Live Playwright run at 380×850 on the published URL: HTTP 200, `£415.00` overview, no horizontal overflow, system map shows both chains, synthetic River + Hill week imported to `12 reconciled`, zero page errors, exactly four same-origin requests.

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
