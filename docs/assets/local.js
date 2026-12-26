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
