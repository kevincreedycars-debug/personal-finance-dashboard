// cloud.js — the owner's live dashboard on GitHub Pages: the front end for the private Supabase Edge
// Function at API. Every financial record lives in the owner's Supabase database and is reached only
// through that function. Sign-in is a passkey (owner instruction 2026-12-30, v0.20.0): there is no
// username or password screen. The page asks the function for a one-time challenge (/api/passkey/
// begin), the device's own authenticator signs it, and /api/passkey/signin answers with a session
// token this page keeps in localStorage under KEY so the owner stays signed in between visits. A
// new device is set up once with a one-time setup code from tools/passkey-setup.cjs on the owner's
// PC (or issued here on a device that is already signed in): the device then makes its own passkey
// and never types a password. A device can instead be authorised once: a signed-in device shows a
// one-time eight-character code, the new device types it into /api/device/enrol and is given its own
// long-lived device authorisation. The token travels as `Authorization: Bearer …` (a cookie set by
// the function's origin would be a third-party cookie in this page's fetches), and every write
// carries the session's CSRF header. Nothing read from the owner's statements is stored in this
// browser: rows, balances and reports are fetched into the tab's memory, drawn, and dropped on
// sign-out or reload. The page is served under `connect-src` limited to that one origin.
(()=>{
'use strict'
const API='https://ykqwbtfcvvnzfyrvctsc.supabase.co/functions/v1/pf'
const KEY='pf-live-session-v1'
const $=id=>document.getElementById(id)
const money=p=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(p/100)
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined&&text!==null)n.textContent=String(text);return n}
const clear=n=>{while(n&&n.firstChild)n.removeChild(n.firstChild);return n}
const kv=(parent,label,value)=>{const r=make('div','kv');r.append(make('span','',label),make('b','',value));parent.append(r);return r}
const para=(parent,text,cls)=>{const p=make('p',cls||'',text);parent.append(p);return p}
function table(parent,head,rows){
 const wrap=make('div','scroll'),t=make('table'),thead=make('thead'),tr=make('tr')
 for(const h of head)tr.append(make('th','',h))
 thead.append(tr)
 const tbody=make('tbody')
 for(const cells of rows){
  const r=make('tr')
  for(const c of cells){
   const td=make('td')
   if(c instanceof Node)td.append(c);else td.textContent=c===null||c===undefined?'':String(c)
   r.append(td)
  }
  tbody.append(r)
 }
 t.append(thead,tbody);wrap.append(t);parent.append(wrap)
 return t
}
function bar(parent,value,max,label,cls){
 const p=make('progress');p.max=Math.max(1,max);p.value=Math.min(p.max,Math.max(0,value))
 if(cls)p.className=cls
 if(label)p.setAttribute('aria-label',label)
 parent.append(p)
 return p
}
function row(parent,label,node){const r=make('div','row');r.append(make('label','',label),node);parent.append(r);return r}
function tile(parent,label,value,note){
 const d=make('div','tile');d.append(make('span','',label),make('b','',value))
 if(note)d.append(make('small','',note))
 parent.append(d)
 return d
}
const tag=(cls,text)=>make('span','tag'+(cls?' '+cls:''),text)
// Strict pounds-to-pennies: digits and at most two decimals, nothing else, never a float.
function toPennies(text,{allowNegative=false}={}){
 const raw=String(text===undefined||text===null?'':text).trim()
 const m=/^(-?)(\d{1,9})(?:\.(\d{1,2}))?$/.exec(raw)
 if(!m||(!allowNegative&&m[1]))return null
 const n=Number(m[2])*100+Number((m[3]||'').padEnd(2,'0'))
 return m[1]?-n:n
}
// A line chart inside the same 0 0 640 110 viewBox the rest of the page uses. `points` is taken as
// it comes from the engine's own trend; `values` is normalised here into the same box.
function lineChart(parent,{label,points,values}){
 let pts=points
 if(!pts&&values&&values.length>1){
  const low=Math.min(...values),span=Math.max(...values)-low||1
  pts=values.map((v,i)=>[i*640/(values.length-1),100-(v-low)*90/span].join(',')).join(' ')
 }
 const wrap=make('div','chart')
 wrap.append(make('h3','',label))
 if(pts){
  const NS='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(NS,'svg')
  svg.setAttribute('viewBox','0 0 640 110');svg.setAttribute('role','img');svg.setAttribute('aria-label',label)
  const pl=document.createElementNS(NS,'polyline')
  pl.setAttribute('points',pts);pl.setAttribute('fill','none');pl.setAttribute('stroke','#17806a');pl.setAttribute('stroke-width','3')
  svg.append(pl);wrap.append(svg)
 }else wrap.append(make('p','hint','Nothing to draw yet.'))
 parent.append(wrap)
 return wrap
}
let session=null,state=null,period=0,upload=null,docList=null,devices=null,deviceCode=null,passkeys=null
// The name this device gives itself when it is authorised, so the owner can tell the devices apart in
// the Devices list. Read from what the browser already reports; nothing about the owner is derived.
function deviceName(){
 const ua=String(navigator.userAgent||''),plat=(navigator.userAgentData&&navigator.userAgentData.platform)||''
 const phone=/Android|iPhone|iPad|Mobile/i.test(ua)||/Android|iOS/i.test(plat)
 const os=/Android/i.test(ua+plat)?'Android':/iPhone|iPad|iOS/i.test(ua+plat)?'iPhone / iPad':/Windows/i.test(ua+plat)?'Windows':/Mac/i.test(ua+plat)?'Mac':/CrOS/i.test(ua)?'Chromebook':'this device'
 const browser=/Edg\//.test(ua)?'Edge':/Chrome\//.test(ua)?'Chrome':/Firefox\//.test(ua)?'Firefox':/Safari\//.test(ua)?'Safari':'Browser'
 return (phone?'Phone':'Computer')+' · '+os+' · '+browser
}
// WebAuthn bytes travel as base64url in the JSON both ways, never as anything a browser would echo.
const b64u=buf=>{const bytes=new Uint8Array(buf);let text='';for(const b of bytes)text+=String.fromCharCode(b);return btoa(text).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
const unb64u=text=>{const s=String(text||'').replace(/-/g,'+').replace(/_/g,'/');const bin=atob(s+'='.repeat((4-s.length%4)%4));const out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
// A passkey needs WebAuthn on a secure page; a browser without it is told plainly, and the
// device-code path still works there.
const passkeyReady=()=>Boolean(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.create&&navigator.credentials.get)
const NO_PASSKEY='This browser cannot make or use a passkey. Open the dashboard in Chrome, Edge, Safari or Firefox on a device with a screen lock, or authorise this device with a one-time code.'
// The browser's own refusals (dismissed prompt, a passkey already saved here) in words.
async function askCredential(work,refusal){
 try{return await work()}catch(error){
  const name=error&&error.name
  if(name==='NotAllowedError'||name==='AbortError')throw Error(refusal)
  if(name==='InvalidStateError')throw Error('This device already holds a passkey for the dashboard — press Sign in with a passkey instead.')
  throw Error(error&&error.message?error.message:'The passkey could not be used')
 }
}
const store={
 read(){
  try{
   const v=JSON.parse(localStorage.getItem(KEY)||'null')
   return v&&typeof v.token==='string'&&v.token.length>=20&&typeof v.csrfToken==='string'?v:null
  }catch(error){return null}
 },
 write(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(error){/* storage may be unavailable; the session still works for this tab */}},
 clear(){try{localStorage.removeItem(KEY)}catch(error){}}
}
async function call(path,{method='GET',body,auth=true}={}){
 const headers={'content-type':'application/json'}
 if(auth&&session){
  headers.authorization='Bearer '+session.token
  if(method!=='GET')headers['x-pf-csrf']=session.csrfToken
 }
 let res
 try{
  res=await fetch(API+path,{method,cache:'no-store',credentials:'omit',headers,
   body:body===undefined?undefined:JSON.stringify(body)})
 }catch(error){throw Error('Cannot reach the dashboard service — check the connection and try again')}
 const data=await res.json().catch(()=>null)
 if(res.status===401&&auth){endSession(session&&session.kind==='device'
  ?'This device is no longer authorised — on a device that is still signed in press Authorise a new device, then type the code here.'
  :'Your session has ended — press Sign in with a passkey.');throw Error('Session ended')}
 if(!res.ok)throw Error((data&&data.error)||('Request failed ('+res.status+')'))
 return data
}
function showError(error){
 if(error&&error.message==='Session ended')return
 const line=$('live-status')
 if(line)line.textContent=error&&error.message?error.message:'Something went wrong'
}

function endSession(message){
 session=null;state=null;upload=null;devices=null;deviceCode=null;passkeys=null
 store.clear()
 for(const id of ['ov-banner','ov-tiles','ov-gaps','ov-charts','budget-live-body','tx-body','accounts-body','worth-body','subs-body','monthly-body','review-body','cloud-files-list','doc-body','coverage-body','mailbox-body','income-body','business-body','device-body','device-code','passkey-body'])clear($(id))
 docList=null
 monthPick=null
 reviewPick=null
 for(const id of ['cloud-status','live-status','inbox-status','tx-search','bal-pounds','acct-key','acct-name','acct-open','si-code','si-setup']){const n=$(id);if(n)n.value=''}
 for(const id of ['inbox-status','device-status','si-device','si-setup-status','passkey-status']){const n=$(id);if(n)n.textContent=''}
 $('cloud-confirm').disabled=true
 $('app').hidden=true;$('signin').hidden=false
 $('si-status').textContent=message||''
}
// A session the function has just minted: kept in localStorage under KEY (token and CSRF token only)
// and opened straight into the dashboard.
function applySession(out){
 if(!out||!out.token||!out.csrfToken)throw Error('The sign-in response carried no session')
 session={token:out.token,csrfToken:out.csrfToken,kind:'passkey',label:out.label||'Passkey'}
 store.write(session)
 $('si-status').textContent=''
 return openApp()
}
// Sign in with this device's passkey: the function hands over a one-time challenge, the device's own
// authenticator signs it, and the function answers with the session token. No password is sent,
// asked for or stored anywhere in this path.
async function passkeySignIn(){
 if(!passkeyReady())throw Error(NO_PASSKEY)
 $('si-status').textContent='Waiting for your passkey…'
 const begin=await call('/api/passkey/begin',{method:'POST',auth:false,body:{}})
 const cred=await askCredential(()=>navigator.credentials.get({publicKey:{challenge:unb64u(begin.challenge),rpId:begin.rpId,
  timeout:120000,userVerification:'preferred',allowCredentials:(begin.allow||[]).map(id=>({type:'public-key',id:unb64u(id)}))}}),
  'The passkey prompt was dismissed — press Sign in with a passkey again.')
 const r=cred.response
 const out=await call('/api/passkey/signin',{method:'POST',auth:false,body:{id:begin.id,response:{id:cred.id,rawId:b64u(cred.rawId),
  type:cred.type,clientDataJSON:b64u(r.clientDataJSON),authenticatorData:b64u(r.authenticatorData),signature:b64u(r.signature),
  userHandle:r.userHandle?b64u(r.userHandle):null}}})
 await applySession(out)
}
// Set up a passkey on this device. The code is the one-time setup code printed by
// tools/passkey-setup.cjs (or issued to this session when the device is already signed in): it
// proves the owner once, the device makes the passkey in its own key store, and the function keeps
// only its public key. Signed out, the answer carries this device's new session; signed in (`stay`),
// the session is kept as it is and the list is refreshed.
async function passkeySetup(raw,{stay=false}={}){
 const line=stay?$('passkey-status'):$('si-setup-status')
 if(!passkeyReady())throw Error(NO_PASSKEY)
 const code=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
 if(code.length!==8){line.textContent='The setup code is eight letters and digits — run tools\\passkey-setup.cjs on your PC for one.';return}
 line.textContent='Preparing this device…'
 const setup=await call('/api/passkey/setup',{method:'POST',auth:false,body:{code}})
 const cred=await askCredential(()=>navigator.credentials.create({publicKey:{challenge:unb64u(setup.challenge),
  rp:{id:setup.rpId,name:setup.rpName},user:{id:unb64u(setup.user.id),name:setup.user.name,displayName:setup.user.displayName},
  pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-8},{type:'public-key',alg:-257}],timeout:120000,
  attestation:'none',authenticatorSelection:{residentKey:'preferred',userVerification:'preferred'},
  excludeCredentials:(setup.exclude||[]).map(id=>({type:'public-key',id:unb64u(id)}))}}),
  'The passkey was not created — press the button again and confirm it on your device.')
 const r=cred.response
 const transports=typeof r.getTransports==='function'?r.getTransports():[]
 const out=await call('/api/passkey/enrol',{method:'POST',auth:stay,body:{code,label:deviceName(),transports,
  response:{id:cred.id,rawId:b64u(cred.rawId),type:cred.type,clientDataJSON:b64u(r.clientDataJSON),attestationObject:b64u(r.attestationObject)}}})
 $('si-setup').value='';line.textContent=''
 if(out&&out.token){await applySession(out);return out}
 await loadPasskeys()
 return out
}
// Authorise this device once with the eight-character code shown on a device that is already signed
// in. The code is the whole proof — this call carries no password — and the answer is this device's
// own long-lived authorisation, kept in localStorage under the same key as a sign-in so a reload
// finds it and never asks again. Nothing else about the owner is stored.
async function enrolDevice(raw){
 const code=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
 if(code.length!==8){$('si-device').textContent='The device code is eight characters — read it from Devices on a device that is already signed in.';return}
 $('si-device').textContent='Authorising this device…'
 const out=await call('/api/device/enrol',{method:'POST',auth:false,body:{code,label:deviceName()}})
 if(!out||!out.token||!out.csrfToken)throw Error('The authorisation response carried no device token')
 session={token:out.token,csrfToken:out.csrfToken,username:'finance-admin',kind:'device',label:out.label,expiresAt:out.expiresAt}
 store.write(session)
 $('si-code').value=''
 $('si-status').textContent='';$('si-device').textContent=''
 await openApp()
}
async function signOut(path){
 try{await call(path,{method:'POST'})}catch(error){/* the session may already be gone; it is forgotten either way */}
 endSession('Signed out.')
}
async function openApp(){
 $('who').textContent=session.label||session.username||'finance-admin'
 $('signin').hidden=true;$('app').hidden=false
 await refresh()
 // The device and passkey lists are a convenience: a function that predates them answers 404 and
 // the dashboard works exactly as before.
 try{await loadDevices()}catch(error){$('device-status').textContent=error&&error.message&&error.message!=='Not found'?error.message:''}
 try{await loadPasskeys()}catch(error){$('passkey-status').textContent=error&&error.message&&error.message!=='Not found'?error.message:''}
}
// Devices: the one-time code is generated here, on a device that is already signed in, and typed on
// the device being authorised. The code is shown once and never stored by the page.
async function loadDevices(){
 const out=await call('/api/devices')
 devices={list:out.devices||[],current:out.current||null}
 renderDevices()
}
const day=v=>v?String(v).slice(0,10):'—'
function renderDevices(){
 const body=clear($('device-body')),list=devices?devices.list:[]
 if(!list.length){
  para(body,'No device has been authorised yet. Press Authorise a new device above, then type the code it shows on the device you want to stay signed in. This browser keeps signing in with its passkey until you authorise it.','hint')
  return
 }
 table(body,['Device','Authorised','Last used','Valid until','Status',''],list.map(d=>{
  const mine=devices.current===d.id
  const name=make('span','',d.label+(mine?' (this device)':''))
  const live=d.live&&!d.revokedAt
  const status=live?tag('','LIVE'):tag('no',d.revokedAt?'REVOKED':'EXPIRED')
  const button=live?(()=>{const b=make('button','','Revoke');b.type='button';b.addEventListener('click',()=>revokeDeviceRow(d).catch(showError));return b})():'—'
  return [name,day(d.createdAt),day(d.lastSeenAt),day(d.expiresAt),status,button]
 }))
 para(body,'An authorised device stays signed in for as long as you use it (ninety days without use ends it, and a year is the hard stop). Revoking one — or pressing Sign out on that device — ends its access at once and keeps the row here as the record.','hint')
}
async function issueDeviceCode(){
 // The device being authorised names itself when it enrols, so the code is issued without a name:
 // this is only the default should that device send none.
 $('device-status').textContent='Generating a one-time code…'
 const out=await call('/api/device/code',{method:'POST',body:{label:'New device'}})
 deviceCode=out
 const box=clear($('device-code'))
 const grid=make('div','tiles');box.append(grid)
 tile(grid,'One-time device code',out.code.slice(0,4)+'-'+out.code.slice(4),'type it on the device you are authorising')
 tile(grid,'Usable until',String(out.expiresAt).slice(11,16)+' UTC','ten minutes, once only, five tries')
 para(box,'On the device you want to authorise, open this page, type '+out.code.slice(0,4)+'-'+out.code.slice(4)+' under Authorise this device and press the button. That device then stays signed in without another sign-in.','hint')
 $('device-status').textContent='Code generated — it works once and never again.'
}
async function revokeDeviceRow(device){
 $('device-status').textContent='Revoking '+(device.label||'device')+'…'
 const out=await call('/api/device/revoke',{method:'POST',body:{deviceId:device.id}})
 await loadDevices()
 $('device-status').textContent=out&&out.revoked
  ?(device.label||'That device')+' is revoked — its next request is refused.'
  :'That device was already revoked or is not yours.'
}
// Passkeys: the owner's own list. "Set up a passkey on this device" makes one right here in a
// single press — this device is already signed in, so the function hands the one-time setup code to
// this session and nothing is typed. A passkey removed here is refused at its very next sign-in.
async function loadPasskeys(){
 const out=await call('/api/passkey/list',{method:'POST',body:{}})
 passkeys=out.passkeys||[]
 renderPasskeys()
}
function renderPasskeys(){
 const body=clear($('passkey-body')),list=passkeys||[]
 if(!list.length){
  para(body,'No passkey has been registered yet. Press Set up a passkey on this device above: the passkey is made here and kept in this device\'s own key store; the dashboard stores only its public key.','hint')
  return
 }
 table(body,['Passkey','Added','Last used','Status',''],list.map(p=>{
  const live=p.live&&!p.revokedAt
  const status=live?tag('','LIVE'):tag('no','REMOVED')
  const button=live?(()=>{const b=make('button','','Remove');b.type='button';b.addEventListener('click',()=>revokePasskeyRow(p).catch(showError));return b})():'—'
  return [p.label,day(p.createdAt),day(p.lastUsedAt),status,button]
 }))
 para(body,'This dashboard keeps only each passkey\'s public key, so nothing stored there can be used to sign in. Removing a passkey refuses it at its next sign-in; the row stays here as the record.','hint')
}
async function addPasskey(){
 if(!passkeyReady())throw Error(NO_PASSKEY)
 $('passkey-status').textContent='Preparing a one-time setup code for this device…'
 const issued=await call('/api/passkey/setup-code',{method:'POST',body:{label:deviceName()}})
 await passkeySetup(issued.code,{stay:true})
 $('passkey-status').textContent='Passkey created on this device — next time just press Sign in with a passkey.'
}
async function revokePasskeyRow(passkey){
 $('passkey-status').textContent='Removing '+(passkey.label||'passkey')+'…'
 const out=await call('/api/passkey/revoke',{method:'POST',body:{passkeyId:passkey.id}})
 await loadPasskeys()
 $('passkey-status').textContent=out&&out.revoked
  ?(passkey.label||'That passkey')+' is removed — it cannot sign in again.'
  :'That passkey was already removed.'
}
async function refresh(){
 state=await call('/api/state?period='+period)
 render()
}
const monthBuckets=(rows,from,to)=>{
 const months=new Map()
 for(const r of rows){
  if(r.d<from||r.d>to||r.cat==='Transfer')continue
  const key=r.d.slice(0,7)
  if(!months.has(key))months.set(key,{month:key,income:0,spend:0})
  const b=months.get(key)
  if(r.amount>0)b.income+=r.amount;else b.spend-=r.amount
 }
 return [...months.values()].map(b=>({...b,net:b.income-b.spend})).sort((a,b)=>a.month<b.month?-1:1)
}
function render(){
 if(!state)return
 renderOverview()
 renderBudget()
 renderTransactions()
 renderAccounts()
 renderWorth()
 renderSubs()
 renderMonthly()
 renderMonthlyReview()
 renderDocuments()
 renderCoverage()
 renderMailboxes()
 renderIncome()
 renderBusiness()
}
function renderOverview(){
 const s=state,r=s.reports,bm=s.budgetMonth,t=s.totals
 const banner=clear($('ov-banner'))
 const budgetLine=make('p','banner')
 if(!bm.rows.length||!bm.monthlyTotal){
  budgetLine.textContent='NO BUDGET SET YET · no monthly limit is set, so there is nothing to compare '+money(bm.actualTotal)+' of spending this month against. Set your limits in Budget.'
 }else if(bm.actualTotal>bm.monthlyTotal){
  budgetLine.className='banner over'
  budgetLine.textContent='OVER BUDGET · '+money(bm.actualTotal)+' spent so far this month against a monthly budget of '+money(bm.monthlyTotal)+' — '+money(bm.actualTotal-bm.monthlyTotal)+' over.'
 }else{
  budgetLine.className='banner under'
  budgetLine.textContent='UNDER BUDGET · '+money(bm.actualTotal)+' spent so far this month against a monthly budget of '+money(bm.monthlyTotal)+' — '+money(bm.monthlyTotal-bm.actualTotal)+' left.'
 }
 banner.append(budgetLine)
 const wealth=make('p','banner'+(s.trend.change<0?' over':''))
 wealth.textContent=(s.trend.change>=0?'WEALTH INCREASING · ':'WEALTH DECREASING · ')+
  (s.trend.change>=0?'+':'')+money(s.trend.change)+' over '+s.period.label.toLowerCase()+' ('+s.period.from+' → '+s.period.to+').'+
  (s.coverage.complete?'':' Partial: '+s.coverage.unknown.length+' account(s) have no balance stated, so this figure is incomplete.')
 banner.append(wealth)
 const fresh=clear($('ov-tiles')),grid=make('div','tiles')
 fresh.append(grid)
 const unknown=s.accounts.filter(a=>!a.at)
 const unknownNote=unknown.length?unknown.length+' account(s) with no balance stated':'as at '+s.coverage.to
 const rate=r.month.income>0?Math.round(r.month.net/r.month.income*100)+'%':'—'
 tile(grid,'Current cash balance',money(t.assets),unknownNote)
 tile(grid,'Total savings',money(r.lifetime.net),'income less spending, '+r.lifetime.from+' → '+r.lifetime.to)
 tile(grid,'Outstanding credit card debt',money(t.owed),t.cardOwed||t.recordedOwed?'card accounts and recorded liabilities':'none stated')
 tile(grid,'Current net worth',money(t.netWorth),unknown.length||s.coverage.behind.length?'partial — see the gaps below':'as at '+s.coverage.to)
 tile(grid,'Income · '+r.period.label,money(r.period.income),r.period.from+' → '+r.period.to)
 tile(grid,'Expenditure · '+r.period.label,money(r.period.spend),r.period.from+' → '+r.period.to)
 tile(grid,'Net savings · '+r.period.label,money(r.period.net),'income less expenditure')
 tile(grid,'Savings rate · this month',rate,'income less spending, month to date')
 tile(grid,'Remaining monthly budget',bm.monthlyTotal?money(bm.monthlyTotal-bm.actualTotal):'—',bm.monthlyTotal?'month to date · '+bm.from+' → '+bm.to:'no limit set yet')
 tile(grid,'Amount saved this month',money(r.month.net),r.month.from+' → '+r.month.to)
 tile(grid,'Spent this month',money(bm.actualTotal),bm.from+' → '+bm.to)
 tile(grid,'Monthly budget',bm.monthlyTotal?money(bm.monthlyTotal):'none set',bm.rows.length+' categor'+(bm.rows.length===1?'y':'ies')+' with a limit')
 const gaps=clear($('ov-gaps'))
 if(s.gaps.length){
  const box=make('div','banner over')
  box.append(make('b','','Missing or incomplete data, named rather than hidden:'))
  const ul=make('ul')
  for(const g of s.gaps)ul.append(make('li','',g))
  box.append(ul)
  gaps.append(box)
 }
 renderCharts()
}

