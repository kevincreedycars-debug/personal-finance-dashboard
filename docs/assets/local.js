const storageKey='pf-demo-v2:'+location.pathname.replace(/index\.html$/,'')
let batches=[],rules=new Map(),debts={},limits={},rawPair,paused=false,last=null
function snapshot(){return JSON.stringify({version:2,batches,budget,rules:[...rules],debts,limits})}
function save(){
 try{
 if(paused||localStorage.getItem(storageKey)!==last)throw Error()
 let data=snapshot()
 localStorage.setItem(storageKey,data);last=data
 $('saved').textContent='Saved in this browser · Unencrypted demo data'
 }catch{paused=true;$('saved').textContent='Saving paused. Storage unavailable or changed in another tab. Export before reloading.'}
}
function restore(data){
 let old=ledger,oldLimits=limits
 try{
 let x=JSON.parse(data)
 check(x.version===2&&Number.isSafeInteger(x.budget)&&x.budget>0&&x.budget<=999999900&&Array.isArray(x.batches)&&x.batches.length>=5&&x.batches.length<=520,'Invalid backup')
 let mapped=new Map(x.rules)
 for(let [m,c] of mapped)check(typeof m==='string'&&/^[a-zA-Z0-9 .-]{1,60}$/.test(m)&&cats.includes(c),'Bad category')
 let caps=x.limits===undefined?{}:x.limits
 check(caps&&typeof caps==='object'&&!Array.isArray(caps),'Bad category budgets')
 for(let [c,v] of Object.entries(caps))check(budgetCats.includes(c)&&Number.isSafeInteger(v)&&v>0&&v<=999999900,'Bad category budget')
 ledger=[]
 for(let pair of x.batches){
 check(Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==='string'&&v.length<=100000),'Bad batch')
 ledger.push(...stage(pair))
 }
 check(x.debts&&Object.getPrototypeOf(x.debts)===Object.prototype&&Object.hasOwn(x.debts,'2026-05-24'),'Missing opening debt')
 for(let [d,v] of Object.entries(x.debts))check((d==='2026-05-24'||ledger.some(s=>s.to===d))&&Number.isSafeInteger(v)&&v>=0&&v<=9999999999,'Bad debt snapshot')
 debts=x.debts;rules=mapped;batches=x.batches;budget=x.budget;limits={...caps}
 }catch(err){ledger=old;limits=oldLimits;throw err}
}
function resetDemo(){
 ledger=[];batches=[];rules.clear();limits={};budget=120000;debts={'2026-05-24':50000}
 for(let k=0;k<5;k++){
 let pair=[sample(0),sample(1)]
 ledger.push(...stage(pair));batches.push(pair);debts[end()]=50000-k*1000
 }
}
function init(){
 resetDemo()
 try{last=localStorage.getItem(storageKey);if(last!==null)restore(last)}catch{paused=true}
 $('backup').onclick=()=>{
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([snapshot()],{type:'application/json'}));a.download='demo-'+end()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 $('restore').onchange=async e=>{
 let file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
 check(file.size<=12000000,'Backup too large')
 let data=await file.text()
 if(!confirm('Replace the current demo with this backup?'))return
 restore(data);pending=null;$('preview').replaceChildren();draw();$('status').textContent='Backup restored'
 }catch{$('status').textContent='Invalid backup. No changes.'}
 }
 $('clear').onclick=()=>{if(confirm('Erase saved demo and restore samples?')){
 localStorage.removeItem(storageKey);location.reload()
 }}
 draw()
}
// Latest debt snapshot on or before a day; the earliest known debt carries back to earlier days
// so a period that starts before the first snapshot cannot produce an empty value.
const debtAt=d=>{
 let keys=Object.keys(debts).sort(),hit=keys.filter(x=>x<=d).at(-1)
 return debts[hit??keys[0]]??0
}
function trend(start,t,rows){
 let dates=[],values=[],cash=balance(0)+balance(1)
 for(let d=t;d>=date(start,-1);d=date(d,-1)){
 dates.unshift(d);values.unshift(cash-debtAt(d))
 cash-=rows.filter(r=>r.d===d).reduce((s,r)=>s+r.amount,0)
 }
 let low=Math.min(...values),span=Math.max(...values)-low||1
 let points=values.map((v,i)=>[i*640/(values.length-1),100-(v-low)*90/span].join(',')).join(' ')
 $('wealth').innerHTML='<section><article><h2>Net worth over time · cash less debt</h2><strong>'+money(values.at(-1))+'</strong>Change '+money(values.at(-1)-values[0])+'<svg viewBox="0 0 640 110" role="img" aria-label="Daily net worth"><polyline points="'+points+'" fill="none" stroke="#188367" stroke-width="4"/></svg><small>'+dates[0]+' → '+dates.at(-1)+' · Opening '+money(values[0])+' · Peak '+money(Math.max(...values))+' · One point per day, carried from the reconciled statements</small></article><article><h2>Amount owed</h2><strong>'+money(debtAt(t))+'</strong><small>Latest entry '+Object.keys(debts).sort().at(-1)+' · Carried forward until updated</small><form id=owed>£ <input type=number id=debt required aria-label="Amount owed" min=0 max=99999999.99 step=.01 value="'+debtAt(t)/100+'"> <button>Set at '+t+'</button></form></article></section>'
 $('owed').onsubmit=e=>{e.preventDefault();debts[t]=Math.round(100*Number($('debt').value));draw()}
 let names=[...new Set(rows.filter(r=>r.amount<0&&r.cat!=='Transfer').map(r=>r.m))]
 $('mapping').innerHTML=names.map((m,i)=>'<label class=row>'+m+'<select id="rule'+i+'">'+cats.map(c=>'<option>'+c+'</option>').join('')+'</select></label>').join('')
 names.forEach((m,i)=>{let el=$('rule'+i);el.value=rows.find(r=>r.m===m&&r.amount<0).cat;el.onchange=()=>{rules.set(m,el.value);draw()}})
 save()
}

