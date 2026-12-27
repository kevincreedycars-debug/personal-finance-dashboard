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
const pageText=l=>p.innerText(l)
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
assert.equal(live.milestones.length,10);assert.equal(await p.innerText('#version'),live.version)
assert.equal(await p.locator('#progress table').first().locator('tbody tr').count(),live.milestones.length)
await has('M10','#progress');await has('Owner decisions outstanding','#progress')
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
assert.deepEqual(requests.sort(),[base,base+'assets/app.js',base+'assets/local.js',base+'assets/site.css'])
// Debt snapshot, backup, reload persistence, reset and restore.
await p.fill('#debt','750');await p.click('#owed button');await has('£750.00','#wealth')
let [backup]=await Promise.all([p.waitForEvent('download'),p.click('#backup')])
let file={name:'demo.json',mimeType:'application/json',buffer:fs.readFileSync(await backup.path())}
p.on('dialog',d=>d.accept())
await p.reload()
await has('12 reconciled','#history');await has('£750.00','#wealth')
assert.equal(await p.inputValue('#amount'),'100');assert.equal(await p.inputValue('#rule0'),'Home')
assert.equal(await p.inputValue('#lim0'),'50');assert.equal(await p.inputValue('#lim1'),'200')
await Promise.all([p.waitForEvent('load'),p.click('#clear')])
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
await p.setViewportSize({width:1280,height:900});await p.reload()
await has('12 reconciled','#history');await fits()
await p.click('#map summary');await fits()
if(process.env.MAP_OUTPUT)await p.locator('#map').screenshot({path:process.env.MAP_OUTPUT})
console.log('PASS · project path, isolation, overview, periods, charts, accounts, imports, review, budget, debt, persistence, reset, backup restore, progress register')
}finally{server.close();await browser.close()}
})()