function renderCharts(){
 const s=state,r=s.reports,bm=s.budgetMonth
 const charts=clear($('ov-charts')),card=make('article')
 charts.append(card)
 lineChart(card,{label:'Net worth over time · '+s.period.label,points:s.trend.points})
 const inc=make('div','chart')
 inc.append(make('h3','','Income versus expenditure by month · '+s.period.label))
 const months=monthBuckets(s.rows,s.period.from,s.period.to)
 if(!months.length)para(inc,'No rows in this period.','hint')
 for(const m of months){
  kv(inc,m.month+' · income '+money(m.income)+' · spend '+money(m.spend),'net '+(m.net>=0?'+':'')+money(m.net))
  const max=Math.max(m.income,m.spend,1)
  bar(inc,m.income,max,'Income '+m.month,'inc')
  bar(inc,m.spend,max,'Spend '+m.month,'spend')
 }
 card.append(inc)
 const cats=make('div','chart')
 cats.append(make('h3','','Spending by category · '+s.period.label))
 if(!r.period.byCategory.length)para(cats,'No categorised spending in this period.','hint')
 const top=r.period.byCategory.length?r.period.byCategory[0].amount:1
 for(const c of r.period.byCategory){
  kv(cats,c.category,money(c.amount))
  bar(cats,c.amount,top,c.category+' spending')
 }
 card.append(cats)
 const bud=make('div','chart')
 bud.append(make('h3','','Budget versus actual · month to date '+bm.from+' → '+bm.to))
 if(!bm.rows.length)para(bud,'No category budget set yet — set a monthly limit in Budget.','hint')
 for(const line of bm.rows){
  const over=line.actual>line.monthly
  kv(bud,line.category+' · '+money(line.actual)+' of '+money(line.monthly),over?'over '+money(-line.variance):'left '+money(line.variance))
  bar(bud,line.actual,Math.max(line.monthly,line.actual,1),line.category+' budget',over?'over':'')
 }
 card.append(bud)
}
async function setBudget(category,inp){
 const pennies=toPennies(inp.value)
 if(pennies===null||pennies<=0){
  $('live-status').textContent='Nothing changed · enter a monthly limit in pounds, like 250 or 249.50'
  return
 }
 await call('/api/budget',{method:'POST',body:{category,cadence:'monthly',amountPennies:pennies,effectiveFrom:state.coverage.to}})
 $('live-status').textContent='Monthly budget for '+category+' set to '+money(pennies)+' from '+state.coverage.to
 await refresh()
}
function renderBudget(){
 const s=state,b=clear($('budget-live-body')),bm=s.budgetMonth
 const grid=make('div','tiles');b.append(grid)
 tile(grid,'Overall monthly limit · '+bm.rows.length+' set',bm.rows.length?money(bm.monthlyTotal):'—')
 tile(grid,'Spent this month ('+bm.from+' → '+bm.to+')',money(bm.actualTotal))
 tile(grid,bm.actualTotal>bm.monthlyTotal?'OVER budget by':'LEFT this month',bm.rows.length?money(Math.abs(bm.monthlyTotal-bm.actualTotal)):'—')
 for(const [index,category] of s.budgetCategories.entries()){
  const line=s.budget.find(x=>x.category===category)
  const actual=(bm.rows.find(x=>x.category===category)||{}).actual||0
  const box=make('div','ufile')
  const top=make('div','row')
  const label=make('label','',category);label.setAttribute('for','bud-'+index)
  const inp=make('input');inp.type='number';inp.id='bud-'+index;inp.min='0';inp.step='0.01';inp.placeholder='no limit'
  inp.value=line?(line.monthly/100).toFixed(2):''
  inp.setAttribute('aria-label','Monthly budget for '+category)
  inp.addEventListener('change',()=>{setBudget(category,inp).catch(showError)})
  top.append(label,inp);box.append(top)
  if(line){
   const over=actual>line.monthly
   kv(box,'Spent this month',money(actual))
   kv(box,over?'OVER':'LEFT',money(Math.abs(line.monthly-actual)))
   bar(box,actual,Math.max(line.monthly,actual,1),category+' budget',over?'over':'')
  }else{
   kv(box,'Limit','no limit set')
   kv(box,'Spent this month',money(actual))
  }
  b.append(box)
 }
 b.append(make('h3','','Household budget · Farnborough Budget spreadsheet'))
 para(b,'Combined household targets, imported exactly as the spreadsheet states them and kept separate from your personal figures above. Nothing here is recalculated into your personal budget.','hint')
 const household=s.historical&&s.historical.budget
 if(!household)para(b,'The household budget spreadsheet has not been imported yet.','hint')
 else for(const section of household.sections){
  const block=make('details')
  const total=section.statedTotal?section.statedTotal.amount:section.itemsTotal
  block.append(make('summary','',section.name+' · '+money(total)))
  table(block,['Item','Amount'],section.items.map(i=>[i.label,money(i.amount)]))
  if(section.statedTotal&&section.statedTotal.amount!==section.itemsTotal)
   para(block,'The sheet’s stated total differs from its own items by '+money(section.statedTotal.amount-section.itemsTotal)+' — kept as stated.','hint')
  b.append(block)
 }
}

