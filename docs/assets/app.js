
const $=id=>document.getElementById(id), money=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n/100),
date=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),
banks=['River','Hill'], cats=['Review','Groceries','Travel','Home','Dining','Other'],
headers=['date,id,description,amount','id,date,description,debit,credit']
let ledger=[],budget=120000, pending=null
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
else{spend-=r.amount;groups[r.cat]=(groups[r.cat]||0)-r.amount}}
return {income,spend,groups,net:income-spend}
}
function draw(){
for(let r of ledger.flatMap(s=>s.rows))if(r.amount<0&&r.cat!=='Transfer'&&rules.has(r.m))r.cat=rules.get(r.m)
let t=end(),week=date(t,-6),month=t.slice(0,8)+'01',start=[week,month,date(t,-29)][$('period').selectedIndex],
s=stats(start,t),w=stats(week,t),prev=stats(date(t,-13),date(t,-7)),mt=stats(month,t),delta=w.net-prev.net,
drivers=[['Income',w.income-prev.income],...cats.map(c=>[c,(prev.groups[c]||0)-(w.groups[c]||0)])].filter(x=>x[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])),
row=(a,b)=>'<div class=row><span>'+a+'</span><b>'+b+'</b></div>',
rows=ledger.flatMap(s=>s.rows).sort((a,b)=>b.d.localeCompare(a.d)),review=rows.filter(r=>r.cat==='Review')
$('overview').innerHTML='<small>'+start+' → '+t+'　 ·　 Both accounts reconciled through '+t+'</small><aside><header>'+[['Total balance',balance(0)+balance(1)],['Income',s.income],['Spending',s.spend],['Saved · net cash flow',s.net]].map(([l,n])=>'<div>'+l+'<strong>'+money(n)+'</strong></div>').join('')+'</header><hr>'+banks.map((b,i)=>b+' '+money(balance(i))).join('　 /　 ')+'</aside><section><article><h2>This week vs last</h2><strong>'+money(w.net)+' net</strong><p>'+money(Math.abs(delta))+(delta<0?' less':delta?' more':' change')+' than last week. '+(drivers.length?'Largest impact on savings came from '+drivers[0][0]+'.':'No category changes.')+'</p>'+drivers.map(([c,n])=>row(c+' impact',(n>0?'+':'')+money(n))).join('')+'<small>Income less spending. Matched transfers excluded. Review items count towards spending.</small></article><article><h2>Monthly spending limit</h2><strong>'+money(Math.abs(budget-mt.spend))+(budget>=mt.spend?' left':' over')+'</strong><progress max="'+budget+'" value="'+mt.spend+'"></progress><p>'+money(mt.spend)+' spent this month</p><form id=limit>£ <input aria-label="Monthly budget" id=amount type=number required min=.01 max=9999999 step=.01 value="'+budget/100+'"> <button>Set budget</button></form></article></section><article><h2>Spending · '+$('period').value+'</h2>'+Object.entries(s.groups).sort((a,b)=>b[1]-a[1]).map(([c,n])=>row(c,money(n))+'<progress value="'+n+'" max="'+s.spend+'"></progress>').join('')+'</article><article><h2>Category review · '+review.length+'</h2>'+review.map((r,i)=>row(r.d+' · '+r.m+' '+money(-r.amount),'<select aria-label="Category" id="cat'+i+'">'+cats.map(c=>'<option>'+c+'</option>').join('')+'</select>')).join('')+'</article>'
$('limit').onsubmit=e=>{e.preventDefault();budget=Math.round(100*Number($('amount').value));draw()}
review.forEach((r,i)=>$('cat'+i).onchange=e=>{rules.set(r.m,e.target.value);draw()})
trend(start,t,rows)
$('history').innerHTML='<article><details><summary>Statement ledger · '+ledger.length+' reconciled</summary>'+ledger.slice().reverse().map(s=>'<details><summary>'+s.key+' → '+s.to+' · '+money(s.open)+' → '+money(s.close)+'</summary>'+s.rows.map(r=>row(r.d+' · '+r.m+' / '+r.cat+'<br><code>'+r.id+'</code>',money(r.amount))).join('')+'</details>').join('')+'</details></article>'
}
$('period').onchange=draw
;['sample','other'].forEach((id,i)=>$(id).onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([sample(i)],{type:'text/csv'}));a.download=banks[i]+'-'+date(end(),1)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)})
$('files').onchange=async e=>{
let input=e.target,list=[...input.files];input.value='';input.disabled=true;pending=null;$('preview').replaceChildren();$('status').textContent=''
try{
check(list.length===2&&list.every(f=>f.size<=100000&&/\.csv$/i.test(f.name)),'Select two CSV files up to 100 KB each')
check(batches.length<520,"Demo limit reached");rawPair=await Promise.all(list.map(f=>f.text()));pending=stage(rawPair)
$('preview').innerHTML=pending.map(s=>'<p>'+s.key+' through '+s.to+' · '+s.rows.length+' entries · '+money(s.open)+' → '+money(s.close)+'</p>').join('')+'<button id=confirm>Confirm sources and import</button> <button id=cancel>Cancel</button>'
$('cancel').onclick=()=>{pending=null;$('preview').replaceChildren()}
$('confirm').onclick=()=>{ledger.push(...pending);batches.push(rawPair);$('cancel').click();draw();$('status').textContent='Imported both statements through '+end()}
}catch(err){$('status').textContent='Nothing imported · '+err.message}finally{input.disabled=false}}
init()