// --- In-browser statement engine (v0.11.0) --------------------------------------------------------
// A port of the private repository's deterministic engine (engine/*.mjs) so the public page can read
// the owner's own exports where they already are: in this tab. Same reader, same declared-profile
// checks, same layout recognition, same import plan and same reporting arithmetic as the hosted
// service; no Node module, no network, no storage and no DOM is touched here. Every refusal keeps
// the reader's own sentence. Nothing below guesses a sign, a period or a balance.
const ENG=(()=>{
const LIMITS={csv2Bytes:1000000,budgetPennies:999999900,description:200,sourceId:40}
const CATEGORIES=['Review','Groceries','Travel','Home','Dining','Other']
const ROW_CATEGORIES=[...CATEGORIES,'Income','Transfer']
const RULE_CATEGORIES=[...CATEGORIES.filter(c=>c!=='Review'),'Transfer']
// The five categories a monthly budget can be set against: everything a spending rule can produce.
const BUDGET_CATEGORIES=RULE_CATEGORIES.filter(c=>c!=='Transfer')
const ACCOUNT_KEY=/^[A-Za-z][A-Za-z0-9-]{0,19}\/[A-Za-z][A-Za-z0-9-]{0,19}$/
function check(ok,msg){if(!ok)throw Error(msg)}

// ISO dates. Weeks are Monday–Sunday; a closing date is a Sunday. UTC arithmetic, never local time.
const DAY=86400000, isoDate=/^\d{4}-\d{2}-\d{2}$/
const addDays=(d,n)=>new Date(Date.parse(d)+DAY*n).toISOString().slice(0,10)
const isDate=d=>isoDate.test(String(d))&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d
const nextDay=d=>addDays(d,1), weekEnd=from=>addDays(from,6), monthStart=t=>t.slice(0,8)+'01', yearStart=t=>t.slice(0,4)+'-01-01'
const isWeekEnd=d=>isDate(d)&&new Date(d+'T00:00:00Z').getUTCDay()===0
const weekDates=from=>Array.from({length:7},(_,n)=>addDays(from,n))
const weekStartOf=d=>addDays(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const PERIODS=['Week to date','Month to date','Rolling 30 days','Year to date','Lifetime']
const periodStart=(index,t,firstFrom=t)=>[addDays(t,-6),monthStart(t),addDays(t,-29),yearStart(t),firstFrom][index]
const previousWeek=t=>[addDays(t,-13),addDays(t,-7)]

// Integer pennies everywhere. poundsToPennies is the owner form's text -> pennies, never floating point.
const GBP=/^-?\d{1,8}\.\d{2}$/
function poundsToPennies(value){
 const text=String(value).trim()
 check(/^\d{1,7}(\.\d{1,2})?$/.test(text),'Invalid pounds amount')
 const [whole,fraction='']=text.split('.')
 return Number(whole)*100+Number(fraction.padEnd(2,'0'))
}
// A balance may be negative (money owed), so the sign is kept apart from the unsigned grammar.
function poundsSigned(value){
 const text=String(value).trim(), negative=text[0]==='-'
 const pennies=poundsToPennies(negative?text.slice(1):text)
 return negative?-pennies:pennies
}
const weeklyToMonthly=pennies=>Math.floor((pennies*52+6)/12)
const isPennies=n=>Number.isSafeInteger(n)

// Deterministic classification, identical to the prototype and to engine/model.mjs.
const EXACT=new Map([['Market','Groceries'],['Rail','Travel'],['Rent','Home'],['Cafe','Dining']])
const classify=(description,amount)=>description==='MOVE'?'Transfer':amount>0?'Income':EXACT.get(description)||'Review'
const ledgerEnd=ledger=>ledger.reduce((max,s)=>(s.to>max?s.to:max),'')
const utf8Size=text=>new TextEncoder().encode(String(text)).length
// RFC 4180 reader: one pass, LF or CRLF, doubled quotes inside quoted fields, no trimming or
// coercion. Throws on an unterminated quoted field or a quote inside an unquoted field, so a
// truncated export can never be read as a shorter statement.
function parseCsv(text){
 const src=String(text??'')
 check(src.length,'Malformed CSV: empty file')
 const records=[];let record=[],field='',quoted=false,atFieldStart=true
 const endField=()=>{record.push(field);field='';atFieldStart=true}
 for(let i=0;i<src.length;i++){
  const c=src[i]
  if(quoted){
   if(c==='"'){if(src[i+1]==='"'){field+='"';i++}else quoted=false}
   else field+=c
   continue
  }
  if(c==='"'){check(atFieldStart,'Malformed CSV: quote inside an unquoted field');quoted=true;atFieldStart=false;continue}
  if(c===','){endField();continue}
  if(c==='\r'||c==='\n'){
   if(c==='\r'&&src[i+1]==='\n')i++
   endField();records.push(record);record=[];continue
  }
  field+=c;atFieldStart=false
 }
 check(!quoted,'Malformed CSV: unterminated quoted field')
 if(field.length||record.length){endField();records.push(record)}
 return records
}

// Declared-profile grammar. The browser carries the csv/2 dialect only (any period, any registered
// account, columns by header name); csv/1 and pdf/1 are the prototype's week and the PDF layout,
// which no browser upload produces. Every refusal keeps the private reader's wording.
const DATE_FORMATS=['yyyy-mm-dd','dd/mm/yyyy','mm/dd/yyyy']
const DATE_PARTS={
 'yyyy-mm-dd':/^(\d{4})-(\d{2})-(\d{2})$/,
 'dd/mm/yyyy':/^(\d{2})\/(\d{2})\/(\d{4})$/,
 'mm/dd/yyyy':/^(\d{2})\/(\d{2})\/(\d{4})$/
}
const AMOUNT=/^-?(?:\d{1,3}(?:,\d{3})+|\d{1,8})?\.\d{2}$/
const AMOUNT_LIKE=/^-?\(?(?:\d{1,3}(?:,\d{3})+|\d{1,8})?\.\d{2}\)?$/
const ROW_ORDERS=['oldest-first','newest-first']
const FIELDS=['date','description','amount','debit','credit','sourceId','balance']
const KEYS=['format','account','currency','from','to','open','close','dateFormat','columns',
 'skipRows','range','invertAmount','filterColumn','filterValue','trimOverlap','order']
const CSV_COLUMN=/^[\x20-\x7e]{1,60}$/
const matchesDateFormat=(text,format)=>Boolean(DATE_PARTS[format])&&DATE_PARTS[format].test(String(text??''))
function parseProfileDate(text,format,where=''){
 check(DATE_PARTS[format],'Unknown date format · '+format)
 const m=DATE_PARTS[format].exec(String(text??''))
 check(m,'Date does not match '+format+where)
 const [y,mo,d]=format==='yyyy-mm-dd'?[m[1],m[2],m[3]]:format==='dd/mm/yyyy'?[m[3],m[2],m[1]]:[m[3],m[1],m[2]]
 const iso=y+'-'+mo+'-'+d
 check(isDate(iso),'Invalid date'+where)
 return iso
}
function parseAmountPennies(text,where=''){
 const raw=String(text??'')
 check(AMOUNT.test(raw),'Invalid amount'+where)
 const negative=raw[0]==='-'
 const [whole,fraction]=raw.replace(/[-,]/g,'').split('.')
 const pennies=Number(whole)*100+Number(fraction)
 check(Number.isSafeInteger(pennies)&&pennies!==0,'Invalid amount'+where)
 return negative?-pennies:pennies
}
function parseBalancePennies(text,where=''){
 const raw=String(text??'')
 check(AMOUNT.test(raw),'Invalid balance'+where)
 const negative=raw[0]==='-'
 const [whole,fraction]=raw.replace(/[-,]/g,'').split('.')
 const pennies=Number(whole)*100+Number(fraction)
 check(Number.isSafeInteger(pennies),'Invalid balance'+where)
 return negative?-pennies:pennies
}
function checkDescription(text,where=''){
 const m=String(text??'')
 check(m.length>=1&&m.length<=LIMITS.description,'Description must be 1–'+LIMITS.description+' characters'+where)
 check(!/[\u0000-\u001f\u007f]/.test(m),'Description has control characters'+where)
 check(m.trim()===m,'Description has leading or trailing spaces'+where)
 return m
}
// Validate a declared profile and return it as the adapter will read it. Every failure names the
// field; nothing is defaulted except `skipRows`, which is 0 when absent.
function checkProfile(profile){
 check(profile&&typeof profile==='object'&&!Array.isArray(profile),'A statement profile is required')
 for(const key of Object.keys(profile))check(KEYS.includes(key),'Unknown profile field · '+key)
 const p={...profile}
 check(p.format==='csv/2','Profile format must be csv/2 on this page')
 check(typeof p.account==='string'&&p.account.length>0&&p.account.trim()===p.account,'Profile account must be bank/account')
 check(ACCOUNT_KEY.test(p.account),'Profile account must be bank/account, each part 1–20 letters, digits or hyphens')
 check(p.currency==='GBP','Profile currency must be GBP')
 check(isDate(p.from)&&isDate(p.to)&&p.from<=p.to,'Profile period must be ISO dates with from on or before to')
 check(p.open===undefined||Number.isSafeInteger(p.open),'Profile open balance must be integer pennies')
 check(p.close===undefined||Number.isSafeInteger(p.close),'Profile close balance must be integer pennies')
 check(DATE_FORMATS.includes(p.dateFormat),'Profile dateFormat must be one of '+DATE_FORMATS.join(', '))
 const columns=p.columns
 check(columns&&typeof columns==='object'&&!Array.isArray(columns),'Profile needs a columns mapping')
 for(const field of Object.keys(columns))check(FIELDS.includes(field),'Unknown profile column · '+field)
 check('date' in columns&&'description' in columns,'Profile needs a date and a description column')
 const single='amount' in columns,pair='debit' in columns||'credit' in columns
 check(single!==pair,'Profile needs either an amount column or debit and credit columns')
 if(pair)check('debit' in columns&&'credit' in columns,'Profile needs both debit and credit columns')
 for(const [field,value] of Object.entries(columns))check(typeof value==='string'&&CSV_COLUMN.test(value),'Column name invalid for '+field)
 check(new Set(Object.values(columns)).size===Object.keys(columns).length,'Profile maps two fields to one column')
 check(p.invertAmount===undefined||typeof p.invertAmount==='boolean','Profile invertAmount must be true or false')
 check(p.trimOverlap===undefined||typeof p.trimOverlap==='boolean','Profile trimOverlap must be true or false')
 const filtered=p.filterColumn!==undefined||p.filterValue!==undefined
 check(p.order===undefined||ROW_ORDERS.includes(p.order),'Profile order must be one of '+ROW_ORDERS.join(', '))
 if(filtered){
  check(typeof p.filterColumn==='string'&&CSV_COLUMN.test(p.filterColumn),'Profile filterColumn must be a column name')
  check(typeof p.filterValue==='string'&&p.filterValue.length>0&&p.filterValue.length<=120,'Profile filterValue must be 1-120 characters')
  check(!Object.values(columns).includes(p.filterColumn),'Profile filterColumn cannot be a mapped column')
 }
 check(p.range===undefined,'A '+p.format+' profile has no range')
 check(p.skipRows===undefined||(Number.isInteger(p.skipRows)&&p.skipRows>=0&&p.skipRows<=40),'Profile skipRows must be an integer from 0 to 40')
 p.skipRows=p.skipRows===undefined?0:p.skipRows
 return p
}

// The header row is located by `skipRows`, each declared field is looked up by name, and any
// undeclared column that carries money is refused rather than silently ignored.
const ZEROISH=/^0(\.0{1,2})?$/
const sourceIdRe=new RegExp('^[-a-zA-Z0-9]{1,'+LIMITS.sourceId+'}$')
function csvRows(text,p){
 check(typeof text==='string'&&text.length>0,'Statement file is empty')
 const records=parseCsv(text)
 check(p.skipRows<records.length,'Statement has no header row')
 const header=records[p.skipRows],at={}
 for(const [field,name] of Object.entries(p.columns)){
  const first=header.indexOf(name)
  check(first>=0,'Missing column · '+name)
  check(header.lastIndexOf(name)===first,'Ambiguous column · '+name)
  at[field]=first
 }
 let filterAt=-1
 if(p.filterColumn!==undefined){
  filterAt=header.indexOf(p.filterColumn)
  check(filterAt>=0,'Missing column · '+p.filterColumn)
  check(header.lastIndexOf(p.filterColumn)===filterAt,'Ambiguous column · '+p.filterColumn)
 }
 const width=header.length
 const data=records.slice(p.skipRows+1).filter(row=>row.some(cell=>cell!==''))
 check(data.length>0,'Statement has no rows')
 for(const row of data)check(row.length===width,'Row with '+row.length+' of '+width+' columns')
 const mapped=new Set(Object.values(at))
 for(let c=0;c<width;c++){
  if(mapped.has(c)||c===filterAt)continue
  check(!data.some(row=>AMOUNT_LIKE.test(String(row[c]??'').trim())),'Unmapped money column · '+header[c])
 }
 const kept=[];let filtered=0
 for(const [i,row] of data.entries()){
  if(filterAt>=0&&String(row[filterAt]??'').trim()!==p.filterValue.trim()){filtered++;continue}
  kept.push({n:i+1,get:field=>(field in at?row[at[field]]:undefined)})
 }
 return {list:kept,filtered}
}
// Rows in, statement out — the one path every csv/2 statement is built through, so the browser and
// the private service cannot drift apart on what a valid statement means. Everything is pennies; the
// closing balance is proved, never assumed. When the file states a running balance and no opening,
// the file's own first balance less the first movement is the opening, so a figure is never invented.
function buildStatement(p,list,filtered=0){
 const from=p.from,to=p.to,key=p.account+'/'+from,generated=from+'#'
 check(list.length>0,'Statement has no rows · '+key)
 const source=p.order==='newest-first'?[...list].reverse():list
 const seen=new Set()
 let running=p.open,opening,made=0,trimmed=0
 const rows=[]
 for(const {n,get} of source){
  const where=' · row '+n
  const d=parseProfileDate(get('date'),p.dateFormat,where)
  // An export that starts before the account's chain position: the days already imported are left
  // out and counted, so only genuinely new rows are written. Nothing dated inside the period is dropped.
  if(p.trimOverlap&&d<from){trimmed++;continue}
  check(d>=from&&d<=to,'Date outside statement'+where)
  const described=String(get('description')??'')
  const m=checkDescription(described.trim(),where)
  let amount
  if('amount' in p.columns)amount=parseAmountPennies(get('amount'),where)
  else{
   // A bank export that writes the unused side as 0.00 says the same thing as a blank cell.
   const side=name=>{const value=String(get(name)??'').trim();return ZEROISH.test(value)?'':value}
   const debit=side('debit'),credit=side('credit')
   check(Boolean(debit)!==Boolean(credit),'Expected one of debit or credit'+where)
   check(!/[+-]/.test(debit+credit),'Debit and credit are unsigned'+where)
   amount=parseAmountPennies(debit||credit,where)
   if(debit)amount=-amount
  }
  if(p.invertAmount)amount=-amount
  const raw='balance' in p.columns?parseBalancePennies(get('balance'),where):null
  const stated=raw===null?null:p.invertAmount?-raw:raw
  if(running===undefined){
   check(stated!==null,'A csv/2 profile without a balance column needs an open balance')
   running=stated-amount
  }
  if(opening===undefined)opening=running
  running+=amount
  if(stated!==null)check(stated===running,'Running balance mismatch'+where)
  let sid
  if('sourceId' in p.columns){
   sid=String(get('sourceId')??'')
   check(sourceIdRe.test(sid),'Invalid transaction ID'+where)
  }else{made++;sid=generated+made}
  const id=p.account+'/'+sid
  check(!seen.has(id),'Repeated transaction ID'+where)
  seen.add(id)
  rows.push({id,d,m,amount,cat:classify(m,amount)})
 }
 check(rows.length>0,trimmed?'Every row in this export is already imported':'Statement has no rows · '+key)
 check(p.close===undefined||running===p.close,'Closing balance mismatch · '+key)
 const statement={key,i:-1,from,to,open:opening,close:running,rows}
 statement.accountKey=p.account
 if(filtered)statement.filtered=filtered
 if(trimmed)statement.trimmed=trimmed
 return statement
}

// Declared-profile entry point. `file` is a string (or {text}) of CSV; the size cap is the csv/2
// limit in UTF-8 bytes. The statement shape is the same one the prototype's weeks normalise to, so
// planImport, the rules and the reports cannot tell which layout a statement came from.
function parseProfiled(file,{profile}={}){
 const p=checkProfile(profile)
 const text=typeof file==='string'?file:file&&file.text
 const size=typeof text==='string'?utf8Size(text):0
 check(size<=LIMITS.csv2Bytes,'Statement file is over '+LIMITS.csv2Bytes+' bytes')
 const read=csvRows(text,p)
 return buildStatement(p,read.list,read.filtered)
}
// --- Drafting a csv/2 profile ------------------------------------------------------------------
// The owner's declaration stays the only thing an import is read through. This helper only saves
// typing: it looks at a file, proposes the declaration the file supports, names every decision it
// made, and refuses when the file does not decide. It is never on the import path — a draft is
// shown to the owner, who confirms or corrects it, and the reader then applies it literally.
const DATE_HEADER=/date/i, ID_HEADER=/(^|\W)(id|ref|reference|transaction|txn|number|no)(\W|$)/i
const DEBIT_HEADER=/(debit|paid out|money out|withdrawal|spent)/i
const CREDIT_HEADER=/(credit|paid in|money in|deposit|receipt|received)/i
const BALANCE_HEADER=/balance/i
function draftCsvProfile(text,{account=null,skipRows=0}={}){
 const records=parseCsv(text)
 check(Number.isInteger(skipRows)&&skipRows>=0&&skipRows<records.length,'Statement has no header row')
 const header=records[skipRows]
 const rows=records.slice(skipRows+1).filter(row=>row.some(cell=>cell!=='')).map((row,n)=>({n:n+1,row}))
 check(rows.length>0,'Statement has no rows')
 for(const {n,row} of rows)check(row.length===header.length,'Row '+n+' has '+row.length+' of '+header.length+' columns')
 const cell=(row,c)=>String(row[c]??'').trim()
 const notes=[]
 // 1 Date: one column every row parses under exactly one declared format. A format counts only if the
 // date it produces exists: 25/07/2026 reads as dd/mm/yyyy and not as mm/dd/yyyy, whose 25th month it
 // is not. A column that reads as two real formats (01/02/2026 is 1 February and 2 January) is refused
 // rather than guessed.
 const readsAs=(value,format)=>{if(!matchesDateFormat(value,format))return false;try{parseProfileDate(value,format);return true}catch{return false}}
 const dates=[]
 for(let c=0;c<header.length;c++){
  const formats=DATE_FORMATS.filter(f=>rows.every(({row})=>readsAs(cell(row,c),f)))
  if(formats.length===1)dates.push({c,format:formats[0]})
  else if(formats.length>1)notes.push('Column '+header[c]+' reads as '+formats.join(' and ')+' — declare it yourself')
 }
 check(dates.length>0,'No column is a date in a declared format')
 const date=dates.find(x=>DATE_HEADER.test(header[x.c]))||dates[0]
 if(dates.length>1){
  notes.push('Date column taken as '+header[date.c]+'; also date-like: '+
   dates.filter(x=>x!==date).map(x=>header[x.c]).join(', '))
 }
 const iso=rows.map(({n,row})=>parseProfileDate(cell(row,date.c),date.format,' · row '+n))
 // Row order: a real export is usually newest first. The column has to be in one consistent order —
 // ascending, descending, or all one day — or the file is refused rather than reordered by guess.
 const asc=iso.every((d,i)=>i===0||iso[i-1]<=d),desc=iso.every((d,i)=>i===0||iso[i-1]>=d)
 check(asc||desc,'The date column is in no consistent order — declare the profile yourself')
 const order=desc&&!asc?'newest-first':'oldest-first'
 if(order==='newest-first'){
  notes.push('Rows are newest first: the file is read in date order (oldest first) and the statement '+
   'is written in that order')
 }
 // A row that is ambiguous on its own (01/02/2026) is decided by the column's one format: the owner
 // is told which rows those are, so a misread date is never a silent one.
 const rivals=DATE_FORMATS.filter(f=>f!==date.format&&f!=='yyyy-mm-dd')
 const ambiguous=rows.filter(({row})=>rivals.some(f=>readsAs(cell(row,date.c),f)))
 if(date.format!=='yyyy-mm-dd'&&ambiguous.length){
  notes.push('Row'+(ambiguous.length>1?'s ':' ')+ambiguous.map(x=>x.n).join(', ')+
   ' of '+header[date.c]+' would also read as '+rivals.join(' or ')+': '+
   date.format+' is the only format the whole column reads as')
 }
 // 2 Money columns: every cell empty or an amount in the declared grammar.
 const moneyCols=[]
 for(let c=0;c<header.length;c++){
  if(c===date.c)continue
  const filled=rows.filter(({row})=>cell(row,c)!=='')
  if(filled.length&&filled.every(({row})=>AMOUNT_LIKE.test(cell(row,c))))moneyCols.push(c)
 }
 // 3 Amount: one signed column, or an unsigned debit/credit pair named as such by their headers.
 const signed=moneyCols.filter(c=>rows.every(({row})=>cell(row,c)!=='')&&
  rows.some(({row})=>cell(row,c).startsWith('-')))
 let amountCol=-1,debitCol=-1,creditCol=-1
 if(signed.length===1)amountCol=signed[0]
 else if(signed.length>1){
  const named=signed.filter(c=>/amount/i.test(header[c]))
  check(named.length===1,'More than one money column carries a sign — declare the amount column yourself')
  amountCol=named[0]
  notes.push('Amount column taken as '+header[amountCol]+'; also signed: '+
   signed.filter(c=>c!==amountCol).map(c=>header[c]).join(', '))
 }else{
  const unsigned=moneyCols.filter(c=>rows.every(({row})=>!cell(row,c).startsWith('-')))
  const debit=unsigned.filter(c=>DEBIT_HEADER.test(header[c]))
  const credit=unsigned.filter(c=>CREDIT_HEADER.test(header[c]))
  if(debit.length===1&&credit.length===1&&debit[0]!==credit[0]){
   debitCol=debit[0]
   creditCol=credit[0]
  }else{
   // A single unsigned money column that is not named as a balance. A card export for a period
   // with no refund writes every figure positive, so there is no minus sign to go by; the pick is
   // still only a proposal, and the balance walk below refuses the file if the pick was wrong.
   const single=unsigned.filter(c=>!BALANCE_HEADER.test(header[c]))
   check(debit.length===0&&credit.length===0&&single.length===1,
    'No signed amount column and no single debit/credit pair — declare the columns yourself')
   amountCol=single[0]
   notes.push('Amount column taken as '+header[amountCol]+': the only money column that is '+
    'neither one of a debit/credit pair nor a balance. Every figure in it is positive, so a card '+
    'export needs "invertAmount": true')
  }
 }
 const amountAt=({n,row})=>{
  const where=' · row '+n
  if(amountCol>=0)return parseAmountPennies(cell(row,amountCol),where)
  const debit=ZEROISH.test(cell(row,debitCol))?'':cell(row,debitCol)
  const credit=ZEROISH.test(cell(row,creditCol))?'':cell(row,creditCol)
  check(Boolean(debit)!==Boolean(credit),'Expected one of debit or credit'+where)
  return debit?-parseAmountPennies(debit,where):parseAmountPennies(credit,where)
 }
 // The balance walk is checked in date order, whichever way the file is written.
 const ordered=order==='newest-first'?[...rows].reverse():rows
 const orderedAmounts=ordered.map(amountAt)
 // 4 Balance: a remaining money column whose figures walk with the amounts, row by row. A money
 // column that never walks and is never blank is refused, because the reader would refuse it too.
 const used=new Set([date.c,amountCol,debitCol,creditCol])
 const rest=moneyCols.filter(c=>!used.has(c))
 const walks=c=>{
  try{
   let previous=parseBalancePennies(cell(ordered[0].row,c))
   for(let r=1;r<ordered.length;r++){
    const balance=parseBalancePennies(cell(ordered[r].row,c))
    if(balance!==previous+orderedAmounts[r])return false
    previous=balance
   }
   return true
  }catch{return false}
 }
 const balanceCols=rest.filter(walks)
 check(balanceCols.length<=1,'More than one column walks like a balance — declare the balance column yourself')
 const balanceCol=balanceCols[0]??-1
 if(balanceCol>=0&&!BALANCE_HEADER.test(header[balanceCol])){
  notes.push('Balance column taken as '+header[balanceCol]+' because its figures walk with the amounts')
 }
 for(const c of rest){
  check(c===balanceCol||rows.some(({row})=>cell(row,c)===''),
   'Column '+header[c]+' looks like money but does not walk with the amounts — filter it out or declare it')
 }
 // 5 Transaction ID: optional; only a column named like one whose values are unique in the file.
 const ids=[]
 for(let c=0;c<header.length;c++){
  if(used.has(c)||c===balanceCol||!ID_HEADER.test(header[c]))continue
  const values=rows.map(({row})=>cell(row,c))
  if(values.every(v=>sourceIdRe.test(v))&&new Set(values).size===values.length)ids.push(c)
 }
 check(ids.length<=1,'More than one column could be the transaction ID — declare sourceId yourself')
 const idCol=ids[0]??-1
 if(idCol<0)notes.push('No transaction ID column: row keys are generated from the date and the row position')
 // 6 Description: the remaining free-text column with the most distinct values.
 const textCols=[]
 for(let c=0;c<header.length;c++){
  if(used.has(c)||c===balanceCol||c===idCol||moneyCols.includes(c))continue
  textCols.push({c,distinct:new Set(rows.map(({row})=>cell(row,c))).size})
 }
 textCols.sort((a,b)=>b.distinct-a.distinct||a.c-b.c)
 check(textCols.length>0&&textCols[0].distinct>0,'No description column: every column is a date, an amount or an ID')
 const description=textCols[0].c
 if(textCols.length>1){
  notes.push('Description taken as '+header[description]+'; other text columns: '+
   textCols.slice(1).map(x=>header[x.c]).join(', '))
 }
 // A column with a handful of repeated values is usually the account or card holder in a
 // multi-account export: the owner filters on it rather than merging accounts together.
 for(const {c,distinct} of textCols.slice(1)){
  if(distinct>1&&distinct<=8){
   notes.push('Column '+header[c]+' has '+distinct+' distinct values — if this file covers several '+
    'accounts, add filterColumn and filterValue')
  }
 }
 const columns={date:header[date.c],description:header[description]}
 if(amountCol>=0)columns.amount=header[amountCol]
 else{
  columns.debit=header[debitCol]
  columns.credit=header[creditCol]
 }
 if(idCol>=0)columns.sourceId=header[idCol]
 if(balanceCol>=0)columns.balance=header[balanceCol]
 notes.push('from and to are the first and last transaction dates: set them to the period the '+
  'statement covers so consecutive statements chain without gaps')
 notes.push('If positive figures mean money spent or owed (a card export), add "invertAmount": true')
 const profile=checkProfile({format:'csv/2',account,currency:'GBP',
  from:iso.reduce((a,b)=>(a<b?a:b)),to:iso.reduce((a,b)=>(a>b?a:b)),
  dateFormat:date.format,skipRows,columns,...(order==='newest-first'?{order}:{})})
 return {profile,notes}
}
// --- Named statement layouts ---------------------------------------------------------------------
// The two exports the owner actually receives, recognised from the shape of the file and labelled for
// confirmation. Recognition never replaces the declaration: it proposes a csv/2 profile, the owner
// reads the label, the evidence and the notes, and the import then applies that profile literally.
const AMEX_TEXT=/american express|amex/i
const AMEX_ACTIVITY_HEADER=['Date','Description','Card Member','Account #','Amount']
const LAYOUTS={
 'AMEX/CSV':'American Express card CSV export',
 'AMEX/ACTIVITY':'American Express activity CSV export (Date, Description, Card Member, Account #, Amount)',
 'BANK/CSV':'Bank account CSV export with debit, credit and running balance'
}
function layoutOf(text,{profile,skipRows=0}){
 const records=parseCsv(text)
 check(Number.isInteger(skipRows)&&skipRows>=0&&skipRows<records.length,'Statement has no header row')
 const header=records[skipRows],preamble=records.slice(0,skipRows).flat().join(' '),columns=profile.columns
 const pair='debit' in columns&&'credit' in columns,balance='balance' in columns
 if('amount' in columns&&!pair&&!balance&&AMEX_TEXT.test(preamble+' '+header.join(' ')))
  return {id:'AMEX/CSV',label:LAYOUTS['AMEX/CSV'],evidence:'one Amount column and the file names American Express'}
 if('amount' in columns&&!pair&&!balance&&header.length===AMEX_ACTIVITY_HEADER.length&&
  AMEX_ACTIVITY_HEADER.every((name,i)=>String(header[i]).trim()===name))
  return {id:'AMEX/ACTIVITY',label:LAYOUTS['AMEX/ACTIVITY'],
   evidence:'the exact American Express activity header: Date, Description, Card Member, Account #, Amount'}
 if(pair&&balance&&/(debit|paid out|money out|withdrawal)/i.test(columns.debit)&&CREDIT_HEADER.test(columns.credit)&&BALANCE_HEADER.test(columns.balance))
  return {id:'BANK/CSV',label:LAYOUTS['BANK/CSV'],
   evidence:'separate debit and credit columns and a running balance column whose figures walk with the amounts, row by row'}
 return null
}
// The header row of a CSV export: the first row as wide as the file's most common row width, so a
// preamble above the header (a card export names the card and the holder there) is passed over. Two
// widths as common as each other decide nothing, so the first row is used and the drafter refuses.
function headerRow(records){
 const counts=new Map()
 for(const row of records)counts.set(row.length,(counts.get(row.length)||0)+1)
 const ranked=[...counts].sort((a,b)=>b[1]-a[1]||b[0]-a[0])
 if(ranked.length>1&&ranked[0][1]===ranked[1][1])return 0
 return records.findIndex(row=>row.length===ranked[0][0])
}
// --- Intake: what one uploaded export says about itself ------------------------------------------
const BANK_NAME=/(barclays|hsbc|lloyds|natwest|monzo|starling|halifax|santander|nationwide|first direct|tsb|metro bank|co-?operative|virgin money|royal bank of scotland|bank of scotland|rbs|chase|revolut)/i
const ACCOUNT_NUMBER=/(?:account|acct|a\/c|sort code)[^0-9]{0,16}(\d{4,20})/i
const HOLDER_HEADER=/(card|holder|account|name)/i
const PLACEHOLDER='Pending/File'
const part=(text,fallback)=>{
 const cleaned=String(text??'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,20)
 return /^[A-Za-z][A-Za-z0-9-]*$/.test(cleaned)?cleaned:fallback
}
const title=word=>word.charAt(0).toUpperCase()+word.slice(1).toLowerCase()
function identifyUpload(text,{name='',skipRows}={}){
 const records=parseCsv(text)
 const skip=Number.isInteger(skipRows)?skipRows:headerRow(records)
 const draft=draftCsvProfile(text,{account:PLACEHOLDER,skipRows:skip})
 const profile={...draft.profile}
 // The draft's own decisions travel with the file (the columns it took, the order it read the rows
 // in), minus the two generic drafting hints the upload path already answers for itself: the
 // period comes from the account's chain and the sign from the layout.
 const notes=draft.notes.filter(note=>!/^from and to are the first and last transaction dates/.test(note)&&
  !/^If positive figures mean money spent/.test(note))
 if(!Number.isInteger(skipRows)&&skip>0)
  notes.unshift('Header row '+(skip+1)+' of the file was used: the rows above it are a preamble')
 const layout=layoutOf(text,{profile,skipRows:skip})
 const header=records[skip],data=records.slice(skip+1).filter(row=>row.some(cell=>cell!==''))
 const preamble=records.slice(0,skip).flat().join(' ')
 // A column the draft did not map whose values repeat a handful of times is usually the card or the
 // account holder in a multi-account export: the one name the file states about itself.
 const mapped=new Set(Object.values(profile.columns))
 let holder=null
 for(let c=0;c<header.length;c++){
  if(mapped.has(header[c]))continue
  const values=[...new Set(data.map(row=>String(row[c]??'').trim()).filter(v=>v!==''))]
  if(values.length===0||values.length>4)continue
  const named=HOLDER_HEADER.test(header[c])
  if(holder===null||named)holder=values[0]
  if(named)break
 }
 const bank=BANK_NAME.exec(preamble+' '+name+' '+header.join(' '))
 const number=ACCOUNT_NUMBER.exec(preamble+' '+header.join(' ')+' '+name)
 let last4=number?number[1].slice(-4):null
 // A bank export that prints the account number in a column rather than a preamble line: the one
 // number every row carries is the account's own, and its last four digits name the account.
 if(!last4&&layout&&layout.id==='BANK/CSV'){
  for(let c=0;c<header.length;c++){
   if(mapped.has(header[c])||!/account|acct/i.test(header[c]))continue
   const values=[...new Set(data.map(row=>String(row[c]??'').trim()).filter(v=>v!==''))]
   if(values.length===1&&/^\d{4,20}$/.test(values[0])){last4=values[0].slice(-4);break}
  }
 }
 if(layout&&layout.id==='AMEX/CSV'){
  const at=header.indexOf(profile.columns.amount)
  const signed=at>=0&&data.some(row=>String(row[at]??'').trim().startsWith('-'))
  if(signed)notes.unshift('American Express card export: this file already carries signed figures (a payment '+
   'or refund is negative), so the sign is left exactly as exported — check the summary')
  else{
   profile.invertAmount=true
   notes.unshift('American Express card export: positive figures are money spent, so they are read as '+
    'spending — check the summary')
  }
 }
 // The American Express "activity" export: a charge is positive and a payment or refund negative, so
 // every figure is read with the opposite sign. Its Account # column holds the numbers of the cards
 // on one Amex account, so the whole export is one liability, not one account per card.
 if(layout&&layout.id==='AMEX/ACTIVITY'){
  profile.invertAmount=true
  notes.unshift('American Express activity export: a charge is a positive figure and a payment or '+
   'refund a negative one, so every figure is read with the opposite sign (a charge is money spent) '+
   '— check the summary')
 }
 const filePart=part(String(name).replace(/\.[A-Za-z0-9]+$/,''),'File')
 const bankPart=bank?part(title(bank[1].replace(/[^A-Za-z]+/g,'')),'Bank'):null
 let account
 if(layout&&layout.id==='AMEX/ACTIVITY'){
  account={key:'Amex/Account',name:'American Express account',kind:'liability',
   basis:'the American Express activity layout: the card numbers the file carries are cards on one account'}
 }else if(layout&&layout.id==='AMEX/CSV'){
  const card=part(holder,null)||(last4?'Card-'+last4:'Card')
  account={key:'Amex/'+card,name:'American Express '+(holder?holder:card),kind:'liability',
   basis:holder?'the card name the file carries':last4?'the card number ending '+last4:'the recognised card layout'}
 }else if(layout&&layout.id==='BANK/CSV'){
  const key=(bankPart||'Bank')+'/'+(last4?'Acct-'+last4:'Current')
  const bankName=bank?title(bank[1]):'Bank'
  account={key,name:bankName+(last4?' account '+last4:' current account'),kind:'cash',
   basis:bank?(last4?'the bank and account number the file carries':'the bank the file names')
    :(last4?'the account number the file carries':'the recognised bank layout')}
 }else{
  account={key:'Import/'+filePart,name:filePart.replace(/-/g,' '),kind:'cash',
   basis:'the file name: no named layout claimed this file'}
 }
 check(ACCOUNT_KEY.test(account.key),'Account key must be bank/account, each part 1–20 letters, digits or hyphens')
 // The activity export is a whole-account file: which card member or card number happens to be printed
 // first is not what identifies the account, so its signature carries no such evidence and the same
 // layout answers the same account on every export.
 const distinct=layout&&layout.id==='AMEX/ACTIVITY'?[]
  :[bank?bank[1].toLowerCase():'',holder||'',last4||''].filter(Boolean)
 return {layout:layout?layout.id:null,label:layout?layout.label:'Unnamed CSV layout — declared by hand',
  evidence:layout?layout.evidence:null,profile,notes,account,
  memoryKey:(layout?layout.id:'CSV')+'|'+distinct.join('|')+(distinct.length?'':'|proposal:'+account.key)}
}
// One uploaded file read as a statement. `account` is the key the account registry answered with;
// `from` and `open` are the account's position in its chain, and `open` is also the figure the owner
// stated for a file that carries no running balance of its own. Every refusal is the reader's own.
function readUpload(text,{name='',account,from,open,skipRows,trimOverlap=false}={}){
 const identified=identifyUpload(text,{name,skipRows})
 const profile={...identified.profile,account}
 if(from!==undefined)profile.from=from
 if(open!==undefined)profile.open=open
 if(trimOverlap)profile.trimOverlap=true
 const checked=checkProfile(profile)
 const statement=parseProfiled({text},{profile:checked})
 return {...identified,profile:checked,statement}
}
// --- Validation, deduplication and reconciliation -----------------------------------------------
// Deduplication never keys on date and amount alone: repeated file digests, repeated statement keys
// and repeated row fingerprints are three separate, explicit outcomes.
const REVIEW_KINDS=['corrected_export','duplicate_fingerprint','refund','unmatched_transfer','missing_source_id','overlap','unknown_category','closing_mismatch']
function validateStatement(candidate){
 check(candidate&&typeof candidate==='object','Statement must be an object')
 check(typeof candidate.accountKey==='string'&&candidate.accountKey.length<=80,'Statement needs an account key')
 check(isDate(candidate.from)&&isDate(candidate.to),'Statement dates must be ISO dates')
 check(candidate.to>=candidate.from,'Statement period is reversed')
 check(isPennies(candidate.open)&&isPennies(candidate.close),'Statement balances must be integer pennies')
 check(typeof candidate.digest==='string'&&/^[0-9a-f]{64}$/.test(candidate.digest),'Statement needs a file digest')
 check(Array.isArray(candidate.rows),'Statement needs a row list')
 const keys=new Set()
 for(const row of candidate.rows){
  check(typeof row.rowKey==='string'&&row.rowKey.length<=120,'Row needs a key')
  check(isDate(row.d)&&row.d>=candidate.from&&row.d<=candidate.to,'Row date outside statement')
  check(isPennies(row.amount)&&row.amount!==0,'Row amounts must be non-zero integer pennies')
  check(ROW_CATEGORIES.includes(row.cat),'Unknown row category')
  check(typeof row.m==='string'&&row.m.length>0,'Row needs a description')
  check(!keys.has(row.rowKey),'Repeated row key inside statement')
  keys.add(row.rowKey)
 }
 return candidate
}
// opening + movements must equal closing. Returns the expected closing balance as evidence.
function reconcileStatement({open,close,rows}){
 const expected=rows.reduce((v,r)=>v+r.amount,open)
 return {ok:expected===close,expected,closing:close,difference:expected-close}
}
// Budget versus actual. Subtotal lines are checks only and are never added to their components.
function budgetVariance({lines,actualByCategory={}}){
 const leaves=lines.filter(l=>!l.isSubtotal)
 const rows=leaves.map(l=>{
  const monthly=l.cadence==='weekly'?weeklyToMonthly(l.amountPennies):l.amountPennies
  const actual=actualByCategory[l.category]||0
  return {category:l.category,label:l.label||l.category,cadence:l.cadence,monthly,actual,variance:monthly-actual}
 })
 return {rows,monthlyTotal:rows.reduce((v,r)=>v+r.monthly,0),
  actualTotal:rows.reduce((v,r)=>v+r.actual,0),
  subtotalsExcluded:lines.filter(l=>l.isSubtotal).length}
}
// A learned rule names one exact description. A spending rule only ever moves a debit out of Review;
// a Transfer rule moves whichever side matches, because a card repayment is a credit on the card and
// a debit on the current account and neither may count as income or spending. Nothing else is ever
// reclassified by a rule: an owner's explicit category choice outranks it.
function applyRule(base,amount,description,rules){
 const rule=rules&&typeof rules.get==='function'?rules.get(description):undefined
 if(!rule)return base
 if(rule==='Transfer')return base==='Review'||base==='Income'?'Transfer':base
 return base==='Review'&&amount<0?rule:base
}
// Descriptions that usually name a movement between the owner's own accounts: a card repayment or an
// internal transfer. Only a hint shown before an import; nothing here changes a category by itself.
const TRANSFER_HINT=/(payment received|amex payment|card payment|credit card payment|transfer to|transfer from|internal transfer|to savings|from savings)/i
const transferHints=(rows=[])=>rows.filter(r=>r.cat!=='Transfer'&&TRANSFER_HINT.test(String(r.m)))
// Import planning: decides, per candidate statement, whether to accept, skip or reject it, and which
// items a human must resolve. Nothing is silently dropped and nothing is auto-merged.
function planImport({existing,candidates}){
 const digests=new Set(existing.digests||[])
 const statements=existing.statements||new Map()
 const accountState=existing.accountState||new Map()
 const accounts=existing.accounts||new Map()
 const rowKeys=new Set(existing.rowKeys||[])
 const fingerprints=new Map(existing.fingerprints||[])
 const accepted=[],skipped=[],rejected=[],reviews=[]
 for(const raw of candidates){
  const candidate=validateStatement(raw)
  const {key,accountKey,digest}=candidate
  const reject=(reason,kind)=>{
   rejected.push({key,accountKey,reason})
   if(kind)reviews.push({kind,subject:key,detail:reason})
  }
  const skip=reason=>skipped.push({key,accountKey,reason})
  if(digests.has(digest)){skip('duplicate_file');continue}
  const known=statements.get(key)
  if(known){
   if(known.digest===digest)skip('duplicate_statement')
   else reject('corrected_export','corrected_export')
   continue
  }
  const chain=reconcileStatement(candidate)
  if(!chain.ok){reject('closing_mismatch','closing_mismatch');continue}
  const state=accountState.get(accountKey),account=accounts.get(accountKey)
  if(state){
   if(candidate.from!==nextDay(state.to)){reject('week_gap','overlap');continue}
   if(candidate.open!==state.close){reject('opening_mismatch');continue}
  }else if(account){
   // An account registered without an opening balance has no figure to tie to: its first statement
   // states the balance it starts from and only the date has to fit. A declared opening must match.
   const openingFits=account.openingPennies===null||account.openingPennies===undefined||
    candidate.open===account.openingPennies
   if(candidate.from!==nextDay(account.openingDate)||!openingFits){reject('opening_mismatch');continue}
  }
  if(candidate.rows.find(r=>rowKeys.has(r.rowKey))){reject('duplicate_row_key');continue}
  if(candidate.rows.find(r=>fingerprints.has(r.fingerprint))){reject('duplicate_fingerprint','duplicate_fingerprint');continue}
  // Credits that mirror an earlier debit in the same account are imported but queued for review.
  for(const row of candidate.rows){
   if(row.amount<=0||row.cat==='Transfer')continue
   const mirror=[...fingerprints.values()].find(f=>f.accountKey===accountKey&&f.amount===-row.amount&&
    f.m.toUpperCase()===row.m.toUpperCase()&&f.d<=row.d&&f.d>=addDays(row.d,-60))
   if(mirror)reviews.push({kind:'refund',subject:row.rowKey,detail:'credit mirrors an earlier debit'})
  }
  accepted.push(candidate)
  digests.add(digest)
  statements.set(key,{digest,accountKey,from:candidate.from,to:candidate.to,close:candidate.close})
  accountState.set(accountKey,{to:candidate.to,close:candidate.close})
  for(const row of candidate.rows){
   rowKeys.add(row.rowKey)
   fingerprints.set(row.fingerprint,{rowKey:row.rowKey,accountKey,d:row.d,amount:row.amount,m:row.m})
  }
 }
 return {accepted,skipped,rejected,reviews}
}
// --- Reporting semantics -------------------------------------------------------------------------
// WTD, MTD, rolling 30 days, year to date and lifetime plus the weekly comparison the dashboard
// explains. Same arithmetic and same ordering as the prototype's stats() and the driver list.
function stats(ledger,from,to){
 let income=0,spend=0
 const groups={}
 for(const r of ledger.flatMap(s=>s.rows)){
  if(r.d>=from&&r.d<=to&&r.cat!=='Transfer'){
   if(r.amount>0)income+=r.amount
   else{spend-=r.amount;groups[r.cat]=(groups[r.cat]||0)-r.amount}
  }
 }
 return {income,spend,groups,net:income-spend}
}
// Learned rules are an exact, case-sensitive description map applied to debits except transfers.
function applyRules(ledger,rules){
 if(!rules||typeof rules.has!=='function')return ledger
 for(const r of ledger.flatMap(s=>s.rows))
  if(r.amount<0&&r.cat!=='Transfer'&&rules.has(r.m))r.cat=rules.get(r.m)
 return ledger
}
const drivers=(current,previous)=>[['Income',current.income-previous.income],
 ...CATEGORIES.map(c=>[c,(previous.groups[c]||0)-(current.groups[c]||0)])]
 .filter(x=>x[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))
// Everything the dashboard computes for the selected period, as plain values. `first` is the earliest
// statement start in the ledger and is what the Lifetime period begins on; `asOf` defaults to the
// ledger's last closing date.
function summary(ledger,periodIndex=0,asOf=null){
 const t=asOf??ledgerEnd(ledger),week=addDays(t,-6),month=monthStart(t),
  first=ledger.reduce((min,s)=>(s.from<min?s.from:min),ledger[0]?.from??t),
  start=periodStart(periodIndex,t,first)
 const s=stats(ledger,start,t),w=stats(ledger,week,t),prev=stats(ledger,...previousWeek(t)),
  mt=stats(ledger,month,t),delta=w.net-prev.net
 return {t,start,week,month,first,s,w,prev,mt,delta,drivers:drivers(w,prev)}
}
// Spend per category inside a window — the "actual" side of budget versus actual. Transfers are
// excluded by stats(); only external debits count.
const spendByCategory=(ledger,from,to)=>stats(ledger,from,to).groups
const budgetForPeriod=({lines,ledger,from,to})=>
 budgetVariance({lines,actualByCategory:spendByCategory(ledger,from,to)})
// Closing balance of one account key: its latest statement, else the opening the owner declared for
// it (0 for an account nobody has given an opening balance). Never a fabricated figure.
function balanceOf(ledger,accountKey,openingPennies=0){
 let close=null
 for(const s of ledger)if(s.accountKey===accountKey)close=s.close
 return close===null?openingPennies:close
}
// A statement chain per account: each statement starts the day after the previous close and opens at
// the previous closing balance.
function reconcileChain(statements){
 const byAccount=new Map(),errors=[]
 for(const s of [...statements].sort((a,b)=>a.from.localeCompare(b.from))){
  const previous=byAccount.get(s.accountKey)
  if(previous){
   if(s.from!==nextDay(previous.to))errors.push({key:s.key,accountKey:s.accountKey,reason:'week_gap'})
   if(s.open!==previous.close)errors.push({key:s.key,accountKey:s.accountKey,reason:'opening_mismatch'})
  }
  byAccount.set(s.accountKey,{to:s.to,close:s.close})
 }
 return errors
}
// Net worth control: closing less opening must equal the recorded change; any residual is reported
// for review instead of being absorbed.
function reconcileNetWorthControl({openingPennies,closingPennies,changePennies}){
 const computed=closingPennies-openingPennies
 return {residual:changePennies-computed,ok:changePennies===computed}
}
// A Transfer row moves money between the owner's own accounts: it is recorded exactly as written and
// never netted or paired away, and its other side is expected as an equal and opposite row in a
// different account of the same ledger within a few days. Rows with no such counterpart are returned
// so they can be raised for review rather than counted as spending or income. Nothing here creates,
// adjusts or deletes the missing side.
const TRANSFER_WINDOW_DAYS=3
function unmatchedTransfers({ledger=[],candidate,windowDays=TRANSFER_WINDOW_DAYS}){
 const others=ledger.flatMap(s=>s.rows.map(r=>({accountKey:s.accountKey,d:r.d,amount:r.amount})))
  .filter(o=>o.accountKey!==candidate.accountKey)
 const within=windowDays*DAY
 return candidate.rows.filter(row=>row.cat==='Transfer'&&!others.some(o=>
  o.amount===-row.amount&&Math.abs(Date.parse(o.d)-Date.parse(row.d))<=within))
}
// Monthly cap applies to all external debits inside the MTD window, independent of the selected period.
function budgetStatus(budgetPennies,mtSpendPennies){
 return {budgetPennies,spentPennies:mtSpendPennies,remainingPennies:budgetPennies-mtSpendPennies,
  over:mtSpendPennies>budgetPennies}
}
// Cash across every account the ledger holds: the latest close of each account key. An account with
// no statement yet counts nothing, so a figure is never invented for it.
const totalBalance=ledger=>[...new Set(ledger.map(s=>s.accountKey))]
 .reduce((sum,key)=>sum+balanceOf(ledger,key),0)
// --- Trend --------------------------------------------------------------------------------------
// Net wealth trend: cash is reconstructed backwards from the closing balances; debt is carried
// forward from the latest snapshot on or before each day. Mirrors trend() at the top of this file
// and engine/trend.mjs: the polyline is normalised by the value span so every point stays inside
// the 0 0 640 110 viewBox. A day with no recorded debt is zero, never NaN.
const VIEWBOX={width:640,height:110,top:100,span:90}
function debtAt(debts,d){
 const keys=Object.keys(debts).sort()
 if(!keys.length)return 0
 return debts[keys.filter(x=>x<=d).at(-1)??keys[0]]??0
}
function netWorthTrend({ledger,debts,start,t,closing=totalBalance(ledger)}){
 const rows=ledger.flatMap(s=>s.rows)
 let cash=closing
 const dates=[],values=[]
 for(let d=t;d>=addDays(start,-1);d=addDays(d,-1)){
  dates.unshift(d)
  values.unshift(cash-debtAt(debts,d))
  cash-=rows.filter(r=>r.d===d).reduce((s,r)=>s+r.amount,0)
 }
 const low=Math.min(...values),span=Math.max(...values)-low||1
 const points=values.map((v,i)=>[i*VIEWBOX.width/(values.length-1),
  VIEWBOX.top-(v-low)*VIEWBOX.span/span].join(',')).join(' ')
 return {dates,values,points,opening:values[0],latest:values.at(-1),
  peak:Math.max(...values),change:values.at(-1)-values[0]}
}
// --- Digests (Web Crypto) ------------------------------------------------------------------------
// The private service hashes with node:crypto; the browser uses the same SHA-256 through
// crypto.subtle over the file's text. The digest is the session's own signature of a file: it catches
// the same file twice and the same economic event twice, and it is never sent anywhere.
const encoder=new TextEncoder()
const hex=buffer=>[...new Uint8Array(buffer)].map(b=>b.toString(16).padStart(2,'0')).join('')
async function sha256(text){
 check(globalThis.crypto&&crypto.subtle&&typeof crypto.subtle.digest==='function',
  'This browser cannot hash a file: open the page over https or 127.0.0.1')
 return hex(await crypto.subtle.digest('SHA-256',encoder.encode(String(text))))
}
const fileDigest=raw=>sha256(String(raw))
// Case-insensitive collapse of whitespace for duplicate detection only; never for matching rules.
const normaliseDescription=m=>String(m).trim().replace(/\s+/g,' ').toUpperCase()
// Row fingerprint deliberately excludes the source id so the same economic event with a new id can be
// flagged for manual review. It is never used to delete or auto-deduplicate rows.
const rowFingerprint=({accountKey,d,amount,m})=>sha256([accountKey,d,amount,normaliseDescription(m)].join('|'))
// Parsed statement plus the exact uploaded text -> import candidate. A csv/2 statement names its own
// account key; the prototype's weeks are placed by bank index, which no browser upload produces.
async function candidateFromParsed(parsed,{raw}){
 const accountKey=parsed.accountKey,rows=[]
 for(const r of parsed.rows)
  rows.push({rowKey:r.id,sourceId:r.id.split('/').pop(),d:r.d,m:r.m,amount:r.amount,cat:r.cat,
   fingerprint:await rowFingerprint({accountKey,d:r.d,amount:r.amount,m:r.m})})
 return {accountKey,key:parsed.key,digest:await fileDigest(raw),from:parsed.from,to:parsed.to,
  open:parsed.open,close:parsed.close,rows}
}
// --- The session store -----------------------------------------------------------------------
// The private service keeps this state in its database; here it lives in one closure for as long as
// the page is open and is never written to storage, the network or a log. Every shape and check
// mirrors `db/store.mjs`, so the same rules decide a duplicate, an account chain and a
// reclassification in both places.
const MAX_FILES=12
// The planner's reasons, said plainly for the summary. Anything the reader refused keeps the
// reader's own words, which are already a sentence about the file.
const REASON={
 duplicate_file:'This exact file is already imported — nothing to do',
 duplicate_statement:'A file for this account and start date is already imported',
 corrected_export:'A different file is already imported for this statement — withdraw it first if this one replaces it',
 week_gap:'This statement does not start the day after the last one imported for the account: it overlaps it or leaves a gap',
 opening_mismatch:'This statement does not open at the balance the account stands at (its last closing balance or its declared opening)',
 closing_mismatch:'The file does not tie with itself: its opening plus its rows is not its closing balance',
 duplicate_row_key:'A row in this file is already recorded under this account',
 duplicate_fingerprint:'A row in this file matches one already imported: same day, amount and description',
 already_covered:'Every row in this export is dated inside the period already imported for the account — nothing new to import',
 not_planned:'This file was not part of the import plan'
}
const plain=reason=>(reason?(REASON[reason]||reason):null)

// One browser session: registered accounts, the signatures past uploads taught, live statements and
// their rows, the learned rules and the row keys and fingerprints duplicates are checked against.
function createSession(){
 return {accounts:new Map(),sources:new Map(),statements:new Map(),accountState:new Map(),digests:[],
  rowKeys:new Set(),fingerprints:new Map(),ledger:[],rules:new Map(),reviews:[],debts:{},limits:new Map()}
}

// What each registered account is covered to: its newest statement, its newest manual balance (this
// page records none), and whether the owner ever stated an opening balance.
const accountCoverage=state=>[...state.accounts.values()].sort((a,b)=>a.key<b.key?-1:1)
 .map(a=>({key:a.key,name:a.name,kind:a.kind,opening:a.opening,openingKnown:a.openingKnown,
  openingDate:a.openingDate,last:a.last,manual:a.manual}))

function addAccount(state,{accountKey,name,kind='cash',openingPennies=null,openingDate}){
 check(typeof accountKey==='string'&&ACCOUNT_KEY.test(accountKey),
  'Account key must be bank/account, each part 1–20 letters, digits or hyphens')
 check(typeof name==='string'&&name.trim().length>=1&&name.length<=60,'Account needs a name')
 check(kind==='cash'||kind==='liability','Account kind must be cash or liability')
 const openingKnown=openingPennies!==null&&openingPennies!==undefined
 check(!openingKnown||(Number.isSafeInteger(openingPennies)&&openingPennies>=-LIMITS.budgetPennies&&
  openingPennies<=LIMITS.budgetPennies),'Account opening balance must be integer pennies, or blank when unknown')
 check(isDate(openingDate),'Account opening date must be an ISO date')
 check(!state.accounts.has(accountKey),'Account already registered · '+accountKey)
 state.accounts.set(accountKey,{key:accountKey,name,kind,opening:openingKnown?openingPennies:0,
  openingKnown,openingDate,last:null,manual:null})
 return accountKey
}

// What the owner has taught the dashboard about a kind of upload: the signature a file's own
// evidence produces answers with the account key the owner confirmed for it. A memory of a decision,
// not a financial record.
function rememberSource(state,{signature,accountKey}){
 check(typeof signature==='string'&&signature.length>=1&&signature.length<=200,
  'An upload signature must be 1–200 characters')
 check(state.accounts.has(accountKey),'Unknown account · '+accountKey)
 if(state.sources.get(signature)===accountKey)return {signature,accountKey,changed:false}
 state.sources.set(signature,accountKey)
 return {signature,accountKey,changed:true}
}

// Everything planImport needs, read in one place.
const existingState=state=>({
 digests:[...state.digests],statements:new Map(state.statements),accountState:new Map(state.accountState),
 accounts:new Map([...state.accounts.values()]
  .map(a=>[a.key,{openingDate:a.openingDate,openingPennies:a.openingKnown?a.opening:null}])),
 rowKeys:[...state.rowKeys],fingerprints:new Map(state.fingerprints)})

// Import every candidate the plan accepts: the statement joins the ledger, its rows take the
// category the learned rules give them, and the keys and fingerprints duplicates are read from grow
// with them. Nothing else in the session changes; a skipped or rejected file writes nothing.
function importCandidates(state,{candidates}){
 const plan=planImport({existing:existingState(state),candidates})
 for(const c of plan.accepted){
  check(state.accounts.has(c.accountKey),'Unknown account · '+c.accountKey)
  const account=state.accounts.get(c.accountKey)
  const rows=c.rows.map(r=>({id:r.rowKey,d:r.d,m:r.m,amount:r.amount,
   cat:applyRule(r.cat,r.amount,r.m,state.rules)}))
  // A learned rule applies at import time as well as to rows already recorded: a spending rule
  // only moves a Review debit, a Transfer rule moves either side of a card repayment.
  state.ledger.push({key:c.key,i:-1,accountKey:account.key,from:c.from,to:c.to,open:c.open,close:c.close,rows})
  state.statements.set(c.key,{digest:c.digest,accountKey:c.accountKey,from:c.from,to:c.to,close:c.close})
  state.digests.push(c.digest)
  state.accountState.set(c.accountKey,{to:c.to,close:c.close})
  account.last={from:c.from,to:c.to,close:c.close,rows:c.rows.length}
  for(const r of c.rows){state.rowKeys.add(r.rowKey)
   state.fingerprints.set(r.fingerprint,{rowKey:r.rowKey,accountKey:c.accountKey,d:r.d,amount:r.amount,m:r.m})}
  for(const review of plan.reviews.filter(r=>c.rows.some(x=>x.rowKey===r.subject)))
   state.reviews.push({kind:review.kind,subject:review.subject,detail:review.detail})
 }
 return plan
}

// The ledger in the shape the report functions read: accepted statements, oldest first. The rows
// carry the category they were given at import or by a later rule.
const loadLedger=state=>state.ledger

// Learn an exact description rule and reclassify the rows it answers for. A spending rule moves only
// Review debits; a Transfer rule moves either side of the description so neither counts as income or
// spending. Income is never a rule's target.
function setRule(state,{description,category}){
 const m=String(description)
 check(m.length>=1&&m.length<=LIMITS.description,'Description must be 1-'+LIMITS.description+' characters')
 check(RULE_CATEGORIES.includes(category),'Rule needs a spending category or Transfer')
 state.rules.set(m,category)
 let reclassified=0
 for(const s of state.ledger)for(const r of s.rows){
  const after=applyRule(r.cat,r.amount,r.m,state.rules)
  if(after!==r.cat){r.cat=after;reclassified++}
 }
 return {description:m,category,reclassified}
}

// --- Budget versus actual ------------------------------------------------------------------------
// A category limit is the owner's plan for one month, typed in this tab and held with the session and
// nowhere else. `setLimit` validates before it writes anything: a spending category the rules can
// produce (never Review or Transfer) and positive integer pennies, or `null`/0 to clear the limit.
// `budgetCompare` puts that plan against the register: month-to-date actuals from `spendByCategory`
// through the engine's own `budgetForPeriod`, the previous complete month for comparison, and totals
// for the categories that carry a limit. A category without a limit reports no limit, never zero.
function setLimit(state,{category,pennies}){
 check(BUDGET_CATEGORIES.includes(category),'A budget needs a spending category')
 if(pennies===null||pennies===undefined||pennies===0){
  state.limits.delete(category)
  return {category,limit:null}
 }
 check(Number.isSafeInteger(pennies)&&pennies>0&&pennies<=999999900,
  'A monthly budget must be a positive whole number of pennies up to 999999900')
 state.limits.set(category,pennies)
 return {category,limit:pennies}
}
// One category's plan against what the statements say: `actual` is month to date, `last` the previous
// complete month, and `variance`/`over` are null for a category with no limit set.
function budgetCompare(state,ledger){
 const t=ledgerEnd(ledger),monthFrom=monthStart(t),
  prevEnd=addDays(monthFrom,-1),prevFrom=monthStart(prevEnd),
  actualByCategory=spendByCategory(ledger,monthFrom,t),
  lastByCategory=spendByCategory(ledger,prevFrom,prevEnd),
  lines=[...state.limits].map(([category,amountPennies])=>({category,cadence:'monthly',amountPennies})),
  plan=budgetForPeriod({lines,ledger,from:monthFrom,to:t}),
  planned=new Map(plan.rows.map(r=>[r.category,r])),
  rows=BUDGET_CATEGORIES.map(category=>{
   const limit=state.limits.has(category)?state.limits.get(category):null,
    actual=actualByCategory[category]||0,
    row=planned.get(category)
   return {category,limit,actual,last:lastByCategory[category]||0,
    variance:row?row.variance:null,over:limit===null?null:actual>limit}
  }),
  set=rows.filter(r=>r.limit!==null)
 return {t,monthFrom,monthTo:t,previousMonth:{from:prevFrom,to:prevEnd},
  rows,set:set.length,
  limitTotal:set.reduce((sum,r)=>sum+r.limit,0),
  actualTotal:set.reduce((sum,r)=>sum+r.actual,0),
  remainingTotal:set.reduce((sum,r)=>sum+(r.limit-r.actual),0),
  spendTotal:stats(ledger,monthFrom,t).spend,
  lastTotal:stats(ledger,prevFrom,prevEnd).spend,
  varianceTotal:plan.monthlyTotal-plan.actualTotal}
}

// Debts keyed by the dates on which the owner recorded a balance, in the shape the trend needs. This
// page records no debt balances of its own: an empty object is the honest answer, never a guess.
const debtSeries=state=>({...state.debts})

// --- Upload intake ----------------------------------------------------------------------------
// One upload carries one or more CSV exports. Each file is read on its own — the named layout with
// its evidence, the account it belongs to (remembered from the owner's last answer, matched to a
// registered account, or proposed from the file's own evidence), the period and the balances the
// file states, and what an import would do with it against the ledger as it stands. `checkIntake`
// writes nothing. `confirmIntake` registers the accounts the summary named, imports every file the
// ledger accepts, remembers what each signature answered, and reports the outcome per file. A file
// that cannot be read never blocks another one.

// One uploaded file, read as far as its own evidence goes. `coverage` is the account registry with
// each account's last statement and manual balance; `sources` is what past confirmations taught;
// `existing` is the ledger state duplicates are checked against. Early returns are the files that
// cannot become a statement at all; a file that reads returns `outcome: null` for the plan to decide.
async function readItem({file,coverage,sources,existing}){
 const name=String((file&&file.name)||'statement.csv').slice(0,120)
 const source=String((file&&file.text)||'')
 const item={name,bytes:utf8Size(source),layout:null,label:null,notes:[],
  account:null,period:null,rows:null,open:null,close:null,filtered:0,
  flags:{reviews:0,transferHints:0},outcome:'reject',reason:null,needsOpening:null,
  candidate:null,memoryKey:null,rowKeys:null}
 const stop=(outcome,reason)=>({...item,outcome,reason})
 if(!source)return stop('reject','The file is empty')
 if(item.bytes>LIMITS.csv2Bytes)return stop('reject','Statement file is over '+LIMITS.csv2Bytes+' bytes')
 if(existing.digests.includes(await fileDigest(source)))return stop('skip','duplicate_file')
 let id
 try{id=identifyUpload(source,{name})}catch(error){return stop('reject',error.message)}
 item.layout=id.layout?{id:id.layout,label:id.label,evidence:id.evidence}:null
 item.label=id.label
 item.notes=id.notes
 item.memoryKey=id.memoryKey
 const wanted=String((file&&file.accountKey)||'').trim()
 const remembered=sources.get(id.memoryKey)||null
 // A file that carries no evidence of its own (a plain week of the same export, with no bank name or
 // account number in it) joins the one account already remembered for that kind of export; when
 // there is more than one, or none, the proposal stands and the summary asks.
 const family=[...new Set([...sources]
  .filter(([signature])=>signature.startsWith((id.layout||'CSV')+'|'))
  .map(([,accountKey])=>accountKey))]
 const inferred=!wanted&&!remembered&&!coverage.has(id.account.key)&&family.length===1&&
  coverage.has(family[0])
 const key=wanted||remembered||(inferred?family[0]:id.account.key)
 if(!ACCOUNT_KEY.test(key))
  return stop('reject','Account key must be bank/account, each part 1–20 letters, digits or hyphens')
 const account=coverage.get(key)||null
 const proposed=id.account.key===key
 item.account={
  key,
  name:(account?account.name:(proposed?id.account.name:key)).slice(0,60),
  kind:account?account.kind:(proposed?id.account.kind:(id.layout==='AMEX/CSV'?'liability':'cash')),
  registered:Boolean(account),
  remembered:Boolean(remembered&&remembered===key&&!wanted),
  basis:account
   ?(remembered===key?'remembered from your last upload'
     :inferred?'the only account remembered for this kind of export — correct the key here if this is a different one'
      :'already registered')
   :id.account.basis,
  openingDate:null,openingPennies:null
 }
 // The account's position in its chain: the day after its last statement closed (or after its
 // opening date) and the balance it stood at then. Nothing is assumed for an account that has
 // neither: the file itself then has to state the balance, or the owner does.
 let from,chainOpen
 if(account){
  if(account.last){
   from=nextDay(account.last.to)
   chainOpen=account.last.close
  }else if(account.openingKnown){
   from=nextDay(account.openingDate)
   chainOpen=account.opening
  }else{
   from=nextDay(account.openingDate)
  }
 }
 // An export that starts before the account's chain position is handled at transaction level: the
 // rows inside the imported period are left out by the reader and counted, and only the new days
 // become a statement. A file that lies wholly inside the imported period is skipped, not refused;
 // one that starts before the account opens is still refused, because there is no chain to join.
 let trimOverlap=false
 if(from&&id.profile.from<from){
  if(!account||!account.last)
   return {...item,outcome:'reject',
    reason:'This export starts '+id.profile.from+', before the account opens on '+addDays(from,-1)}
  if(id.profile.to<=account.last.to)
   return {...stop('skip','already_covered'),
    explainText:'This export ends '+id.profile.to+', inside the period already imported for '+key+
     ' (imported to '+account.last.to+'). Nothing is written.'}
  trimOverlap=true
 }
 // An export whose overlap is trimmed joins the chain at the chain's own balance: the figure typed
 // for the account's first import belongs to that statement, never to the day the trimmed one starts
 // (public finding F-32, task D-17 — the same one-line correction as server/intake.mjs).
 const stated=file&&Number.isSafeInteger(file.openingPennies)?file.openingPennies:undefined
 const opening=trimOverlap?chainOpen:(stated!==undefined?stated:chainOpen)
 let read
 try{
  read=readUpload(source,{name,account:key,
   ...(from!==undefined?{from}:{}),...(opening!==undefined?{open:opening}:{}),
   ...(trimOverlap?{trimOverlap:true}:{})})
 }catch(error){
  if(/Every row in this export is already imported/.test(error.message))return stop('skip','already_covered')
  if(/needs an open balance/.test(error.message)){
   const day=addDays(id.profile.from,-1)
   return {...item,outcome:'incomplete',needsOpening:{date:day,accountKey:key},
    reason:'This export carries no running balance, so its opening balance cannot come from the file: '+
     'enter what '+key+' stood at on '+day+' in pennies (your bank or card app shows it), '+
     'or import a statement that states a balance'}
  }
  return stop('reject',error.message)
 }
 const statement=read.statement
 item.period={from:statement.from,to:statement.to}
 item.rows=statement.rows.length
 item.open=statement.open
 item.close=statement.close
 item.filtered=statement.filtered||0
 item.notes=read.notes
 if(statement.trimmed){
  item.overlap={rows:statement.trimmed,from:id.profile.from,to:addDays(statement.from,-1)}
  item.notes=[statement.trimmed+' row'+(statement.trimmed===1?'':'s')+' dated before '+
   statement.from+' are already imported and were left out of this statement',...item.notes]
 }
 item.account.openingDate=addDays(statement.from,-1)
 item.account.openingPennies=statement.open
 item.candidate=await candidateFromParsed(statement,{raw:source})
 item.rowKeys=new Set(statement.rows.map(r=>r.id))
 const hints=transferHints(statement.rows)
 item.flags.transferHints=hints.length
 item.hintRows=hints.map(r=>({d:r.d,m:r.m,amount:r.amount}))
 item.outcome=null
 return item
}

// The plan's verdict, laid back over the files it judged. Accepted candidates are the same objects
// the plan returns, so those are matched by identity; a skipped or rejected one is matched by key.
function applyOutcomes(items,plan){
 for(const item of items){
  if(item.candidate&&item.outcome===null&&plan.accepted.includes(item.candidate)){
   item.outcome='accept'
   item.reason=null
  }
 }
 for(const [list,outcome] of [[plan.skipped,'skip'],[plan.rejected,'reject']]){
  for(const entry of list){
   const item=items.find(i=>i.candidate&&i.outcome===null&&i.candidate.key===entry.key)
   if(!item)continue
   item.outcome=outcome
   item.reason=entry.reason
  }
 }
 for(const item of items){
  if(item.candidate&&item.outcome===null){
   item.outcome='reject'
   item.reason='not_planned'
  }
 }
}

// The plan for a whole upload, written nowhere: every file read, the new accounts the summary names
// added to the registry the plan sees (so what the summary reports is what a confirm will do), and
// the ledger's own verdict on each file. `items` carries the candidates and row keys; `present`
// strips them for the page.
async function planIntake(state,files){
 check(Array.isArray(files)&&files.length>=1&&files.length<=MAX_FILES,
  'Choose between 1 and '+MAX_FILES+' statement files')
 check(files.every(f=>f&&typeof f==='object'),'Each file must carry a name and its text')
 const coverage=new Map(accountCoverage(state).map(a=>[a.key,a]))
 const sources=state.sources
 const existing=existingState(state)
 const items=[]
 for(const file of files)items.push(await readItem({file,coverage,sources,existing}))
 const accounts=new Map(existing.accounts)
 for(const item of items){
  if(item.candidate&&item.account&&!item.account.registered)
   accounts.set(item.account.key,{openingDate:item.account.openingDate,
    openingPennies:item.account.openingPennies})
 }
 const candidates=items.filter(i=>i.candidate).map(i=>i.candidate)
 const plan=candidates.length
  ?planImport({existing:{...existing,accounts},candidates})
  :{accepted:[],skipped:[],rejected:[],reviews:[]}
 applyOutcomes(items,plan)
 for(const item of items){
  if(!item.candidate)continue
  item.flags.reviews=plan.reviews
   .filter(r=>r.subject===item.candidate.key||item.rowKeys.has(r.subject)).length
 }
 return {items,plan,candidates}
}

// One file as the summary shows it: no raw text, no candidate, no internal key set. `overlap` names
// the rows a trimmed export already had imported; `transferHints` lists the rows that read like a
// card repayment or an internal transfer so the owner can set them to Transfer after confirming.
const present=item=>({
 name:item.name,bytes:item.bytes,layout:item.layout,label:item.label,notes:item.notes,
 account:item.account,period:item.period,rows:item.rows,open:item.open,close:item.close,
 filtered:item.filtered,overlap:item.overlap||null,flags:item.flags,
 transferHints:item.hintRows||[],outcome:item.outcome||'reject',
 reason:item.reason,explain:item.explainText||plain(item.reason),needsOpening:item.needsOpening
})

// What an upload would do, written nowhere.
async function checkIntake(state,files){
 const {items}=await planIntake(state,files)
 return {files:items.map(present)}
}

// Do it: register the accounts the summary named (each once, with the opening the file states),
// import every readable file in one batch, remember what each accepted signature answered, and
// report the outcome per file. A file refused by the plan writes nothing and opens nothing itself.
// This page keeps no net-worth snapshots, so the derived weekly snapshot the private service takes
// here has no counterpart; the ledger itself is the same.
async function confirmIntake(state,files){
 const {items,candidates}=await planIntake(state,files)
 const registered=new Set()
 for(const item of items){
  if(!item.candidate||!item.account||item.account.registered||registered.has(item.account.key))continue
  addAccount(state,{accountKey:item.account.key,name:item.account.name,
   kind:item.account.kind,openingPennies:item.account.openingPennies,
   openingDate:item.account.openingDate})
  registered.add(item.account.key)
 }
 for(const item of items)if(item.candidate)item.outcome=null
 const plan=candidates.length
  ?importCandidates(state,{candidates})
  :{accepted:[],skipped:[],rejected:[],reviews:[]}
 applyOutcomes(items,plan)
 for(const item of items){
  if(item.outcome==='accept'&&item.memoryKey&&item.account)
   rememberSource(state,{signature:item.memoryKey,accountKey:item.account.key})
 }
 return {
  files:items.map(present),
  accepted:plan.accepted.map(c=>c.key),
  skipped:plan.skipped.map(s=>({key:s.key,reason:s.reason,explain:plain(s.reason)})),
  rejected:plan.rejected.map(r=>({key:r.key,reason:r.reason,explain:plain(r.reason)})),
  reviews:plan.reviews.length
 }
}
// @append

return {LIMITS,CATEGORIES,ROW_CATEGORIES,RULE_CATEGORIES,ACCOUNT_KEY,check,GBP,DAY,addDays,isDate,nextDay,
 weekEnd,monthStart,yearStart,isWeekEnd,weekStartOf,PERIODS,periodStart,previousWeek,poundsToPennies,poundsSigned,
 weeklyToMonthly,isPennies,classify,ledgerEnd,utf8Size,parseCsv,checkProfile,parseProfiled,buildStatement,
 draftCsvProfile,layoutOf,headerRow,LAYOUTS,identifyUpload,readUpload,validateStatement,reconcileStatement,
 budgetVariance,planImport,applyRule,transferHints,REVIEW_KINDS,stats,applyRules,drivers,summary,budgetForPeriod,
 spendByCategory,balanceOf,sha256,fileDigest,rowFingerprint,normaliseDescription,reconcileChain,
 reconcileNetWorthControl,unmatchedTransfers,TRANSFER_WINDOW_DAYS,budgetStatus,totalBalance,candidateFromParsed,
 VIEWBOX,debtAt,netWorthTrend,MAX_FILES,REASON,plain,createSession,accountCoverage,addAccount,rememberSource,existingState,
 importCandidates,loadLedger,setRule,debtSeries,readItem,applyOutcomes,planIntake,present,checkIntake,
 confirmIntake,BUDGET_CATEGORIES,setLimit,budgetCompare}
})()