function renderTransactions(){
 const body=clear($('tx-body'))
 const all=[...state.rows].sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:(a.id<b.id?1:-1))
 const query=String($('tx-search').value||'').trim().toLowerCase()
 const shown=query?all.filter(r=>r.m.toLowerCase().includes(query)||r.cat.toLowerCase().includes(query)||String(r.accountKey||'').toLowerCase().includes(query)):all
 const limit=250
 const rows=shown.slice(0,limit).map(r=>{
  const select=make('select');select.setAttribute('aria-label','Category for '+r.m)
  for(const c of state.categories){
   const o=make('option','',c);o.value=c;if(c===r.cat)o.selected=true;select.append(o)
  }
  const learn=make('input');learn.type='checkbox';learn.setAttribute('aria-label','Learn a rule for '+r.m)
  const learnWrap=make('label');learnWrap.append(learn,document.createTextNode(' Learn'))
  select.addEventListener('change',()=>{applyCategory(r,select.value,learn.checked).catch(showError)})
  return [r.d,r.accountKey||'',r.m,select,money(r.amount),learnWrap]
 })
 if(!rows.length)para(body,state.rows.length?'No row matches “'+query+'”.':'No transaction has been imported yet.','hint')
 table(body,['Date','Account','Description','Category','Amount','Rule'],rows)
 para(body,'Showing newest '+rows.length+' of '+shown.length+' rows'+(shown.length>limit?' · search to narrow':''),'hint')
}
async function applyCategory(r,category,learn){
 await call('/api/category',{method:'POST',body:{rowKey:r.id,category}})
 if(learn)await call('/api/rule',{method:'POST',body:{description:r.m,category}})
 $('live-status').textContent='Saved '+category+' for '+r.m+(learn?' · learned a rule for this exact description':'')
 await refresh()
}
function renderAccounts(){
 const s=state,body=clear($('accounts-body'))
 if(!s.accounts.length)para(body,'No account is registered yet. Register one below or upload a statement.','hint')
 table(body,['Account','Kind','Balance','From','As at','Last updated','Opening'],s.accounts.map(a=>[
  a.name+' · '+a.key,
  a.kind==='liability'?'card / liability':'cash',
  a.at?money(a.at.balance):'unknown',
  a.at?a.at.source:'—',
  a.at?a.at.asOf:'—',
  a.lastImport?String(a.lastImport).slice(0,10):'—',
  (a.openingKnown?money(a.opening):'unknown')+' on '+a.openingDate
 ]))
 if(s.liabilities.length)para(body,'Recorded liabilities: '+s.liabilities.map(l=>l.name+' '+money(l.owed)).join(' · '),'hint')
 const pick=clear($('bal-account'))
 for(const a of s.accounts){const o=make('option','',a.name+' · '+a.key);o.value=a.key;pick.append(o)}
 if(!$('bal-date').value)$('bal-date').value=s.coverage.to
}
async function saveBalance(){
 const key=$('bal-account').value,asOf=$('bal-date').value
 const pennies=toPennies($('bal-pounds').value,{allowNegative:true})
 if(!key){$('live-status').textContent='Nothing changed · register an account first';return}
 if(pennies===null){$('live-status').textContent='Nothing changed · enter a balance in pounds, like 1234.56 or -57.94';return}
 await call('/api/account/balance',{method:'POST',body:{accountKey:key,asOf,balancePennies:pennies}})
 $('bal-pounds').value=''
 $('live-status').textContent='Balance recorded for '+key+' as at '+asOf+': '+money(pennies)
 await refresh()
}
async function addAccount(){
 const key=$('acct-key').value.trim(),name=$('acct-name').value.trim()
 const kind=$('acct-kind').value,openingDate=$('acct-date').value,raw=$('acct-open').value.trim()
 if(!key||!name||!openingDate){$('live-status').textContent='Nothing changed · a key, a name and an opening date are needed';return}
 const pennies=raw===''?null:toPennies(raw,{allowNegative:true})
 if(raw!==''&&pennies===null){$('live-status').textContent='Nothing changed · the opening must be pounds, or blank for unknown';return}
 await call('/api/account',{method:'POST',body:{accountKey:key,name,kind,openingPennies:pennies,openingDate}})
 $('acct-key').value='';$('acct-name').value='';$('acct-open').value=''
 $('live-status').textContent='Account '+key+' registered'+(pennies===null?' with its opening balance unknown — it counts as nothing until a balance is stated':'')
 await refresh()
}

