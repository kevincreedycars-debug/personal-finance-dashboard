const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs'),path=require('path');
require('./reference.test.cjs');// F-16 shared fixture self-check (engine parity runs in the private repository)

(async()=>{
const server=require('./serve.cjs')
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port+'/personal-finance/'
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
try{
const p=await browser.newPage({viewport:{width:380,height:850}})
p.setDefaultTimeout(3000)
let requests=[],errors=[]
p.on('request',r=>requests.push(r.url()))
p.on('pageerror',e=>errors.push(e.message))
await p.goto(base)
assert.equal((await p.request.get(base+'fixtures/River.csv')).status(),404)
assert.equal((await p.request.get(base+'README.md')).status(),404)
const has=async (s,l='#overview')=>{for(let i=0;i<25;i++){if((await p.innerText(l)).includes(s))return;await p.waitForTimeout(120)}assert.fail('"'+s+'" not found in '+l)}
const fits=async()=>assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
const openDev=async()=>{if(!await p.evaluate(()=>document.querySelector('#dev').open))await p.click('#dev summary')}
const pageText=l=>p.innerText(l)
// The page leads with the owner's sign-in gate and a seven-section dashboard. Nothing behind the
// gate is shown, and nothing is fetched, until a live session exists: the only network boundary the
// CSP allows is the one Supabase Edge Function origin, and this offline suite never calls it.
assert.equal(await p.evaluate(()=>document.querySelector('meta[http-equiv="Content-Security-Policy"]').content),
 'default-src \'none\'; style-src \'self\'; script-src \'self\'; connect-src https://ykqwbtfcvvnzfyrvctsc.supabase.co; form-action \'none\'; base-uri \'none\'')
assert.equal(await p.locator('#signin h1').innerText(),'Sign in')
// v0.21.0 (owner instruction 2026-12-31): the username-and-password gate is restored. A username
// field, a password field and one Sign in button are the whole gate; the username is only a name and
// the password is decided by Supabase Auth inside the function, so no credential lives in the page.
assert.equal(await p.locator('#signin-form label[for=si-user]').innerText(),'Username')
assert.equal(await p.locator('#signin-form label[for=si-pass]').innerText(),'Password')
assert.equal(await p.locator('#si-pass').getAttribute('type'),'password')
assert.equal(await p.locator('#si-pass').getAttribute('autocomplete'),'current-password')
assert.equal(await p.locator('#si-user').getAttribute('autocomplete'),'username')
assert.equal(await p.locator('#si-go').innerText(),'Sign in')
assert.equal(await p.locator('#signin input').count(),2,'the gate asks for a username and a password and nothing else')
// No passkey, setup code, device code or emailed code is asked for at the gate any more.
for(const id of ['si-passkey','setup-form','si-setup','si-setup-go','si-setup-status','device-form','si-code','si-code-go','si-device'])assert.equal(await p.locator('#'+id).count(),0,'the gate no longer offers '+id)
assert.doesNotMatch(await p.locator('#signin').innerText(),/passkey|setup code|device code|verification code/i,'the gate asks for no passkey, code or email verification')
// v0.17.0 device authorisation remains as the record of devices with revoke only: the page issues no
// device code, and no passkey is set up or listed here.
assert.equal(await p.locator('#device-live h2').textContent(),'Devices')
assert.equal(await p.locator('#device-new').count(),0,'no device code is issued by the page')
assert.equal(await p.locator('#device-code').count(),0,'no device code is shown by the page')
assert.equal(await p.locator('#device-refresh').textContent(),'Refresh devices')
for(const id of ['passkey-new','passkey-refresh','passkey-status','passkey-body'])assert.equal(await p.locator('#'+id).count(),0,'passkeys are not part of the page')
assert.equal(await p.evaluate(()=>document.querySelector('#app').hidden),true)
assert.equal(await p.locator('#signout').textContent(),'Sign out')
assert.equal(await p.locator('#signout-all').textContent(),'Sign out everywhere')
assert.deepEqual(await p.locator('.nav a').evaluateAll(list=>list.map(a=>a.textContent)),
 ['Overview','Budget','Transactions','Accounts','Net Worth','Monthly','Monthly review','Subscriptions','Financial Documents','Income & Payslips','Upload Statements','Business Finances','Devices'])
// v0.22.0 (owner instruction 2026-12-31): the file control takes any financial document, not a CSV
// alone, so a statement PDF exported on a phone can be chosen there; every other format is sniffed
// and classified by the engine and kept in the private library.
assert.equal(await p.locator('#upload-live h2').textContent(),'Upload statements and documents')
assert.equal(await p.locator('#cloud-upload').textContent(),'Upload statements and documents')
assert.equal(await p.locator('#cloud-files').evaluate(el=>el.multiple),true,'several files can be chosen at once')
assert.equal(await p.locator('#cloud-files').getAttribute('accept'),
 '.pdf,.csv,.txt,.xls,.xlsx,application/pdf,text/csv,text/plain,text/comma-separated-values,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream')
// v0.14.0 sections exist and are empty while signed out: nothing is listed without a live session.
assert.equal(await p.locator('#docs-live h2').textContent(),'Financial documents')
assert.equal(await p.locator('#income-live h2').textContent(),'Income & payslips')
assert.match(await p.locator('#business-live h2').textContent(),/Business Finances/)
assert.match(await p.locator('#business-live').innerText(),/UNDER CONSTRUCTION/)
// v0.18.0 monthly performance: one line per calendar month, the newest month the baseline, and a
// month the net-worth sheet does not state named as not stated rather than shown as zero.
assert.equal(await p.locator('#monthly-live h2').textContent(),'Monthly performance')
assert.match(await p.locator('#monthly-live').innerText(),/baseline/i)
{
 const cloud=fs.readFileSync(path.join(__dirname,'..','docs','assets','cloud.js'),'utf8')
 assert.match(cloud,/function renderMonthly\(\)/,'the monthly section is drawn from the function’s own model')
 assert.match(cloud,/state\.monthly/,'the page reads the monthly model the function computed, never its own')
 assert.match(cloud,/unreconciled/,'a difference between the sheet and the bank is named')
 assert.match(cloud,/incomeExceptional/,'regular income is kept apart from a one-off receipt')
// v0.19.0 monthly review: why a month moved — the reconciliation, drawn from the function's own review,
// and the revised figures the sheet's audited supersede keeps (original value, actor, moment, reason).
 assert.equal(await p.locator('#review-live h2').textContent(),'Monthly review · what moved net worth')
 assert.match(await p.locator('#review-live').innerText(),/never assumed to be discretionary spending/)
 assert.match(cloud,/function renderMonthlyReview\(\)/,'the review section is drawn from the function’s own review')
 assert.match(cloud,/state\.monthlyReview/,'the page reads the review the function computed, never its own')
 assert.match(cloud,/narrative/,'the plain-English account comes from the engine, not from the page')
 assert.match(cloud,/revisions/,'revised figures on the sheet are listed with who revised them and why')
 assert.match(cloud,/card payment/,'a payment to a registered card is told apart from spending')
}
assert.equal(await p.locator('#mailbox-scan').textContent(),'Scan now')
// v0.16.0 Inbox connections: one button per mailbox provider, the n8n authorisation screen reached
// from a link the function hands the page, and no n8n address anywhere in the published files.
assert.equal(await p.locator('#connect-gmail').textContent(),'Connect Gmail')
assert.equal(await p.locator('#connect-outlook').textContent(),'Connect Outlook / Hotmail / Live')
assert.equal(await p.locator('#inbox-advanced').evaluate(el=>el.tagName==='DETAILS'&&!el.open),true,'The by-key inbox form stays folded away')
assert.equal(await p.locator('#inbox-status').textContent(),'')
for(const f of ['index.html','assets/cloud.js','assets/site.css','assets/app.js','assets/local.js']){
 const src=fs.readFileSync(path.join(__dirname,'..','docs',f),'utf8')
 assert.doesNotMatch(src,/silver17|app\.n8n\.cloud|n8n\.cloud\/home/,f+' carries no n8n workspace address — the function supplies the link at run time')
}
// Sign-in is asked for through the one function origin and nowhere else, and no key, service-role
// secret or credential literal is written into the page: the username is a name the owner types and
// the password is decided by Supabase Auth inside the function.
{
 const cloud=fs.readFileSync(path.join(__dirname,'..','docs','assets','cloud.js'),'utf8')
 assert.equal((cloud.match(/https?:\/\/[^'"\s]+/g)||[]).filter(u=>u!=='http://www.w3.org/2000/svg')
  .every(u=>u.startsWith('https://ykqwbtfcvvnzfyrvctsc.supabase.co/')),true,'the page names exactly one origin')
 assert.match(cloud,/\/api\/session/,'the username and password are checked by the function')
 assert.match(cloud,/body:\{username,password\}/,'the form posts the username and password to the function')
 assert.match(cloud,/\/api\/device\/revoke/,'a device is revoked through the function')
 assert.doesNotMatch(cloud,/service_role|apikey|eyJ[A-Za-z0-9_-]{12,}/,'no key or token literal in the page')
 // v0.21.0: passkeys, setup codes and device codes are gone from the page, and nothing in it asks
 // for a code of any kind or reaches for WebAuthn.
 assert.doesNotMatch(cloud,/\/api\/passkey|\/api\/device\/code|\/api\/device\/enrol|navigator\.credentials|PublicKeyCredential/,'no passkey or device-code path is left in the page')
 assert.doesNotMatch(cloud,/si-passkey|si-setup|si-code|passkey-body|device-code/,'no passkey or device-code element is referenced')
 assert.doesNotMatch(cloud,/PF_OWNER|SUPABASE_|username:\s*'[^']+'/,'no credential literal is embedded in the page')
 // v0.22.0: only a CSV export is read as text and checked as a statement. Every other document —
 // PDF, workbook, text — leaves the page as bytes, base64 inside the same session, and is sent to
 // the function's own upload route; reading a PDF as text destroyed it before it was ever sent.
 assert.match(cloud,/const STATEMENT_NAME=\/\\\.csv\$\/i/,'only a .csv name takes the statement path')
 assert.match(cloud,/\/api\/documents\/upload/,'a document is uploaded through the function')
 assert.match(cloud,/btoa\(/,'the bytes are encoded, not read as text')
 assert.match(cloud,/const MAX_DOC=8\*1024\*1024/,'the client refuses a document over the engine’s own 8 MB ceiling')
 assert.match(cloud,/arrayBuffer\(\)/,'the file is read as bytes')
 assert.match(cloud,/String\.fromCharCode\.apply\(null,buf\.subarray\(/,'the bytes are chunked into base64, so no byte value is lost')
}
assert.equal(await p.locator('#doc-search').textContent(),'Search library')
for(const id of ['doc-body','coverage-body','mailbox-body','income-body','business-body','device-body','monthly-body'])assert.equal(await p.locator('#'+id+' *').count(),0,'No document, inbox, payslip, device or month is rendered while signed out')
assert.equal(await p.evaluate(()=>localStorage.getItem('pf-live-session-v1')),null)
for(const id of ['ov-tiles','ov-actions','ov-baseline','ov-projections','budget-live-body','tx-body','accounts-body','worth-body','subs-body'])assert.equal(await p.locator('#'+id+' *').count(),0,'No financial record is rendered while signed out')
// The action centre, the opening baseline and the projections (O-26) are containers in the shell: the
// plain list of gaps they replaced is gone, and nothing is rendered into them before a session exists.
assert.equal(await p.locator('#ov-gaps').count(),0,'The plain list of gaps has been replaced by the action centre')
assert.equal(await p.locator('#ov-actions, #ov-baseline, #ov-projections').count(),3,'The three O-26 containers are in the published shell')
await fits()
// The synthetic demo, the in-tab reader, the system map and the progress register live in the
// folded development section below the dashboard; nothing in it needs a server.
assert.equal(await p.evaluate(()=>document.querySelector('#dev').open),false)
await p.click('#dev summary')
assert.equal(await p.evaluate(()=>document.querySelector('#dev').open),true)
assert.equal(await p.locator('article#upload h2').innerText(),'Upload statements')
assert(await p.evaluate(()=>document.querySelector('#demo').open===true))
await p.click('#demo summary');assert(await p.evaluate(()=>document.querySelector('#demo').open===false));await p.click('#demo summary')
assert.equal(await p.locator('#up-confirm').isDisabled(),true)
await has('Nothing is imported in this tab yet','#up-report')
// System map still opens on a phone and the copy still carries the owner check.
await p.click('#map summary');await has('owner check on every request','#map');await fits();await p.click('#map summary')
// Financial overview: headline figures, period metrics and the weekly explanation.
await has('£415.00');await has('£70.00 more')
for(const t of ['Total net worth','Total cash','Outstanding debt','Income','Expenditure','Net savings','Savings rate','Weekly wealth change','Monthly wealth change'])await has(t)
await has('£4,755.00');await has('£4,295.00');await has('£460.00');await has('75%')
await fits()
// Budget versus actual is a placeholder until a category budget is set.
await has('No category budgets set yet','#charts')
// Accounts: two operational synthetic feeds, three declared placeholders, business kept apart.
for(const t of ['River · Daily','Hill · Saver','Credit card','Loan','Business current','SIMULATED PLACEHOLDER','Business cash'])await has(t,'#accounts')
await has('— not connected','#accounts');await p.setViewportSize({width:1280,height:900});await has('£4,755.00','#accounts');await p.setViewportSize({width:380,height:850})
// Reporting periods: five options, each with its own start date and a visible wealth trend.
assert.equal(await p.locator('#period option').count(),5)
assert.deepEqual(await p.locator('#period option').allInnerTexts(),['Week to date','Month to date','Rolling 30 days','Year to date','Lifetime'])
for(const [index,start,net] of [[0,'2026-06-22','£415.00'],[1,'2026-06-01','£940.00'],[2,'2026-05-30','£940.00'],[3,'2026-01-01','£1,355.00'],[4,'2026-05-25','£1,355.00']]){
 await p.selectOption('#period',{index});await has(start);if(net)await has(net)
 const points=await p.locator('#wealth polyline').evaluate(el=>Array.from(el.points,p=>[p.x,p.y]))
 assert(points.length>1&&points[0][0]===0&&points.at(-1)[0]===640)
 assert(points.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=640&&y>=0&&y<=110))
 assert(new Set(points.map(([,y])=>y)).size>1)
}
await p.selectOption('#period',{index:0})
// Engine parity (F-16): tests/reference.json pins the demo figures the private engine must also
// reproduce, and the browser demo is compared to it figure by figure in the pristine demo state.
{const ref=require('./reference.json')
const got=await p.evaluate(()=>{const t=end(),w=stats(date(t,-6),t),prev=stats(date(t,-13),date(t,-7))
 const st=(from,to)=>{const s=stats(from,to);return {income:s.income,spend:s.spend,net:s.net,groups:s.groups}}
 return {ledger:ledger.map(s=>({key:s.key,i:s.i,from:s.from,to:s.to,open:s.open,close:s.close,rows:s.rows})),budgetPennies:budget,debts,
  totals:{end:t,statements:ledger.length,rows:all().length,opening:[ledger.find(s=>s.i===0).open,ledger.find(s=>s.i===1).open],closing:[balance(0),balance(1)],cashPennies:balance(0)+balance(1),owedPennies:debtAt(t),netWorthPennies:balance(0)+balance(1)-debtAt(t)},
  periods:PERIODS.map((name,index)=>({index,name,start:periodStart(index,t),end:t,...st(periodStart(index,t),t)})),
  week:{from:date(t,-6),to:t,...st(date(t,-6),t)},previousWeek:{from:date(t,-13),to:date(t,-7),...st(date(t,-13),date(t,-7))},
  deltaPennies:w.net-prev.net,drivers:[['Income',w.income-prev.income],...cats.map(c=>[c,(prev.groups[c]||0)-(w.groups[c]||0)])].filter(x=>x[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])),
  mtdSpendPennies:stats(monthStart(t),t).spend}})
assert.deepStrictEqual(Object.keys(got).sort(),Object.keys(ref).filter(k=>!['format','fixture','synthetic'].includes(k)).sort(),'reference.json figure list')
for(const k of Object.keys(got))assert.deepStrictEqual(got[k],ref[k],'browser demo diverges from tests/reference.json · '+k)}

// Charts: three SVGs in the chart strip plus the category and budget panels, all inside their viewBox.
assert((await p.locator('#charts svg').count())>=3)
const geo=await p.locator('#charts svg').evaluateAll(list=>list.map(svg=>{
 const vb=svg.getAttribute('viewBox').split(' ').map(Number)
 return {vb,shapes:[...svg.querySelectorAll('polyline')].map(el=>Array.from(el.points,p=>[p.x,p.y])).flat().concat([...svg.querySelectorAll('rect')].map(r=>['x','y','width','height'].map(k=>Number(r.getAttribute(k))))
 .flatMap(([x,y,w,h])=>[[x,y],[x+w,y+h]]))}
}))
for(const s of geo){assert.equal(s.vb.join(' '),'0 0 640 110');assert(s.shapes.length>1);assert(s.shapes.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=640&&y>=0&&y<=110),'chart geometry outside viewBox')}
for(const t of ['Savings accumulation','Income versus expenditure','Debt reduction','Spending by category','Budget versus actual'])await has(t,'#charts')
await has('Net worth over time','#wealth')
await has('Weekly wealth change','#overview');await fits()
// Development progress: register equality with ROADMAP.md, TASKS.md and CHANGELOG.md.
const reg=require('../tools/register.cjs'),app=fs.readFileSync(path.join(__dirname,'../docs/assets/app.js'),'utf8')
const live=reg.register()
assert.deepStrictEqual(reg.embedded(app),live,'docs/assets/app.js register is stale: run npm run register')
assert.equal(live.milestones.length,12);assert.equal(await p.innerText('#version'),live.version)
assert.equal(await p.locator('#progress table').first().locator('tbody tr').count(),live.milestones.length)
await has('M10','#progress');await has('M11','#progress');await has('M12','#progress');await has('Owner decisions outstanding','#progress')
for(const b of live.blockers.filter(x=>x.state==='OPEN'))await has(b.id,'#progress')
await has('OPERATIONAL · BROWSER DEMO','#progress');await has('SIMULATED PLACEHOLDER','#progress');await fits()
// Uncategorised review:
await has('Category review · 1','#import')
await p.selectOption('#cat0','Dining');await has('Category review · 0','#import')
// Budget management: category limits, over/under indicators and the budget-versus-actual chart.
await p.fill('#lim0','50');await p.locator('#lim0').press('Enter');await has('OVER £278.00','#budget')
await has('/ £50.00','#charts');await has('Groceries · over','#charts')
await p.fill('#lim1','200');await p.locator('#lim1').press('Enter');await has('LEFT £76.00','#budget');await has('NO LIMIT','#budget')
await has('Allocated to categories','#budget');await fits()
// Manual budget and the monthly spending limit card.
await p.fill('#amount','100');await p.click('#limit button');await has(' over')
let pair=[]
for(let id of ['sample','other']){
 let [d]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)])
 pair.push({name:d.suggestedFilename(),mimeType:'text/csv',buffer:fs.readFileSync(await d.path())})
}
let raw=pair[0].buffer.toString()
// Each malformed pair is refused with a visible validation result and no state change.
for(let [a,b,msg] of [['River','Unknown','source'],['2026-06-29','2026-06-28','Expected week'],['550.00','551.00','Closing balance'],['MOVE','Cash','Unmatched'],['29-1','29-0','Repeated']]){
 await p.setInputFiles('#files',[{name:'bad.csv',mimeType:'text/csv',buffer:Buffer.from(raw.replace(a,b))},{name:'good.csv',mimeType:'text/csv',buffer:pair[1].buffer}])
 await p.locator('#status').filter({hasText:msg}).waitFor()
 await has('fail','#checks');await has('Nothing imported','#status')
}
await has('10 reconciled','#history')
// Import preview, validation results, reconciliation status and import history.
await p.setInputFiles('#files',pair)
await has('✓ Two CSV files selected','#checks');await has('opening balance matches the ledger','#checks')
await has('Closing balance equals opening plus movements','#checks');await has('Matched MOVE transfer','#checks')
await has('Duplicate check','#checks');await has('through 2026-07-05','#preview');await has('Confirm sources and import','#preview')
await p.click('#cancel');await has('Import cancelled','#status');await has('10 reconciled','#history')
await p.setInputFiles('#files',pair);await p.click('#confirm')
await has('12 reconciled','#history');await has('2026-07-05');await has('-£235.00 net')
await has('Statements reconciled','#recon');await has('RECONCILED','#recon');await has('Reconciled through','#recon')
assert.equal(await p.locator('#recon tbody tr').count(),12)
await has('Correct categories','#import');assert.equal(await p.locator('#import [id^=rule]').count(),5)
// Duplicate detection: the same pair again is refused by the statement digest.
await p.setInputFiles('#files',pair);await p.locator('#status').filter({hasText:'Duplicate'}).waitFor()
await has('Duplicates blocked this session','#recon')
{const m=(await p.innerText('#recon')).match(/Duplicates blocked this session\s*(\S+)/);assert(m&&m[1]==='2',JSON.stringify(m&&m[0]))}// one Repeated-week rejection during validation plus this duplicate
assert.deepEqual(errors,[])
assert.deepEqual(requests.sort(),[base,base+'assets/app.js',base+'assets/cloud.js',base+'assets/local.js',base+'assets/site.css'])
// Statements read in this tab: the public port of the private engine (docs/assets/local.js). The
// exports below are written here, synthetic, and read in the page's memory only — no storage, no
// request, and a reload forgets every row. An Amex card CSV with a preamble and a card column; a
// bank CSV with debit, credit and a running balance; an empty file; a balance that does not walk.
const cvs=(...lines)=>lines.join('\n'), upFile=(name,text)=>({name,mimeType:'text/csv',buffer:Buffer.from(text)})
const AMEX=cvs('American Express card statement export','Card holder: K TEST','Date,Description,Amount,Card,Reference',
 '25/08/2026,AMAZON MKTPLACE PMTS,12.34,Platinum,AT2001','26/08/2026,SAINSBURYS S/MKTS,45.60,Platinum,AT2002')
const BANK=cvs('Halifax current account 12345678','Date,Description,Debit,Credit,Balance',
 '25/08/2026,AMEX PAYMENT,61.14,0.00,938.86','26/08/2026,SALARY ACME LTD,0.00,2000.00,2938.86')
const BADBAL=cvs('Date,Description,Debit,Credit,Balance','25/08/2026,COFFEE,3.20,0.00,100.00','26/08/2026,TEA,2.10,0.00,97.00')
// A file that cannot be read is refused in the reader's own words and never blocks another.
await p.setInputFiles('#up-files',[upFile('empty.csv',''),upFile('badbal.csv',BADBAL),upFile('amex.csv',AMEX),upFile('bank.csv',BANK)])
await has('4 files read · 1 would import · 1 needs an opening balance · 2 refused','#up-status')
await has('REFUSED','#up-files-list');await has('The file is empty','#up-files-list')
await has('does not walk with the amounts','#up-files-list')
await has('NEEDS OPENING','#up-files-list');await has('WOULD IMPORT','#up-files-list')
await has('American Express card CSV export','#up-files-list')
await has('one Amount column and the file names American Express','#up-files-list')
await has('Halifax/Acct-5678','#up-files-list');await has('AMEX PAYMENT','#up-files-list')
await fits()
// Check writes nothing: the card export states no running balance, so the card asks what the account
// stood at before the period, in pounds, and remembers the answer across a re-check.
await p.setInputFiles('#up-files',[upFile('amex.csv',AMEX),upFile('bank.csv',BANK)])
await has('2 files read · 1 would import · 1 needs an opening balance','#up-status')
await has('stood at on 2026-08-24','#up-files-list');await has('£1,000.00 → £2,938.86','#up-files-list')
await p.fill('#up-open0','0');await p.click('#up-check')
await has('2 files read · 2 would import','#up-status');assert.equal(await p.locator('#up-confirm').isDisabled(),false)
await has('£0.00 → -£57.94','#up-files-list');assert.equal(await p.locator('#up-open0').count(),0)
// Confirm imports both statements into this tab's memory and the report shows the engine's figures.
await p.click('#up-confirm');await has('Imported 2 statements · held in this tab only','#up-status')
for(const t of ['Imported in this tab','2026-08-25 → 2026-08-26 · 2 statements · 4 rows · 2 accounts','Cash across the imported accounts',
 '£2,880.92','£119.08','£1,880.92','94%','+£1,880.92','— none recorded'])
 await has(t,'#up-report')
for(const t of ['American Express Platinum','Credit card','-£57.94','Halifax account 5678','Cash account','£2,938.86'])
 await has(t,'#up-report')
for(const t of ['Amex/Platinum/2026-08-25','Halifax/Acct-5678/2026-08-25','£1,000.00 → £2,938.86'])
 await has(t,'#up-report')
// The same figures, read straight from the engine: the page adds layout and no arithmetic of its own.
{const got=await p.evaluate(()=>{const l=ENG.loadLedger(up.session),sm=ENG.summary(l,0)
 return {keys:l.map(s=>s.key),rows:l.flatMap(s=>s.rows).length,cash:ENG.totalBalance(l),
  income:sm.s.income,spend:sm.s.spend,net:sm.s.net,start:sm.start,t:sm.t,
  accounts:ENG.accountCoverage(up.session).map(a=>[a.key,a.kind,a.opening,a.openingKnown]),
  trend:ENG.netWorthTrend({ledger:l,debts:{},start:sm.first,t:sm.t}).values}})
 assert.deepStrictEqual(got.keys,['Amex/Platinum/2026-08-25','Halifax/Acct-5678/2026-08-25'])
 assert.deepStrictEqual({rows:got.rows,cash:got.cash,income:got.income,spend:got.spend,net:got.net},
  {rows:4,cash:288092,income:200000,spend:11908,net:188092})
 assert.deepStrictEqual([got.start,got.t],['2026-08-20','2026-08-26'])
 assert.deepStrictEqual(got.accounts,[['Amex/Platinum','liability',0,true],['Halifax/Acct-5678','cash',100000,true]])
 assert.deepStrictEqual(got.trend,[100000,92652,288092])}
// The reporting periods are the demo's five, and each one restates the same imported rows.
assert.deepEqual(await p.locator('#up-period option').allInnerTexts(),['Week to date','Month to date','Rolling 30 days','Year to date','Lifetime'])
await p.selectOption('#up-period',{index:3})
await has('Income less spending over 2026-01-01 → 2026-08-26','#up-report');await has('Spending by category · Year to date','#up-charts')
await p.selectOption('#up-period',{index:4});await has('Income less spending over 2026-08-25 → 2026-08-26','#up-report')
await p.selectOption('#up-period',{index:0});await has('Income less spending over 2026-08-20 → 2026-08-26','#up-report')
// Charts drawn from the imported rows inside their viewBox.
assert.equal(await p.locator('#up-charts svg').count(),2)
{const geo=await p.locator('#up-charts svg').evaluateAll(list=>list.map(svg=>{
  const vb=svg.getAttribute('viewBox').split(' ').map(Number)
  return {vb,label:svg.getAttribute('aria-label'),shapes:[...svg.querySelectorAll('polyline')].map(el=>Array.from(el.points,p=>[p.x,p.y])).flat()
   .concat([...svg.querySelectorAll('rect')].map(r=>['x','y','width','height'].map(k=>Number(r.getAttribute(k)))).flatMap(([x,y,w,h])=>[[x,y],[x+w,y+h]]))}}))
 assert.deepEqual(geo.map(s=>s.vb.join(' ')),['0 0 640 110','0 0 640 110'])
 assert.deepEqual(geo.map(s=>s.label),['Cash over the imported period','Income and expenditure by week'])
 for(const s of geo)assert(s.shapes.length>1&&s.shapes.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=640&&y>=0&&y<=110),'upload chart geometry outside viewBox')}
for(const t of ['Cash across the imported accounts','Income versus expenditure','Spending by category · Week to date','1 weekly bucket over 2026-08-24 → 2026-08-26'])
 await has(t,'#up-charts')
await fits()
// Nothing the files carried was written to this browser's storage.
assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)),/Amex|SAINSBURYS|Halifax/)
// The same files again are skipped by their digest, and the report is untouched.
await p.setInputFiles('#up-files',[upFile('amex.csv',AMEX),upFile('bank.csv',BANK)])
await has('2 files read · 0 would import · 2 skipped','#up-status');await has('SKIPPED','#up-files-list')
await has('This exact file is already imported','#up-files-list')
assert.equal(await p.locator('#up-confirm').isDisabled(),true);await has('£2,880.92','#up-report')
// A category taught in this tab is an exact description match: a Transfer rule takes the card
// repayment out of income and expenditure without touching a single imported row.
await has('Category review · 3','#up-report');await has('Learned rules · 0','#up-report')
await p.selectOption('select[aria-label="Category for AMEX PAYMENT"]','Transfer')
await has('Category review · 2','#up-report');await has('Learned rules · 1','#up-report')
await has('£1,942.06','#up-report');await has('97%','#up-report');await fits()
// Budget versus actual: a monthly limit typed here is integer pennies in this tab's session and
// nowhere else. With no limit the chart panel says so; a limit on a category with no categorised
// spending is a limit, not a zero guess; teaching the rule moves the row and both plan figures follow.
{const stored=await p.evaluate(()=>JSON.stringify(localStorage))
 await has('Budget versus actual','#up-report');await has('NO LIMIT','#up-report')
 await has('No category budget set yet','#up-charts')
 await p.fill('#up-lim0','30');await p.press('#up-lim0','Enter')
 await has('Monthly budget for Groceries set to £30.00','#up-status')
 await has('LEFT £30.00','#up-report');await has('Groceries · left £30.00','#up-charts')
 await has('£0.00 / £30.00','#up-charts')
 {const b=await p.evaluate(()=>{const l=ENG.loadLedger(up.session),bc=ENG.budgetCompare(up.session,l)
   return {cats:ENG.BUDGET_CATEGORIES,set:bc.set,limit:bc.limitTotal,actual:bc.actualTotal,
    remaining:bc.remainingTotal,spend:bc.spendTotal,month:bc.monthFrom+' → '+bc.monthTo,
    last:bc.previousMonth.from+' → '+bc.previousMonth.to,row:bc.rows[0]}})
  assert.deepStrictEqual(b.cats,['Groceries','Travel','Home','Dining','Other'])
  assert.deepStrictEqual([b.set,b.limit,b.actual,b.remaining,b.spend],[1,3000,0,3000,5794])
  assert.equal(b.month,'2026-08-01 → 2026-08-26');assert.equal(b.last,'2026-07-01 → 2026-07-31')
  assert.deepStrictEqual([b.row.category,b.row.limit,b.row.actual,b.row.over],[ 'Groceries',3000,0,false])}
 await p.selectOption('select[aria-label="Category for SAINSBURYS S/MKTS"]','Groceries')
 await has('Category review · 1','#up-report');await has('Learned rules · 2','#up-report')
 await has('OVER £15.60','#up-report');await has('Groceries · over £15.60','#up-charts')
 await has('£45.60 / £30.00','#up-charts')
 await p.fill('#up-lim1','20');await p.press('#up-lim1','Enter')
 await has('Monthly budget for Travel set to £20.00','#up-status');await has('LEFT £20.00','#up-report')
 await has('Overall monthly limit · 2 set','#up-report');await has('£50.00','#up-budget')
 await has('+£4.40','#up-budget');assert.equal(await p.locator('#up-charts progress[data-budget]').count(),2)
 // An amount the engine refuses changes nothing at all.
 await p.fill('#up-lim1','-5');await p.press('#up-lim1','Enter')
 await has('Nothing changed · Invalid pounds amount','#up-status')
 await has('Overall monthly limit · 2 set','#up-report');await has('£50.00','#up-budget')
 // Emptying a limit removes it; the panel and the totals are redrawn without it.
 await p.fill('#up-lim1','');await p.press('#up-lim1','Enter')
 await has('No budget for Travel any more','#up-status');await has('Overall monthly limit · 1 set','#up-report')
 await has('NO LIMIT','#up-report');assert.equal(await p.locator('#up-charts progress[data-budget]').count(),1)
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),stored,'a budget limit is stored nowhere')
 await fits()}
