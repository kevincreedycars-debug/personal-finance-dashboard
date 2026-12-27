const $=id=>document.getElementById(id), money=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n/100),
date=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),
banks=['River','Hill'], cats=['Review','Groceries','Travel','Home','Dining','Other'],
budgetCats=['Groceries','Travel','Home','Dining','Other'], MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
headers=['date,id,description,amount','id,date,description,debit,credit']
// The hosted owner-only dashboard (private repository, DEPLOY.md §4.5): the public page carries one
// labelled link to it and nothing else — a top-level navigation, so no page here calls the private
// origin's API and no cross-origin cookie is involved. Empty hides the entry; an https address shows it.
const PRIVATE_DASHBOARD='https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/'
function ownerLink(){
const link=$('private-link'), entry=$('private-entry')
if(!link||!entry||!/^https:\/\/[^\s"'<>]+$/.test(PRIVATE_DASHBOARD))return
link.href=PRIVATE_DASHBOARD;entry.hidden=false
}
let ledger=[],budget=120000, pending=null, blocked=0
const end=()=>ledger.at(-1)?.to||'2026-05-24', balance=i=>ledger.filter(s=>s.i===i).at(-1)?.close??[90000,250000][i]
function sample(i,k=ledger.length/2){
let start=date(end(),1),opening=balance(i), closing=opening
let rows=(i?[[2,'MOVE',10000]]:[[0,'Pay',55000],[1,'Market',-8200],[2,'MOVE',-10000],[3,'Rail',-3100],[4,k===4?'Kiosk':'Cafe',k===3?-9200:-2200],...(k%4===1?[[5,'Rent',-65000]]:[])]).map(([n,m,a],j)=>{
closing+=a;let d=date(start,n),id=start+'-'+j
return (i?[id,d,m,'',(a/100).toFixed(2)]:[d,id,m,(a/100).toFixed(2)]).join(',')
})
return [['MOCK',banks[i],i?'Saver':'Daily','GBP',start,date(start,6),opening,closing].join(','),headers[i],...rows].join('\n')
}
function check(ok,msg){if(!ok)throw Error(msg)}
function parse(raw){
let [meta,h,...lines]=raw.trim().split(/\r?\n/),[tag,bank,acct,c,from,to,a,b,...extra]=meta.split(','),i=banks.indexOf(bank)
check(tag==='MOCK'&&i>=0&&acct===(i?'Saver':'Daily')&&c==='GBP'&&!extra.length&&h===headers[i],'Unexpected mock source, account, currency or columns')
let key=bank+'/'+acct+'/'+from
check(!ledger.some(s=>s.key===key),'Duplicate statement period · '+bank)
check(from===date(end(),1)&&to===date(from,6),'Expected week beginning '+date(end(),1))
check(a===String(balance(i))&&/^-?\d{1,11}$/.test(b),'Opening balance mismatch or invalid close')
let seen=new Set(ledger.flatMap(s=>s.rows.map(r=>r.id)))
let rows=lines.map(line=>{
let fields=line.split(','),[d,id,m,x,y]=fields
if(i)[d,id]=[id,d]
check(fields.length===4+i&&/^[-a-zA-Z0-9]{1,40}$/.test(id)&&/^[a-zA-Z0-9 .-]{1,60}$/.test(m),'Malformed transaction')
id=bank+'/'+acct+'/'+id
check(!seen.has(id),'Repeated transaction ID');seen.add(id)
check(Array.from({length:7},(_,n)=>date(from,n)).includes(d),'Date outside statement')
if(i){check(Boolean(x)!==Boolean(y)&&!/[+-]/.test(x+y),'Expected one positive debit or credit');x=x?'-'+x:y}
check(/^-?\d{1,8}\.\d{2}$/.test(x)&&Number(x)!==0,'Invalid GBP amount')
let amount=Number(x.replace('.',''))
return {id,d,m,amount,cat:m==='MOVE'?'Transfer':amount>0?'Income':({__proto__:null,Market:'Groceries',Rail:'Travel',Rent:'Home',Cafe:'Dining'})[m]||'Review'}
})
check(rows.reduce((v,r)=>v+r.amount,+a)===+b,'Closing balance mismatch · '+bank)
return {key,i,from,to,open:+a,close:+b,rows}
}
function stage(inputs){
let batch=inputs.map(parse).sort((a,b)=>a.i-b.i)
check(batch.length===2&&batch[0].i!==batch[1].i,'Choose one statement from each bank together')
let [a,b]=batch.map(s=>s.rows.filter(r=>r.cat==='Transfer'))
check(!a.length&&!b.length||a.length===1&&b.length===1&&a[0].d===b[0].d&&a[0].amount===-b[0].amount,'Unmatched MOVE transfer')
return batch
}
function stats(from,to){
let income=0,spend=0,groups={}
for(let r of ledger.flatMap(s=>s.rows))if(r.d>=from&&r.d<=to&&r.cat!=='Transfer'){
if(r.amount>0)income+=r.amount
else{spend-=r.amount;groups[r.cat]=(groups[r.cat]||0)+-r.amount}}
return {income,spend,groups,net:income-spend}
}// Reporting periods in selector order. Week to date, month to date and rolling 30 days keep the
// v0.1.1 positions; year to date and lifetime are appended.
const PERIODS=['Week to date','Month to date','Rolling 30 days','Year to date','Lifetime']
const all=()=>ledger.flatMap(s=>s.rows), monthStart=t=>t.slice(0,8)+'01', signed=n=>(n>0?'+':'')+money(n)
function periodStart(i,t){return [date(t,-6),monthStart(t),date(t,-29),t.slice(0,4)+'-01-01',ledger[0]?.from||t][i]}
// One point per day: cash reconstructed backwards from the closing balances, debt carried forward.
function series(from){
let rows=all(),cash=balance(0)+balance(1),out=[]
for(let d=end();d>=from;d=date(d,-1)){
let day=rows.filter(r=>r.d===d),inc=0,spend=0
for(let r of day)if(r.cat!=='Transfer')r.amount>0?inc+=r.amount:spend-=r.amount
out.unshift({d,cash,debt:debtAt(d),net:cash-debtAt(d),inc,spend})
cash-=day.reduce((s,r)=>s+r.amount,0)
}
return out
}
const netOn=(days,d)=>{let hit=days[0];for(let p of days)if(p.d<=d)hit=p;return hit.net}
const monthLabel=m=>MONTHS[+m.slice(5,7)-1]+' '+m.slice(2,4)
// Weekly buckets for windows up to 31 days, monthly buckets beyond that.
function bucketize(days){
let weekly=days.length<=31,from=days[0].d,map=new Map()
for(let p of days){
let k=weekly?'w/c '+date(from,7*Math.floor((Date.parse(p.d)-Date.parse(from))/604800000)):p.d.slice(0,7)
let b=map.get(k)||{label:weekly?k:monthLabel(k),inc:0,spend:0}
b.inc+=p.inc;b.spend+=p.spend;map.set(k,b)
}
return [...map.values()]
}
function line(values,label){
let low=Math.min(...values),span=Math.max(...values)-low||1
let pts=values.map((v,i)=>(i*640/((values.length-1)||1)).toFixed(1)+','+(100-(v-low)*90/span).toFixed(1)).join(' ')
return '<svg viewBox="0 0 640 110" role="img" aria-label="'+label+'"><polyline points="'+pts+'" fill="none" stroke="#188367" stroke-width="4"/></svg>'
}
function bars(rows,label){
let max=Math.max(1,...rows.flatMap(r=>[r.inc,r.spend])),w=640/rows.length
return '<svg viewBox="0 0 640 110" role="img" aria-label="'+label+'">'+rows.map((r,i)=>{
let x=i*w+2,bw=w/2-3
return '<rect x="'+x.toFixed(1)+'" y="'+(108-100*r.inc/max).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+(100*r.inc/max).toFixed(1)+'" fill="#268065" rx="2"/>'
+'<rect x="'+(x+bw+2).toFixed(1)+'" y="'+(108-100*r.spend/max).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+(100*r.spend/max).toFixed(1)+'" fill="#cf8a22" rx="2"/>'
}).join('')+'</svg>'
}
const tile=(l,v)=>'<div class=tile><span>'+l+'</span><b>'+v+'</b></div>'
const kv=(l,v)=>'<div class=kv><span>'+l+'</span><b>'+v+'</b></div>'
const row=(a,b)=>'<div class=row><span>'+a+'</span><b>'+b+'</b></div>'
function renderOverview(c){
let {t,start,s,w,mt,delta,drivers,days,cash,debt,net}=c,rate=s.income?Math.round(100*s.net/s.income):null,
wk=netOn(days,t)-netOn(days,date(t,-7)),mm=netOn(days,t)-netOn(days,date(monthStart(t),-1))
$('overview').innerHTML='<small>'+start+' → '+t+'　·　Both accounts reconciled through '+t+'</small>'
+'<aside><header>'+[['Total net worth',net],['Total cash',cash],['Outstanding debt',debt]].map(([l,n])=>'<div>'+l+'<strong>'+money(n)+'</strong></div>').join('')+'</header><hr>'
+banks.map((b,i)=>b+' · '+money(balance(i))).join('　/　')+'</aside>'
+'<section><article><h2>'+$('period').value+'</h2><div class=tiles>'
+[['Income',money(s.income)],['Expenditure',money(s.spend)],['Net savings',money(s.net)],['Savings rate',rate===null?'—':rate+'%'],['Weekly wealth change',signed(wk)],['Monthly wealth change',signed(mm)]]
.map(x=>tile(x[0],x[1])).join('')
+'</div><small>Income less spending; matched transfers excluded and review items counted as spending. Savings rate = net savings ÷ income. Wealth change is cash movement less debt movement over the last seven days and over the month so far.</small></article>'
+'<article><h2>This week vs last</h2><strong>'+money(w.net)+' net</strong><p>'+money(Math.abs(delta))+(delta<0?' less':delta?' more':' change')+' than last week. '+(drivers.length?'Largest impact on savings came from '+drivers[0][0]+'.':'No category changes.')+'</p>'
+drivers.map(([c2,n])=>row(c2+' impact',(n>0?'+':'')+money(n))).join('')
+'<small>Income less spending. Matched transfers excluded. Review items count towards spending.</small></article></section>'
+'<section><article><h2>Monthly spending limit</h2><strong>'+money(Math.abs(budget-mt.spend))+(budget>=mt.spend?' left':' over')+'</strong><progress max="'+budget+'" value="'+mt.spend+'"></progress><p>'+money(mt.spend)+' spent this month</p><form id=limit>£ <input aria-label="Monthly budget" id=amount type=number required min=.01 max=9999999 step=.01 value="'+budget/100+'"> <button>Set budget</button></form></article></section>'
$('limit').onsubmit=e=>{e.preventDefault();budget=Math.round(100*Number($('amount').value));draw()}
}// Account management. Only the two synthetic statement feeds are operational; card, loan and
// business accounts are declared placeholders so the page never invents a balance.
const ACCOUNTS=[
 {n:'River · Daily',type:'Current account',own:'Personal',i:0},
 {n:'Hill · Saver',type:'Savings account',own:'Personal',i:1},
 {n:'Credit card',type:'Credit card',own:'Personal'},
 {n:'Loan',type:'Loan',own:'Personal'},
 {n:'Business current',type:'Current account',own:'Business'}
]
function renderAccounts(){
let cash=[0,1].map(i=>balance(i)),t=end(),
rows=ACCOUNTS.map(a=>'<tr><td>'+a.n+'</td><td>'+a.type+'</td><td>'+a.own+'</td><td><b>'+(a.i===undefined?'—':money(cash[a.i]))+'</b></td><td>'
 +(a.i===undefined?'<span class="tag sim">SIMULATED PLACEHOLDER</span><br><small>No adapter or balance source</small>':'<span class=tag>OPERATIONAL</span><br><small>From reconciled synthetic statements</small>')+'</td></tr>').join('')
$('accounts').innerHTML='<section><article><h2>Accounts</h2><div class=scroll><table><thead><tr><th>Account</th><th>Type</th><th>Ownership</th><th>Balance</th><th>State</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
+'<div class=grid2><div>'+kv('Personal cash',money(cash[0]+cash[1]))+kv('Business cash','— not connected')+kv('Total cash',money(cash[0]+cash[1]))+'</div>'
+'<div>'+kv('Outstanding debt · aggregate',money(debtAt(t)))+kv('Debt per liability','needs the private ledger')+'</div></div>'
+'<small>Personal and business accounts are kept apart: nothing from a business account counts towards the personal totals until a business adapter exists. Balances come from the two weekly synthetic statements in this browser.</small></article></section>'
}
function budgetBars(mt){
let set=budgetCats.filter(c=>limits[c])
if(!set.length)return '<p class=hint>No category budgets set yet. Add them in the Budget section to compare plan with actual.</p>'
return set.map(c=>{let lim=limits[c],act=mt.groups[c]||0,diff=lim-act
return '<div class=kv><span>'+c+' · '+(diff<0?'over':'left')+' '+money(Math.abs(diff))+'</span><b>'+money(act)+' / '+money(lim)+'</b></div>'
+'<progress '+(diff<0?'class=over ':'')+'max="'+lim+'" value="'+(act<lim?act:lim)+'"></progress>'}).join('')
}function renderCharts(c){
let {days,s,mt,t}=c,base=days[0].d,run=0,save=days.map(p=>{run+=p.inc-p.spend;return run})
let bk=bucketize(days),inc=bk.reduce((v,b)=>v+b.inc,0),spend=bk.reduce((v,b)=>v+b.spend,0)
let debtV=days.map(p=>p.debt),groups=Object.entries(s.groups).sort((a,b)=>b[1]-a[1])
$('charts').innerHTML='<section>'
+'<article><h2>Savings accumulation</h2><strong>'+money(save.at(-1))+'</strong>'+line(save,'Cumulative net savings')
+'<small>Cumulative income less spending from '+base+' to '+t+'. Transfers excluded.</small></article>'
+'<article><h2>Income versus expenditure</h2>'+bars(bk,'Income and expenditure by '+(days.length<=31?'week':'month'))
+'<small><span class=tag>INCOME</span> '+money(inc)+'　<span class="tag sim">EXPENDITURE</span> '+money(spend)+'　·　'+bk.length+' '+(days.length<=31?'weekly buckets':'monthly buckets')+'</small></article>'
+'<article><h2>Debt reduction</h2><strong>'+money(debtV.at(-1))+'</strong>'+line(debtV,'Debt carried forward')
+'<small>Peak '+money(Math.max(...debtV))+' · '+(debtV.at(-1)<=debtV[0]?'Reduced':'Increased')+' by '+money(Math.abs(debtV.at(-1)-debtV[0]))+' since '+base+' · Carried forward between snapshots</small></article>'
+'</section><section><article><h2>Spending by category · '+$('period').value+'</h2>'
+(groups.length?groups.map(([c2,n])=>kv(c2,money(n))+'<progress max="'+Math.max(1,s.spend)+'" value="'+n+'"></progress>').join(''):'<p class=hint>No spending in this period.</p>')
+'<small>'+money(s.spend)+' spent between '+c.start+' and '+t+'.</small></article>'
+'<article><h2>Budget versus actual</h2>'+budgetBars(mt)+'<small>Actual spending is month to date; limits are the monthly category budgets set in the Budget section.</small></article></section>'
}function renderImport(){
let rows=all().slice().sort((a,b)=>b.d.localeCompare(a.d)),review=rows.filter(r=>r.cat==='Review')
$('review').innerHTML='<article><h2>Category review · '+review.length+'</h2>'
+(review.length?review.map((r,i)=>'<div class=row><span>'+r.d+' · '+r.m+' '+money(-r.amount)+'</span><select aria-label="Category" id="cat'+i+'">'+cats.map(x=>'<option>'+x+'</option>').join('')+'</select></div>').join(''):'<p class=hint>Every transaction has a category.</p>')
+'<small>Choosing a category stores an exact merchant match that applies to past and future imports.</small></article>'
review.forEach((r,i)=>$('cat'+i).onchange=e=>{rules.set(r.m,e.target.value);draw()})
$('recon').innerHTML='<div class=scroll><table><thead><tr><th>Statement</th><th>Period</th><th>Rows</th><th>Balance</th><th>Status</th></tr></thead><tbody>'
+ledger.map(s=>'<tr><td><code>'+s.key+'</code></td><td>'+s.from+' → '+s.to+'</td><td>'+s.rows.length+'</td><td>'+money(s.open)+' → '+money(s.close)+'</td><td><span class=tag>RECONCILED</span></td></tr>').join('')
+'</tbody></table></div>'+kv('Statements reconciled',String(ledger.length))+kv('Reconciled through',end())+kv('Duplicates blocked this session',String(blocked))
+'<small>Each statement is accepted only when its closing balance equals the opening balance plus its movements and it continues the account chain without a gap.</small>'
}

function renderBudget(c){
let {mt,t}=c,pmEnd=date(monthStart(t),-1),pm=stats(pmEnd.slice(0,8)+'01',pmEnd),
allocated=budgetCats.reduce((v,x)=>v+(limits[x]||0),0),
rows=budgetCats.map((x,i)=>{let lim=limits[x]||0,act=mt.groups[x]||0,prev=pm.groups[x]||0
return '<tr><td>'+x+'</td><td><input type=number id="lim'+i+'" aria-label="'+x+' monthly budget" min=0 max=9999999 step=.01 value="'+(lim?lim/100:'')+'"></td><td><b>'+money(act)+'</b></td><td>'
 +(lim?(act>lim?'<span class="tag no">OVER '+money(act-lim)+'</span>':'<span class=tag>LEFT '+money(lim-act)+'</span>'):'<span class="tag plan">NO LIMIT</span>')
 +'</td><td>'+money(prev)+'</td></tr>'}).join('')
$('budget').innerHTML='<section><article><h2>Category budgets</h2><div class=scroll><table><thead><tr><th>Category</th><th>Monthly limit £</th><th>Actual · MTD</th><th>Remaining</th><th>Last month</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
+kv('Overall monthly limit',money(budget))+kv('Allocated to categories',money(allocated))+kv('Unallocated against overall limit',signed(budget-allocated))
+'<small>Leave a limit empty for no category budget. Limits are stored in pennies with the rest of the demo state and cleared by Reset demo. The overall limit still governs the monthly spending limit card.</small></article>'
+'<article><h2>History</h2>'+kv('This month to date',money(Object.values(mt.groups).reduce((v,n)=>v+n,0)))+kv('Last month',money(Object.values(pm.groups).reduce((v,n)=>v+n,0)))+kv('Month window',monthStart(t)+' → '+t)+kv('Previous month',pmEnd.slice(0,8)+'01 → '+pmEnd)
+'<small>Actual spending only: transfers excluded, review items included. Historical comparison uses complete calendar months.</small></article></section>'
budgetCats.forEach((x,i)=>$('lim'+i).onchange=e=>{let v=e.target.value.trim()
 if(v===''){delete limits[x]}else{let p=Math.round(100*Number(v));if(Number.isFinite(p)&&p>0&&p<=999999900)limits[x]=p;else delete limits[x]}
 draw()})
}

// Milestone register. Generated by tools/register.cjs from ROADMAP.md (milestone table), TASKS.md
// (blockers table) and CHANGELOG.md (current version and date). tests/test.cjs fails if this
// block and those documents disagree, so the page never states progress the documents do not.
const REGISTER=/* register:start */{"version":"0.10.0","validated":"2026-12-27","milestones":[{"id":"M1","name":"Development harness and baseline validation","state":"DONE","status":"DONE (2026-12-26)","depends":"—"},{"id":"M2","name":"GitHub repository and synthetic dashboard deployment","state":"DONE","status":"DONE (2026-12-26)","depends":"M1"},{"id":"M3","name":"Private database and authenticated backend","state":"IN PROGRESS","status":"IN PROGRESS — hosted and live since 2026-12-27 (Supabase project `ykqwbtfcvvnzfyrvctsc`, Edge Function `pf`, `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/`), local vault mode unchanged; open: the live `pg_dump` restore drill and the first real export (B-04)","depends":"M2"},{"id":"M4","name":"Bank statement import and reconciliation engine","state":"PLANNED","status":"PLANNED","depends":"M3"},{"id":"M5","name":"Transaction categorisation and budget engine","state":"PLANNED","status":"PLANNED","depends":"M4"},{"id":"M6","name":"Historical budget and net worth migration","state":"PLANNED","status":"PLANNED","depends":"M3, M5"},{"id":"M7","name":"Dashboard reporting and financial visualisation","state":"PLANNED","status":"PLANNED","depends":"M5, M6"},{"id":"M8","name":"Automated weekly processing","state":"PLANNED","status":"PLANNED","depends":"M4, M5, M7"},{"id":"M9","name":"Executive Assistant integration","state":"PLANNED","status":"PLANNED","depends":"M3, M7"},{"id":"M10","name":"Final security, reliability and operational validation","state":"PLANNED","status":"PLANNED","depends":"M2–M9"}],"blockers":[{"id":"B-01","blocker":"Repository owner, name, visibility, licence and intended audience not confirmed","blocks":"M2","state":"CLEARED","detail":"CLEARED 2026-12-26","action":"— owner confirmed account `kevincreedycars-debug`, repository `personal-finance-dashboard`, public, no licence, personal use"},{"id":"B-02","blocker":"Permission to run `git init`, commit, create the remote and enable Pages not granted","blocks":"M2","state":"CLEARED","detail":"CLEARED 2026-12-26","action":"— owner authorised `git init`, public repository creation, push to `main`, Pages from `main` with `/docs`"},{"id":"B-03","blocker":"Hosted deployment needs the owner's own accounts, keys and region (architecture approved 2026-12-27: Supabase PostgreSQL, a Node host, emailed one-time codes; the runtime is built and tested against a real PostgreSQL)","blocks":"M3 hosted provisioning (the dashboard also runs locally from the encrypted vault, so nothing day to day waits on this)","state":"CLEARED","detail":"CLEARED 2026-12-27 — the owner's Supabase project `ykqwbtfcvvnzfyrvctsc` holds the five hosted migrations and the Edge Function `pf`; the private dashboard is live at `https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf/` behind Supabase Auth, see `CHANGELOG.md` v0.8.0","action":"`DEPLOY.md` §2–§3 in the private repository: create the free Supabase project and its session-pooler string, the host account (Vercel CLI needs no Git remote; Render needs a private one), the Resend key, and set `PF_PG_URL`, `PF_OWNER_EMAILS`, `PF_MAIL_KEY` in the host environment. **Provisioned 2026-12-27** (Supabase project, five migrations, Edge Function `pf`, `PF_OWNER_EMAILS` as a function secret); the one thing left for the owner is the email check — sign in once at the live URL and confirm the code arrives"},{"id":"B-04","blocker":"No approved redacted bank exports, and banks/currencies/account ownership unconfirmed","blocks":"M4","state":"OPEN","detail":"OPEN — the two confirmed layouts (Amex card CSV, bank CSV with debit, credit and running balance) are recognised from their shape and pinned against synthetic files; nothing has been read from a real export","action":"Upload the first real statements through the dashboard (local operating mode) and report any refusal or misreading verbatim, or provide approved redacted exports"},{"id":"B-05","blocker":"Budget tab, personal share, date locale and debt sign convention unconfirmed","blocks":"M6","state":"OPEN","detail":"OPEN","action":"Review the mapping questions in `Finance-migration.md` (the untracked worksheet in this folder)"},{"id":"B-06","blocker":"Executive Assistant boundary and non-sensitive field allowlist not authorised","blocks":"M9","state":"OPEN","detail":"OPEN","action":"Separate written authorisation when M9 is scheduled"}]}/* register:end */
const CAPABILITIES=[
 {n:'Statement import, validation and reconciliation',op:1,d:'Runs in this browser on generated mock statements. The generic M4 import engine is built and tested in the private repository.'},
 {n:'Categorisation rules and manual overrides',op:1,d:'Exact merchant matches kept in this browser. The M5 rule engine runs in the private repository tests.'},
 {n:'Reporting periods, charts and budget comparison',op:1,d:'Computed from the browser ledger: week to date, month to date, rolling 30 days, year to date and lifetime.'},
 {n:'Backup and restore',op:1,d:'JSON export and integrity-checked restore in this browser only. No server copy exists.'},
 {n:'Bank statement adapters',op:0,d:'Awaiting approved redacted exports (B-04). Only the two synthetic layouts are supported.'},
 {n:'Private ledger, owner sign-in and hosted backup',op:0,d:'Built and tested locally in the private repository; hosting and secrets are blocked on B-03.'},
 {n:'Historical budget and net worth migration',op:0,d:'M6, blocked on B-05. Nothing is migrated yet.'},
 {n:'Business accounts and income',op:0,d:'Placeholder rows only; a separate business adapter is planned.'},
 {n:'Executive Assistant feed',op:0,d:'M9, disconnected by default and not authorised (B-06).'}
]


function renderProgress(){
let tag={DONE:'tag','IN PROGRESS':'tag sim',PLANNED:'tag plan',BLOCKED:'tag no'},r=REGISTER,
plain=s=>String(s).replace(/\*\*/g,'').replace(/`/g,''),
open=r.blockers.filter(b=>b.state==='OPEN'),done=r.milestones.filter(m=>m.state==='DONE').length,
ms=r.milestones.map(m=>'<tr><td><b>'+m.id+'</b></td><td>'+m.name+'</td><td><span class="'+(tag[m.state]||'tag')+'">'+m.state+'</span><br><small>'+plain(m.status)+'</small></td><td>'+m.depends+'</td></tr>').join('')
$('progress').innerHTML='<section><article><h2>Development progress</h2><p class=hint>Read from the milestone register: ROADMAP.md for milestones, TASKS.md for blockers, CHANGELOG.md for the version. The test suite fails if this page and those documents disagree.</p>'
+'<div class=tiles>'+tile('Dashboard version',r.version)+tile('Last validated',r.validated)+tile('Milestones done',done+' of '+r.milestones.length)+tile('Owner decisions open',String(open.length))+'</div>'
+'<div class=scroll><table><thead><tr><th>ID</th><th>Milestone</th><th>State</th><th>Depends on</th></tr></thead><tbody>'+ms+'</tbody></table></div></article>'
+'<article><h2>Owner decisions outstanding</h2>'+(open.length?open.map(b=>'<div class=row><span><b>'+b.id+'</b> '+plain(b.blocker)+'<br><small>Blocks '+plain(b.blocks)+'</small></span></div><small>'+plain(b.action)+'</small>').join(''):'<p class=hint>None outstanding.</p>')+'</article></section>'
+'<section><article><h2>Operational here versus simulated</h2><div class=scroll><table><thead><tr><th>Function</th><th>State</th></tr></thead><tbody>'
+CAPABILITIES.map(c=>'<tr><td>'+c.n+'</td><td>'+(c.op?'<span class=tag>OPERATIONAL · BROWSER DEMO</span>':'<span class="tag sim">SIMULATED PLACEHOLDER</span>')+'<br><small>'+c.d+'</small></td></tr>').join('')
+'</tbody></table></div></article></section>'
}


function draw(){
for(let r of all())if(r.amount<0&&r.cat!=='Transfer'&&rules.has(r.m))r.cat=rules.get(r.m)
let t=end(),week=date(t,-6),month=monthStart(t),start=periodStart($('period').selectedIndex,t),
s=stats(start,t),w=stats(week,t),prev=stats(date(t,-13),date(t,-7)),mt=stats(month,t),delta=w.net-prev.net,
drivers=[['Income',w.income-prev.income],...cats.map(c=>[c,(prev.groups[c]||0)-(w.groups[c]||0)])].filter(x=>x[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])),
days=series(ledger[0]?.from||t),cash=balance(0)+balance(1),debt=debtAt(t),
ctx={t,start,s,w,prev,mt,delta,drivers,days,cash,debt,net:cash-debt}
$('version').textContent=REGISTER.version
renderOverview(ctx);renderAccounts();renderCharts(ctx);renderImport();renderBudget(ctx);renderProgress()
trend(ledger[0]&&start<ledger[0].from?ledger[0].from:start,t,all().slice().sort((a,b)=>b.d.localeCompare(a.d)))
$('history').innerHTML='<article><details><summary>Statement ledger · '+ledger.length+' reconciled</summary>'
+ledger.slice().reverse().map(s=>'<details><summary>'+s.key+' → '+s.to+' · '+money(s.open)+' → '+money(s.close)+'</summary>'
+s.rows.map(r=>row(r.d+' · '+r.m+' / '+r.cat+'<br><code>'+r.id+'</code>',money(r.amount))).join('')+'</details>').join('')
+'</details></article>'
}
$('period').onchange=draw
;['sample','other'].forEach((id,i)=>$(id).onclick=()=>{let a=document.createElement('a')
a.href=URL.createObjectURL(new Blob([sample(i)],{type:'text/csv'}));a.download=(i?'hill':'river')+'-'+date(end(),1)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)})



$('files').onchange=async e=>{
let input=e.target,list=[...input.files];input.value='';input.disabled=true;pending=null
$('preview').replaceChildren();$('status').textContent='';$('checks').innerHTML=''
try{
check(list.length===2&&list.every(f=>f.size<=100000&&/\.csv$/i.test(f.name)),'Select two CSV files up to 100 KB each')
check(batches.length<520,'Demo limit reached')
rawPair=await Promise.all(list.map(f=>f.text()));pending=stage(rawPair)
$('checks').innerHTML=kv('✓ Two CSV files selected · type and size checked','pass')
+pending.map(s=>kv('✓ '+s.key+' · opening balance matches the ledger','pass')).join('')
+kv('✓ Closing balance equals opening plus movements','pass')
+kv('✓ '+(pending.some(s=>s.rows.some(r=>r.cat==='Transfer'))?'Matched MOVE transfer across both accounts':'No transfers to match'),'pass')
+kv('✓ Duplicate check · statement key, row keys and week start are unused','pass')
$('preview').innerHTML=pending.map(s=>'<p><b>'+s.key+'</b> through '+s.to+' · '+s.rows.length+' entries · '+money(s.open)+' → '+money(s.close)+'</p>').join('')
+'<button id=confirm>Confirm sources and import</button> <button id=cancel>Cancel</button>'
$('confirm').onclick=()=>{
 try{
 check(pending,'Choose files again')
 let q=pending;pending=null;$('preview').replaceChildren()
 ledger.push(...q);batches.push(rawPair)
 $('status').textContent='Imported '+q.length+' statements through '+q[0].to
 $('checks').innerHTML+=kv('✓ Imported through '+q[0].to,'done')
 draw()
 }catch(err){$('status').textContent='Nothing imported · '+err.message}
}
$('cancel').onclick=()=>{pending=null;$('preview').replaceChildren();$('checks').innerHTML='';$('status').textContent='Import cancelled. Nothing changed.'}
}catch(err){
 if(/Duplicate|Repeated/.test(err.message)){blocked++;draw()}
 $('checks').innerHTML+=kv('✗ '+err.message,'fail')
 $('status').textContent='Nothing imported · '+err.message
}finally{input.disabled=false}
}
init()
ownerLink()