function renderWorth(){
 const s=state,body=clear($('worth-body'))
 const grid=make('div','tiles');body.append(grid)
 tile(grid,'Current net worth',money(s.totals.netWorth),s.coverage.complete?'as at '+s.coverage.to:'partial — '+s.coverage.unknown.length+' account(s) with no balance stated')
 tile(grid,'Cash',money(s.totals.assets),'as at '+s.coverage.to)
 tile(grid,'Card and recorded debt',money(s.totals.owed),'card accounts '+money(s.totals.cardOwed)+' + recorded liabilities '+money(s.totals.recordedOwed))
 tile(grid,'Change over '+s.period.label,(s.trend.change>=0?'+':'')+money(s.trend.change),s.period.from+' → '+s.period.to)
 lineChart(body,{label:'Net worth over time · '+s.period.label,points:s.trend.points})
 body.append(make('h3','','Historical net worth · from your spreadsheet, as stated'))
 const hist=s.historical&&s.historical.netWorth
 if(!hist||(!hist.monthly&&!hist.weekly)){para(body,'The historical net-worth sheet has not been imported yet.','hint');return}
 if(hist.monthly){
  const m=hist.monthly,wrap=make('div');body.append(wrap)
  kv(wrap,'Monthly records',m.rows.length+' · '+m.first.label+' → '+m.last.label)
  kv(wrap,'Opening (first month)',money(m.first.opening)+' · '+m.first.as_of)
  kv(wrap,'Closing (last month)',money(m.last.closing)+' · '+m.last.as_of)
  kv(wrap,'Growth over the months',(m.growth>=0?'+':'')+money(m.growth))
  lineChart(wrap,{label:'Historical net worth by month · closing balance',values:m.rows.map(r=>r.closing)})
 }
 if(hist.weekly){
  const w=hist.weekly,last=w.last,wrap=make('div');body.append(wrap)
  kv(wrap,'Weekly records',w.rows.length+' · '+w.first.label+' → '+w.last.label+' · latest as at '+last.as_of)
  kv(wrap,'Latest stated net worth',money(last.net_worth))
  kv(wrap,'Latest components','current '+money(last.current)+' · savings '+money(last.savings)+' · mortgage '+money(last.mortgage)+' · credit cards '+money(last.credit_cards))
  if(w.residualWeeks)para(wrap,w.residualWeeks+' week(s) carry a residual of '+money(w.residualPennies)+' between the sheet’s Net Worth and cash less debt — kept as the sheet states it, never corrected.','hint')
 }
 if((hist.revisions||[]).length){
  body.append(make('h3','','Revised figures on your sheet'))
  para(body,'A later reading of the same sheet can state a different figure for a month or week already recorded. The earlier reading is kept, never overwritten, and each revision is recorded with who made it, when and why.','hint')
  table(body,['Month or week','Was','Now','Recorded','By','Why'],
   hist.revisions.map(v=>[v.label+' · '+v.cadence,money(v.priorNetWorth),money(v.newNetWorth),
    String(v.at).slice(0,10),v.actor,v.reason]))
 }
 para(body,'Historical figures are the spreadsheet’s own stated figures. They are not added to, or recalculated into, the current reconciled figures above.','hint')
}
function renderSubs(){
 const s=state,body=clear($('subs-body'))
 const a=s.subscriptions
 if(!a||!a.items.length){para(body,'No recurring payment found yet: a description has to appear as a debit in at least three separate months within the last year, with amounts within a quarter of each other.','hint');return}
 const grid=make('div','tiles');body.append(grid)
 tile(grid,'Recurring cost a month',money(a.totals.monthly),'typical charge of each recurring payment, '+a.items.length+' found')
 tile(grid,'Projected annual cost',money(a.totals.projectedAnnual),'the monthly figure projected twelve months — a projection, not a bill')
 tile(grid,'Actually paid · last 12 months',money(a.totals.trailing12),a.from?a.from+' → '+a.asOf:'trailing window')
 tile(grid,'Verified annual-payment savings',a.totals.verifiedAlternatives?money(a.totals.verifiedSavings):'none verified',a.totals.verifiedAlternatives+' document(s) state an annual price')
 tile(grid,'Spend if every one were cancelled',money(a.totals.cancellationAnnual),'what these cost in the last twelve months, nothing more')
 table(body,['Description','Category','Monthly','Projected year','Paid last 12m','Next expected','Annual alternative','Saving if annual'],
  a.items.map(i=>[i.description,i.category,money(i.typical),money(i.projectedAnnual),money(i.trailing12),
   i.nextExpected?i.nextExpected+(i.cadence==='monthly'?' · monthly projected':' · projected'):'—',
   i.annualAlternative?money(i.annualAlternative.annualPennies)+' · from a document':'not verified',i.projectedSaving===null?'—':money(i.projectedSaving)]))
 para(body,'Every figure is from your own imported rows. An annual price and a saving appear only when a collected document states the annual price — none is ever invented.','hint')
}