// D-17: an extended card export that re-states the days already imported is trimmed in the tab too.
// The opening typed for the first import no longer overrides the chain's own balance, so only the
// new day is written and the chain still ties. A fresh engine session keeps this off the live one.
{const ext=await p.evaluate(async AMEX=>{
 const cvs=(...l)=>l.join('\n'),st=ENG.createSession()
 const first=await ENG.confirmIntake(st,[{name:'amex.csv',text:AMEX,openingPennies:0}])
 const extended=cvs('American Express card statement export','Card holder: K TEST','Date,Description,Amount,Card,Reference',
  '25/08/2026,AMAZON MKTPLACE PMTS,12.34,Platinum,AT2001','26/08/2026,SAINSBURYS S/MKTS,45.60,Platinum,AT2002',
  '27/08/2026,TFL TRAVEL CH,8.90,Platinum,AT2003')
 const out=await ENG.confirmIntake(st,[{name:'amex-extended.csv',text:extended,openingPennies:0}])
 const led=ENG.loadLedger(st)
 return {first:first.accepted.length,files:out.files.map(f=>[f.outcome,f.reason,f.overlap?f.overlap.rows:null]),
  accepted:out.accepted,rows:led.flatMap(s=>s.rows).length,chain:led.map(s=>[s.key,s.open,s.close])}
},AMEX)
 assert.equal(ext.first,1)
 assert.deepStrictEqual(ext.files,[['accept',null,2]],'The two re-stated days are left out and counted')
 assert.deepStrictEqual(ext.accepted,['Amex/Platinum/2026-08-27'])
 assert.equal(ext.rows,3,'No row was imported twice')
 assert.deepStrictEqual(ext.chain,[['Amex/Platinum/2026-08-25',0,-5794],['Amex/Platinum/2026-08-27',-5794,-6684]])}
