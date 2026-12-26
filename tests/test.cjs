const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs');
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
const has=async (s,l='#overview')=>assert((await p.innerText(l)).includes(s),s)
await p.click('#map summary');await has('owner check on every request','#map');assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));await p.click('#map summary')
await has('£415.00'); await has('£70.00 more')
assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
await p.selectOption('#cat0','Dining');await has('Category review · 0')
await p.fill('#amount','100');await p.click('#limit button');await has(' over')
for(let index of [1,2,0]){
 await p.selectOption('#period',{index});await has(['2026-06-22','2026-06-01','2026-05-30'][index])
 // Every point must be visible within the wealth chart's viewBox, with full horizontal coverage.
 const points=await p.locator('#wealth polyline').evaluate(el=>Array.from(el.points,p=>[p.x,p.y]))
 assert(points.length>1&&points[0][0]===0&&points.at(-1)[0]===640)
 assert(points.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=640&&y>=0&&y<=110))
 assert(new Set(points.map(([,y])=>y)).size>1)
}
let pair=[]
for(let id of ['sample','other']){
let [d]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)])
pair.push({name:d.suggestedFilename(),mimeType:'text/csv',buffer:fs.readFileSync(await d.path())})
}
let raw=pair[0].buffer.toString()
for(let [a,b,msg] of [['River','Unknown','source'],['2026-06-29','2026-06-28','Expected week'],['550.00','551.00','Closing balance'],['MOVE','Cash','Unmatched'],['29-1','29-0','Repeated']]){
await p.setInputFiles('#files',[{name:'bad.csv',mimeType:'text/csv',buffer:Buffer.from(raw.replace(a,b))},{name:'good.csv',mimeType:'text/csv',buffer:pair[1].buffer}])
await p.locator('#status').filter({hasText:msg}).waitFor()
}
await p.setInputFiles('#files',pair);await p.click('#cancel');await has('10 reconciled','#history')
await p.setInputFiles('#files',pair);await p.click('#confirm');await has('12 reconciled','#history');await has('2026-07-05');await has('£235.00 net'.replace('£','-£'))
await p.setInputFiles('#files',pair);await p.locator('#status').filter({hasText:'Duplicate'}).waitFor()
assert.deepEqual(errors,[])
assert.deepEqual(requests.sort(),[base,base+'assets/app.js',base+'assets/local.js',base+'assets/site.css'])
await p.fill('#debt','750')
await p.click('#owed button')
await has('£750.00','#wealth')
let [backup]=await Promise.all([p.waitForEvent('download'),p.click('#backup')])
let file={name:'demo.json',mimeType:'application/json',buffer:fs.readFileSync(await backup.path())}
p.on('dialog',d=>d.accept())
await p.reload()
await has('12 reconciled','#history')
await has('£750.00','#wealth')
assert.equal(await p.inputValue('#amount'),'100')
assert.equal(await p.inputValue('#rule0'),'Home')
await Promise.all([p.waitForEvent('load'),p.click('#clear')])
await has('10 reconciled','#history')
await p.setInputFiles('#restore',{...file,buffer:Buffer.from('{}')})
await p.locator('#status').filter({hasText:'Invalid backup'}).waitFor()
await has('10 reconciled','#history')
await p.setInputFiles('#restore',file)
await p.locator('#status').filter({hasText:'Backup restored'}).waitFor()
await has('12 reconciled','#history')
await has('£750.00','#wealth')
await has('Category review · 0')
await p.setViewportSize({width:1280,height:900})
await p.reload()
await has('12 reconciled','#history')
await p.click('#map summary')
if(process.env.MAP_OUTPUT)await p.locator('#map').screenshot({path:process.env.MAP_OUTPUT})
console.log('PASS · project path, isolation, generated fixtures, imports, review, budget, debt, persistence, reset, backup restore')
}finally{server.close();await browser.close()}
})()