// Monthly performance (v0.15.0): one line per calendar month, from the function's own monthly model,
// which reads the owner's rows only. The newest month is the baseline later months are measured from.
// A month the net-worth sheet does not state says so instead of showing a zero, and a difference
// between the sheet and the bank is named as unreconciled rather than explained away.
let monthPick=null
const signed=v=>(v<0?'-':'+')+money(Math.abs(v))
const rateText=v=>v===null||v===undefined?'—':v+'%'
function monthSentence(m,prev){
 const bits=[m.label+': '+money(m.income)+' came in and '+money(m.spend)+' went out, so '+
  (m.net>=0?signed(m.net)+' was saved':signed(m.net)+' — more went out than came in')+'.']
 if(prev)bits.push('Against '+prev.label+', money in was '+signed(m.income-prev.income)+
  ' and money out was '+signed(m.spend-prev.spend)+'.')
 bits.push(m.incomeExceptional
  ?'Regular income was '+money(m.incomeRecurring)+' and one-off receipts were '+money(m.incomeExceptional)+' — kept apart so a bonus is never read as salary.'
  :'All of it was regular income; no one-off receipt came in.')
 bits.push('Committed payments were '+money(m.committed)+' of the '+money(m.spend)+' that went out, leaving '+
  money(m.variable)+' of other spending.')
 bits.push(m.stated
  ?'Your net-worth sheet states '+signed(m.stated.change)+' for the month against '+signed(m.net)+
   ' in the bank ledger: '+(m.stated.unreconciled===0?'the two agree.':
    money(Math.abs(m.stated.unreconciled))+' is unreconciled — named here, not hidden.')
  :'Your net-worth sheet states no figure for this month, so its change in net worth is not reconciled against the bank ledger.')
 if(!m.coverage.complete)bits.push('Statements cover '+m.coverage.days+' of '+m.coverage.of+
  ' days, so this month is partial and its figures cover only those days.')
 return bits.join(' ')
}
function renderMonthNote(mp){
 const box=clear($('month-detail')),row=mp.rows.find(r=>r.month===monthPick)||mp.rows[mp.rows.length-1]
 const i=mp.rows.indexOf(row),prev=i>0?mp.rows[i-1]:null
 if(row.baseline)para(box,'Baseline month: later months are measured from '+row.label+'.','hint')
 para(box,monthSentence(row,prev))
 const wrap=make('div');box.append(wrap)
 kv(wrap,'Money in',money(row.income)+' · regular '+money(row.incomeRecurring)+' · one-off '+money(row.incomeExceptional))
 kv(wrap,'Money out',money(row.spend)+' · committed '+money(row.committed)+' · other '+money(row.variable))
 kv(wrap,'Net and rate',signed(row.net)+' · savings rate '+rateText(row.savingsRate))
 kv(wrap,'Days covered',row.coverage.days+' of '+row.coverage.of+(row.coverage.complete?' · complete':' · partial'))
 kv(wrap,'Net-worth sheet',row.stated
  ?signed(row.stated.change)+' stated · '+signed(row.net)+' in the bank · '+
   (row.stated.unreconciled===0?'agrees':money(Math.abs(row.stated.unreconciled))+' unreconciled')+
   ' · '+row.stated.asOf
  :'no figure stated for this month')
 if(row.movers.length)table(wrap,['Biggest mover against '+prev.label,'Then','Now','Change'],
  row.movers.map(m=>[m.description,money(m.was),money(m.now),signed(m.change)]))
 if(row.topOut.length)table(wrap,['Largest payment this month','Amount','Kept every month'],
  row.topOut.map(t=>[t.description,money(t.amount),t.recurring?'yes':'no']))
}
const OUTCOME={accept:['','WOULD IMPORT'],incomplete:['sim','NEEDS OPENING'],skip:['plan','SKIPPED'],reject:['no','REFUSED']}
async function runCheck(files){
 $('cloud-status').textContent='Checking '+files.length+' file'+(files.length===1?'':'s')+'…'
 $('cloud-confirm').disabled=true
 const out=await call('/api/intake/check',{method:'POST',body:{files}})
 upload={files,list:out.files,note:null}
 renderUpload()
}
async function checkUpload(){
 const chosen=[...$('cloud-files').files]
 if(!chosen.length)return
 if(chosen.length>12){$('cloud-status').textContent='Choose at most 12 files in one upload';return}
 const files=[]
 for(const f of chosen)files.push({name:f.name,text:await f.text()})
 await runCheck(files)
}
function renderUpload(){
 const list=clear($('cloud-files-list'))
 if(!upload)return
 const f=upload.list,counts={accept:0,incomplete:0,skip:0,reject:0}
 for(const x of f)counts[x.outcome]=(counts[x.outcome]||0)+1
 if(upload.note)$('cloud-status').textContent=upload.note
 else{
  const bits=[f.length+' file'+(f.length===1?'':'s')+' read · '+counts.accept+' would import']
  if(counts.incomplete)bits.push(counts.incomplete+' needs an opening balance')
  if(counts.skip)bits.push(counts.skip+' skipped')
  if(counts.reject)bits.push(counts.reject+' refused')
  $('cloud-status').textContent=bits.join(' · ')
 }
 f.forEach((x,index)=>{
  const box=make('div','ufile')
  const head=make('div','row')
  const mark=OUTCOME[x.outcome]||['no','REFUSED']
  head.append(make('b','',x.name),tag(mark[0],mark[1]))
  box.append(head)
  if(x.layout)kv(box,'Layout',x.layout.label+' — '+x.layout.evidence)
  if(x.account)kv(box,'Account',x.account.key+' · '+x.account.kind+' · '+x.account.basis)
  if(x.period)kv(box,'Period',x.period.from+' → '+x.period.to+' · '+x.rows+' rows · '+money(x.open)+' → '+money(x.close))
  if(x.overlap)kv(box,'Overlap',x.overlap.rows+' row'+(x.overlap.rows===1?'':'s')+' dated '+x.overlap.from+' → '+x.overlap.to+' already imported and left out')
  const words=x.explain||x.reason
  if(words)para(box,words)
  for(const note of x.notes||[])para(box,note,'hint')
  if(x.outcome==='incomplete'&&x.needsOpening){
   const inp=make('input');inp.type='number';inp.step='0.01';inp.id='cloud-open'+index;inp.placeholder='pounds'
   inp.setAttribute('aria-label','Balance in pounds for '+x.needsOpening.accountKey+' on '+x.needsOpening.date)
   const file=upload.files.find(y=>y.name===x.name)
   if(file&&Number.isSafeInteger(file.openingPennies))inp.value=(file.openingPennies/100).toFixed(2)
   inp.addEventListener('change',()=>{
    if(inp.value.trim()===''){delete file.openingPennies;runCheck(upload.files).catch(showError);return}
    const pennies=toPennies(inp.value)
    if(pennies===null){$('cloud-status').textContent='Nothing changed · enter the balance in pounds, like 1200.50';return}
    file.openingPennies=pennies
    runCheck(upload.files).catch(showError)
   })
   row(box,'Balance £ on '+x.needsOpening.date,inp)
   para(box,'This file carries no running balance, so its opening cannot come from the file. Enter what the account stood at in pounds (your bank or card app shows it), or import a statement that states a balance.','hint')
  }
  if(x.transferHints&&x.transferHints.length)
   para(box,x.transferHints.length+' row'+(x.transferHints.length===1?'':'s')+' read like a card repayment or internal transfer — set them to Transfer in Transactions after importing.','hint')
  list.append(box)
 })
 $('cloud-confirm').disabled=!(counts.accept>0||counts.incomplete>0)
}