// A reload forgets the whole session: the tab holds its rows in memory and nowhere else.
await p.reload();await openDev()
await has('Nothing is imported in this tab yet','#up-report')
assert.equal((await p.innerText('#up-status')).trim(),'');assert.equal(await p.locator('#up-files-list *').count(),0)
assert.equal(await p.locator('#up-charts *').count(),0);assert.equal(await p.locator('#up-confirm').isDisabled(),true)
await has('12 reconciled','#history')
// So the same files import again — the digest went with the session — and Clear forgets them too.
await p.setInputFiles('#up-files',[upFile('amex.csv',AMEX),upFile('bank.csv',BANK)])
await has('2 files read · 1 would import · 1 needs an opening balance','#up-status')
await p.fill('#up-open0','0');await p.click('#up-check');await has('2 files read · 2 would import','#up-status')
await p.click('#up-confirm');await has('Imported 2 statements','#up-status');await has('£2,880.92','#up-report')
// The reload forgot the budget limits with the rest of the session.
await has('Overall monthly limit · 0 set','#up-report');await has('NO LIMIT','#up-report')
await has('No category budget set yet','#up-charts')
await p.click('#up-clear');await has('Cleared. Every row read in this tab is gone.','#up-status')
await has('Nothing is imported in this tab yet','#up-report')
assert.equal(await p.locator('#up-charts svg').count(),0);assert.equal(await p.locator('#up-files-list *').count(),0)
assert.equal(await p.locator('#up-confirm').isDisabled(),true)
assert.deepEqual(errors,[])
assert.deepEqual([...new Set(requests)].sort(),[base,base+'assets/app.js',base+'assets/cloud.js',base+'assets/local.js',base+'assets/site.css'],'the upload path adds no request')
assert(requests.every(url=>!url.includes('ykqwbtfcvvnzfyrvctsc')),'nothing calls the hosted private origin while signed out')
await fits()
// Debt snapshot, backup, reload persistence, reset and restore.
await p.fill('#debt','750');await p.click('#owed button');await has('£750.00','#wealth')
let [backup]=await Promise.all([p.waitForEvent('download'),p.click('#backup')])
let file={name:'demo.json',mimeType:'application/json',buffer:fs.readFileSync(await backup.path())}
p.on('dialog',d=>d.accept())
await p.reload();await openDev()
await has('12 reconciled','#history');await has('£750.00','#wealth')
assert.equal(await p.inputValue('#amount'),'100');assert.equal(await p.inputValue('#rule0'),'Home')
assert.equal(await p.inputValue('#lim0'),'50');assert.equal(await p.inputValue('#lim1'),'200')
await Promise.all([p.waitForEvent('load'),p.click('#clear')]);await openDev()
await has('10 reconciled','#history');assert.equal(await p.inputValue('#lim0'),'')
await p.setInputFiles('#restore',{...file,buffer:Buffer.from('{}')})
await p.locator('#status').filter({hasText:'Invalid backup'}).waitFor()
await has('10 reconciled','#history')
// A tampered category limit (negative pennies, or a category outside the budget set) is refused and changes nothing.
for(let caps of [{Groceries:-5},{Study:100}]){
 let tampered={...JSON.parse(file.buffer.toString()),limits:caps}
 await p.setInputFiles('#restore',{...file,buffer:Buffer.from(JSON.stringify(tampered))})
 await p.locator('#status').filter({hasText:'Invalid backup'}).waitFor()
 await has('10 reconciled','#history');assert.equal(await p.inputValue('#lim0'),'')
}
await p.setInputFiles('#restore',file);await p.locator('#status').filter({hasText:'Backup restored'}).waitFor()
await has('12 reconciled','#history');await has('£750.00','#wealth');await has('Category review · 0','#import')
assert.equal(await p.inputValue('#lim0'),'50')
await p.setViewportSize({width:1280,height:900});await p.reload();await openDev()
await has('12 reconciled','#history');await fits()
await p.click('#map summary');await fits()
if(process.env.MAP_OUTPUT)await p.locator('#map').screenshot({path:process.env.MAP_OUTPUT})
console.log('PASS · project path, isolation, overview, periods, charts, accounts, imports, review, budget, debt, persistence, reset, backup restore, progress register, upload path, in-tab budget')
}finally{server.close();await browser.close()}
})()