async function confirmUpload(){
 if(!upload)return
 const files=upload.files.map(f=>{
  const body={name:f.name,text:f.text}
  if(Number.isSafeInteger(f.openingPennies))body.openingPennies=f.openingPennies
  return body
 })
 $('cloud-status').textContent='Importing…'
 $('cloud-confirm').disabled=true
 const out=await call('/api/intake/confirm',{method:'POST',body:{files}})
 const accepted=(out.accepted||[]).length
 upload={files:upload.files,list:out.files,note:accepted
  ?'Imported '+accepted+' statement'+(accepted===1?'':'s')+' · every balance, chart, budget comparison and figure recalculated and saved to your database'
  :'Nothing was imported — see each file below'}
 renderUpload()
 $('cloud-files').value=''
 await refresh()
}
// --- Financial documents, coverage, inboxes, payslips and the business placeholder (v0.14.0) ------
const DOC_STATUS={imported:['','IMPORTED'],stored:['plan','STORED'],needs_review:['sim','NEEDS REVIEW'],unsupported:['no','REFUSED'],failed:['no','FAILED']}
function renderDocuments(){
 const body=clear($('doc-body')),summary=state.documents.summary
 const grid=make('div','tiles');body.append(grid)
 const types=Object.entries(summary.byType).map(([k,v])=>v+' '+k.replace(/_/g,' ')).join(' · ')
 tile(grid,'Documents in the library',String(summary.total),types||'none collected yet')
 tile(grid,'Needing review',String(summary.needsReview),'each one named below with its reason')
 tile(grid,'Imported statements',String(summary.parse.imported||0),'documents the engine imported into your ledger')
 tile(grid,'Classified business',String(summary.classification.business||0),'kept out of every personal total')
 const list=docList||{documents:state.documents.recent}
 if(!state.mailboxes.length&&!summary.total)para(body,'Nothing has been collected yet. Add an inbox under Inbox connections below and let the daily scan run, or upload a statement in Upload Statements.','hint')
 if(!list.documents.length){para(body,'No document matches — the library is empty for this search.','hint');return}
 table(body,['Received','File','Type','Institution','Account','Parsed','Reconciled','Why / what next','Original'],
  list.documents.map(d=>{
   const st=DOC_STATUS[d.parseStatus]||['sim',String(d.parseStatus).toUpperCase()]
   const why=make('span')
   if(d.reviewReason)why.textContent=d.reviewReason
   else if(d.statementKey)why.textContent='statement '+(d.period?d.period.from+' → '+d.period.to:'imported')
   else why.textContent=d.evidence||''
   const acts=make('span')
   const dl=make('button','','Download');dl.addEventListener('click',()=>docFile(d.id,'download').catch(showError))
   acts.append(dl)
   if(d.mime==='application/pdf'){const v=make('button','','View');v.addEventListener('click',()=>docFile(d.id,'view').catch(showError));acts.append(' ',v)}
   return [d.receivedOn||String(d.collectedAt).slice(0,10),d.filename,tag('',String(d.docType).replace(/_/g,' ').toUpperCase()),
    d.institution||'—',d.accountKey||'—',tag(st[0],st[1]),String(d.reconcileStatus).replace(/_/g,' '),why,acts]
  }))
}
async function docFile(id,mode){
 $('live-status').textContent='Fetching the original file…'
 const out=await call('/api/documents/file?id='+encodeURIComponent(id))
 const bin=atob(out.base64||''),bytes=new Uint8Array(bin.length)
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
 const blob=new Blob([bytes],{type:out.mime||'application/octet-stream'})
 const url=URL.createObjectURL(blob)
 if(mode==='view')window.open(url,'_blank','noopener')
 else{const a=make('a');a.href=url;a.download=out.filename||'document';document.body.append(a);a.click();a.remove()}
 setTimeout(()=>URL.revokeObjectURL(url),60000)
 $('live-status').textContent='Fetched '+(out.filename||'the original')+' · '+(out.bytes||0)+' bytes through your session'
}
async function searchDocuments(){
 const q=new URLSearchParams()
 if($('doc-type').value)q.set('type',$('doc-type').value)
 if($('doc-q').value.trim())q.set('q',$('doc-q').value.trim())
 if($('doc-from').value)q.set('from',$('doc-from').value)
 if($('doc-to').value)q.set('to',$('doc-to').value)
 $('doc-status').textContent='Searching the library…'
 const out=await call('/api/documents'+(q.toString()?'?'+q.toString():''))
 docList={documents:out.documents,summary:out.summary}
 renderDocuments()
 $('doc-status').textContent=out.documents.length+' document'+(out.documents.length===1?'':'s')+' match'
}
function renderMonthly(){
 const body=clear($('monthly-body')),mp=state&&state.monthly
 if(!mp||!mp.rows.length){para(body,'No statement has been imported yet, so there is no month to report.','hint');return}
 const base=mp.baseline,rows=mp.rows.slice().reverse()
 const grid=make('div','tiles');body.append(grid)
 tile(grid,'Baseline · '+base.label,signed(base.net),'money in less money out · '+base.from+' → '+base.to+
  (base.partial?' · partial month, statements stop on '+base.to:''))
 tile(grid,'Money in · '+base.label,money(base.income),'savings rate '+rateText(base.savingsRate))
 tile(grid,'Money out · '+base.label,money(base.spend),'committed payments plus everything else')
 tile(grid,'Months on record',String(rows.length),rows[rows.length-1].label+' → '+rows[0].label+', one line each')
 if(!monthPick||!rows.some(r=>r.month===monthPick))monthPick=base.month
 const pick=make('select');pick.id='month-pick';pick.setAttribute('aria-label','Month to explain')
 for(const r of rows){
  const o=make('option');o.value=r.month;o.textContent=r.label+(r.baseline?' · baseline':'')
  if(r.month===monthPick)o.selected=true
  pick.append(o)
 }
 row(body,'Explain a month',pick)
 const detail=make('div');detail.id='month-detail';body.append(detail)
 renderMonthNote(mp)
 pick.addEventListener('change',()=>{monthPick=pick.value;renderMonthNote(mp)})
 table(body,['Month','Money in','Regular income','One-off income','Money out','Committed','Net','Saved','Sheet states','Unreconciled','Days'],
  rows.map(r=>[r.label+(r.baseline?' · baseline':''),money(r.income),money(r.incomeRecurring),
   money(r.incomeExceptional),money(r.spend),money(r.committed),signed(r.net),rateText(r.savingsRate),
   r.stated?signed(r.stated.change):'not stated',
   r.stated?(r.stated.unreconciled===0?'agrees':money(Math.abs(r.stated.unreconciled))):'—',
   r.coverage.days+'/'+r.coverage.of]))
 para(body,'Money in and money out leave out transfers, as everywhere else. A payment to a card you also hold counts as money out until that exact description is categorised Transfer, so a card repayment is not told apart here. Your net-worth sheet is quoted as it states it and is never recalculated into these figures.','hint')
}
// Monthly review (v0.19.0): why a month moved. Every figure and sentence comes from the function's
// own review of the owner's rows: money in and out against the month before, what repeats, the
// largest payments, payments to cards registered here, one-offs, rows marked Transfer, what the
// current account alone cannot explain, and the missing data behind any gap. A fall is never read as
// discretionary spending, and nothing missing is estimated.
let reviewPick=null
function renderMonthlyReview(){
 const body=clear($('review-body')),rv=state&&state.monthlyReview
 if(!rv||!rv.months||!rv.months.length){para(body,'No statement has been imported yet, so there is no month to review.','hint');return}
 const rows=rv.months.slice().reverse()
 if(!reviewPick||!rows.some(r=>r.month===reviewPick))reviewPick=rv.default||rows[0].month
 const pick=make('select');pick.id='review-pick';pick.setAttribute('aria-label','Month to review')
 for(const r of rows){
  const o=make('option');o.value=r.month
  o.textContent=r.label+(r.month===rv.default?' · latest complete month':'')+(r.stated?'':' · not stated')
  if(r.month===reviewPick)o.selected=true
  pick.append(o)
 }
 row(body,'Review a month',pick)
 const detail=make('div');detail.id='review-detail';body.append(detail)
 renderReviewNote(rv)
 pick.addEventListener('change',()=>{reviewPick=pick.value;renderReviewNote(rv)})
 if((rv.notes||[]).length){
  const box=make('div');box.id='review-notes';body.append(box)
  box.append(make('h3','','Missing from the picture'))
  for(const n of rv.notes)para(box,'· '+n,'hint')
 }
 para(body,'Every figure is from your own imported rows. A payment is named as a card payment only when its description matches a card account registered in Accounts; no row is re-categorised here, no fall is treated as spending, and nothing missing is estimated.','hint')
}
function renderReviewNote(rv){
 const box=clear($('review-detail')),r=rv.months.find(x=>x.month===reviewPick)||rv.months[rv.months.length-1]
 if(!r)return
 const grid=make('div','tiles');box.append(grid)
 tile(grid,'Sheet states · '+r.label,r.stated?signed(r.stated.change):'not stated',
  r.stated?money(r.stated.opening)+' → '+money(r.stated.closing)+' · '+r.stated.asOf:'your sheet carries no figure for this month')
 tile(grid,'Current account net · '+r.label,signed(r.bank.net),money(r.bank.income)+' in · '+money(r.bank.spend)+' out')
 tile(grid,'Unexplained by this account',r.unexplained===null?'—':money(Math.abs(r.unexplained)),
  r.unexplained===null?'no stated month to compare it with':(r.unexplained===0?'the sheet and this account agree':
   'the sheet shows '+(r.unexplained<0?'less':'more')+' movement than the current account did'))
 tile(grid,'Money out without card payments',money(r.spend.withoutCards),
  'of '+money(r.spend.total)+' out · card payments '+money(r.spend.cardTotal))
 para(box,r.narrative)
 if((r.missing||[]).length){
  box.append(make('h3','','Missing or unexplained for '+r.label))
  for(const m of r.missing)para(box,'· '+m,'hint')
 }
 if(r.income.sources.length){
  box.append(make('h3','','Money in'))
  table(box,['Description','This month','Month before','Change','Counted as'],
   r.income.sources.map(s=>[s.description,money(s.amount),s.prior?money(s.prior):'—',signed(s.change),
    s.recurring?'regular income':'seen in '+s.months+' month(s) of the window']))
 }
 if(r.largest.length){
  box.append(make('h3','','Largest payments'))
  table(box,['Description','Amount','Month before','Change','Counted as'],
   r.largest.map(t=>[t.description,money(t.amount),t.prior?money(t.prior):'—',signed(t.change),
    t.recurring?'committed payment':t.card?'payment to '+t.card:'other spending']))
 }
 if(r.spend.cards.length){
  box.append(make('h3','','Payments to cards registered here'))
  table(box,['Card','This month','Month before','Change','Payments'],
   r.spend.cards.map(c=>[c.card+' · '+c.key,money(c.amount),c.prior?money(c.prior):'—',signed(c.change),
    c.payments.map(p=>p.description+' '+money(p.amount)).join('; ')]))
  para(box,'A card payment settles spending the card has already made; the card’s own rows are not in this ledger until its statement is imported, so a month with a smaller card payment is not a month of smaller spending. Each row is still counted as money out until its description is categorised Transfer.','hint')
 }
 if(r.recurring.length){
  box.append(make('h3','','Committed payments this month'))
  table(box,['Description','Amount','Month before','Change'],
   r.recurring.map(c=>[c.description,money(c.amount),c.prior?money(c.prior):'—',signed(c.change)]))
 }
 if(r.oneOffSpend.length||r.oneOffIncome.length){
  box.append(make('h3','','Seen in no other month of the window'))
  table(box,['Description','Amount','Direction','Note'],
   r.oneOffSpend.map(t=>[t.description,money(t.amount),'paid out','one-off in this window — not the same as exceptional or avoidable'])
    .concat(r.oneOffIncome.map(t=>[t.description,money(t.amount),'received','one-off in this window'])))
 }
 if(r.transfers.length){
  box.append(make('h3','','Rows categorised Transfer'))
  table(box,['Description','Amount','Rows'],r.transfers.map(t=>[t.description,money(t.amount),String(t.count)]))
 }
}
function renderCoverage(){
 const body=clear($('coverage-body')),s=state
 if(!s.accounts.length){para(body,'No account is registered yet.','hint');return}
 table(body,['Account','Kind','Latest statement','Last reconciled','Missing statement periods','Balance'],s.accounts.map(a=>{
  const gaps=(s.statementGaps||[]).filter(g=>g.accountKey===a.key)
  return [a.name+' · '+a.key,a.kind==='liability'?'card / liability':'cash',
   a.last?a.last.from+' → '+a.last.to:'no statement yet',
   a.lastImport?String(a.lastImport).slice(0,10):'—',
   gaps.length?gaps.map(g=>g.from+' → '+g.to+' · '+g.days+'d'+(g.kind==='since'?' since the last statement':' between statements')).join('; '):'none',
   a.at?money(a.at.balance):'unknown']
 }))
 const awaiting=s.documents.recent.filter(d=>d.parseStatus==='needs_review'||d.parseStatus==='unsupported')
 const needs=(s.documents.summary.needsReview||0)
 if(needs){
  const box=make('div','banner over');box.append(make('b','',needs+' document(s) awaiting review'))
  const ul=make('ul')
  for(const d of awaiting.slice(0,8))ul.append(make('li','',d.filename+' — '+(d.reviewReason||'see the library')))
  box.append(ul)
  if(needs>awaiting.length)box.append(make('small','',(needs-awaiting.length)+' more in the library'))
  body.append(box)
 }
}
// The mailbox consent itself is given in n8n, not here: the function hands the page one authorisation
// link per provider from its own secrets (this file carries no n8n address). Connecting registers the
// inbox in the register the workflow reads, then opens that screen in a new tab for the one-time,
// read-only sign-in. Nothing is read from a mailbox until the owner completes that consent.
const INBOX_STATE={connected:['','CONNECTED'],pending:['sim','WAITING FOR AUTHORISATION'],error:['no','ERROR']}
const PROVIDER_NAME={gmail:'Gmail',outlook:'Outlook / Hotmail / Live',imap:'IMAP'}
function inboxLink(provider){
 const links=state&&state.inbox?state.inbox.links:null
 if(!links)return null
 return links[provider]||links.list||null
}
function authoriseNode(provider,connected){
 if(connected)return '—'
 const link=inboxLink(provider)
 if(!link)return 'not configured'
 const a=make('a','','Open n8n')
 a.href=link;a.target='_blank';a.rel='noopener'
 return a
}
function renderMailboxes(){
 const body=clear($('mailbox-body')),s=state
 if(!s.mailboxes.length){para(body,'No inbox is connected yet. Press Connect Gmail or Connect Outlook / Hotmail / Live above: the inbox is registered here and the n8n screen opens for your one-time read-only sign-in.','hint');return}
 const total=k=>s.mailboxes.reduce((t,m)=>t+((m.totals&&m.totals[k])||0),0)
 const grid=make('div','tiles');body.append(grid)
 const connected=s.mailboxes.filter(m=>m.status==='connected').length
 tile(grid,'Inboxes connected',String(connected),s.mailboxes.length+' registered · '+s.mailboxes.filter(m=>m.status==='pending').length+' waiting for authorisation')
 tile(grid,'Documents discovered',String(total('discovered')),'attachments found in your inboxes')
 tile(grid,'Imported',String(total('imported')),'statements the engine imported from them')
 tile(grid,'Needing review',String(total('needsReview')),'kept and named, never silently dropped')
 table(body,['Inbox','Provider','Status','Last successful scan','Discovered','Imported','Needing review','Last run','Authorise'],s.mailboxes.map(m=>{
  const st=INBOX_STATE[m.status]||['sim',String(m.status).toUpperCase()]
  const t=m.totals||{discovered:0,imported:0,needsReview:0}
  const run=m.lastScan?(m.lastScan.status+' · '+m.lastScan.scanned+' messages · '+m.lastScan.attachments+' attachments'):'never'
  const name=make('span','',m.label+' ')
  name.append(make('small','',m.key))
  return [name,PROVIDER_NAME[m.provider]||m.provider,tag(st[0],st[1]),
   m.lastOkAt?String(m.lastOkAt).slice(0,10):'never',
   String(t.discovered),String(t.imported),String(t.needsReview),
   m.lastError?(run+' · error: '+m.lastError):run,
   authoriseNode(m.provider,m.status==='connected')]
 }))
}
async function connectInbox(provider){
 const s=state
 if(!s)return
 const label=provider==='gmail'?'Personal Gmail':'Outlook / Hotmail / Live'
 const key=provider+'-personal'
 $('inbox-status').textContent='Registering the '+label+' inbox…'
 if(!s.mailboxes.some(m=>m.provider===provider)){
  await call('/api/mailbox',{method:'POST',body:{mailboxKey:key,provider,label,enabled:true}})
 }
 const link=inboxLink(provider)
 if(link){
  window.open(link,'_blank','noopener')
  $('inbox-status').textContent='Inbox '+label+' registered. Sign in to that mailbox once in the n8n tab that just opened, then press Scan now.'
 }else{
  $('inbox-status').textContent='Inbox '+label+' registered, but the n8n authorisation link is not configured yet — open n8n → Credentials to authorise it, then press Scan now.'
 }
 await refresh()
}
async function addMailbox(){
 const key=$('mb-key').value.trim(),provider=$('mb-provider').value,label=$('mb-label').value.trim()
 if(!key||!label){$('inbox-status').textContent='Nothing changed · a key and a label are needed';return}
 await call('/api/mailbox',{method:'POST',body:{mailboxKey:key,provider,label,enabled:true}})
 $('mb-key').value='';$('mb-label').value=''
 $('inbox-status').textContent='Inbox '+key+' registered — authorise it in n8n, then press Scan now'
 await refresh()
}
async function scanNow(){
 $('live-status').textContent='Asking the n8n workflow for a scan…'
 await call('/api/mailbox/scan',{method:'POST',body:{}})
 $('live-status').textContent='Scan requested — the n8n workflow is running; refresh the library in a minute'
 await refresh()
}
function renderIncome(){
 const body=clear($('income-body')),s=state,p=s.payslips||[]
 const grid=make('div','tiles');body.append(grid)
 const verified=p.filter(x=>x.status==='reconciled'),pending=p.filter(x=>x.status!=='reconciled')
 const sum=(list,k)=>list.reduce((t,x)=>t+(x[k]||0),0)
 tile(grid,'Payslips read',String(p.length),verified.length+' verified against a bank credit')
 tile(grid,'Verified net pay',money(sum(verified,'net')),'payslips matched to one bank credit within 7 days of the pay date')
 tile(grid,'Awaiting verification',money(sum(pending,'net')),pending.length+' payslip(s) not matched — never counted as confirmed')
 tile(grid,'Verified gross · tax · NI · pension',money(sum(verified,'gross')),'tax '+money(sum(verified,'tax'))+' · NI '+money(sum(verified,'ni'))+' · pension '+money(sum(verified,'pension')))
 tile(grid,'Bank income credits · '+s.period.label,money(s.reports.period.income),'from your ledger, kept apart from the payslips above so pay is never counted twice')
 if(!p.length){para(body,'No payslip has been read yet. A payslip PDF collected from your inbox is read on arrival; one whose figures cannot be found is reported in the library rather than guessed.','hint');return}
 table(body,['Pay date','Employer','Gross','Net','Tax','NI','Pension','YTD gross','Status','Matched credit'],p.map(x=>[
  x.payDate,x.employer||'—',money(x.gross),money(x.net),x.tax===null?'—':money(x.tax),x.ni===null?'—':money(x.ni),
  x.pension===null?'—':money(x.pension),x.ytd.gross===null?'—':money(x.ytd.gross),
  tag(x.status==='reconciled'?'':'sim',String(x.status).toUpperCase()),x.reconciledRowKey?(x.reconciledAccount||'yes'):'—']))
 para(body,'Projected income is not calculated: only what a payslip states and what your bank shows is displayed, each in its own column.','hint')
}
function renderBusiness(){
 const body=clear($('business-body'))
 const n=(state.documents.summary.classification.business)||0
 const grid=make('div','tiles');body.append(grid)
 tile(grid,'Business documents on file',String(n),'classified business in the library and excluded from every personal total')
 tile(grid,'Business accounting','Not built','a future milestone — no business transaction is counted anywhere yet')
}
function init(){
 if(!$('si-passkey'))return
 // Passwordless sign-in (v0.20.0): a passkey is the only credential asked for at the gate. There is
 // no username field and no password field on this page any more, and none is sent by it.
 $('si-passkey').addEventListener('click',()=>{
  $('si-status').textContent=''
  passkeySignIn().catch(error=>{$('si-status').textContent=error&&error.message?error.message:'The passkey did not sign in'})
 })
 if($('setup-form'))$('setup-form').addEventListener('submit',event=>{
  event.preventDefault()
  const code=$('si-setup').value
  if(!code.trim()){$('si-setup-status').textContent='Type the setup code printed by tools\\passkey-setup.cjs on your PC.';return}
  passkeySetup(code).catch(error=>{$('si-setup-status').textContent=error&&error.message?error.message:'That passkey could not be set up'})
 })
 $('signout').addEventListener('click',()=>{signOut('/api/logout').catch(showError)})
 if($('device-form'))$('device-form').addEventListener('submit',event=>{
  event.preventDefault()
  const code=$('si-code').value
  if(!code.trim()){$('si-device').textContent='Type the eight-character code shown in Devices on your signed-in device.';return}
  enrolDevice(code).catch(error=>{$('si-device').textContent=error&&error.message?error.message:'That device could not be authorised'})
 })
 $('passkey-new').addEventListener('click',()=>{addPasskey().catch(error=>{$('passkey-status').textContent=error&&error.message?error.message:'That passkey could not be set up'})})
 $('passkey-refresh').addEventListener('click',()=>{loadPasskeys().then(()=>{$('passkey-status').textContent='Passkey list refreshed.'}).catch(showError)})
 $('device-new').addEventListener('click',()=>{issueDeviceCode().catch(showError)})
 $('device-refresh').addEventListener('click',()=>{loadDevices().then(()=>{$('device-status').textContent='Device list refreshed.'}).catch(showError)})
 $('signout-all').addEventListener('click',()=>{signOut('/api/logout/all').catch(showError)})
 $('ov-period').addEventListener('change',()=>{period=$('ov-period').selectedIndex;refresh().catch(showError)})
 $('cloud-upload').addEventListener('click',()=>$('cloud-files').click())
 $('cloud-files').addEventListener('change',()=>{checkUpload().catch(showError)})
 $('cloud-confirm').addEventListener('click',()=>{confirmUpload().catch(showError)})
 $('balance-form').addEventListener('submit',event=>{event.preventDefault();saveBalance().catch(showError)})
 $('account-form').addEventListener('submit',event=>{event.preventDefault();addAccount().catch(showError)})
 $('tx-search').addEventListener('input',()=>{if(state)renderTransactions()})
 $('doc-search').addEventListener('click',()=>{searchDocuments().catch(showError)})
 $('mailbox-form').addEventListener('submit',event=>{event.preventDefault();addMailbox().catch(showError)})
 $('connect-gmail').addEventListener('click',()=>{connectInbox('gmail').catch(showError)})
 $('connect-outlook').addEventListener('click',()=>{connectInbox('outlook').catch(showError)})
 $('mailbox-scan').addEventListener('click',()=>{scanNow().catch(showError)})
 const saved=store.read()
 if(saved){
  // A session kept from an earlier visit — a browser sign-in or this device's own authorisation — is
  // tried once; the page fetches nothing until it is asked and the function answers only to a live
  // session. An authorised device therefore opens straight back into the dashboard.
  session=saved
  $('who').textContent=saved.label||saved.username||'finance-admin'
  openApp().catch(error=>{if(error&&error.message!=='Session ended')$('si-status').textContent=error.message})
 }
}
init()
})()
