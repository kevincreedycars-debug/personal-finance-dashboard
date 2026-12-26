// tools/register.cjs · single source of truth for the dashboard's progress tab.
// Reads ROADMAP.md (milestone table), TASKS.md (blockers table) and CHANGELOG.md (current
// version and date) and writes one compact JSON object into docs/assets/app.js between the
// register markers. Run `npm run register` after editing those documents: tests/test.cjs
// compares the embedded copy with a fresh read and fails when they disagree.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert')
const root=path.join(__dirname,'..'),file=path.join(root,'docs/assets/app.js')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const cells=line=>line.split('|').slice(1,-1).map(c=>c.trim())
// The state must lead the status cell: "**DONE** (date)", "**IN PROGRESS** (...)", "PLANNED".
const state=s=>/^(\*\*)?DONE\b/i.test(s)?'DONE':/^(\*\*)?IN PROGRESS\b/i.test(s)?'IN PROGRESS':/^(\*\*)?BLOCKED\b/i.test(s)?'BLOCKED':'PLANNED'
function register(){
 const milestones=read('ROADMAP.md').split(/\r?\n/).filter(l=>/^\|\s*M\d+\s*\|/.test(l)).map(l=>{
  const [id,name,status,depends]=cells(l)
  return {id,name,state:state(status),status:status.replace(/\*\*/g,''),depends:depends||'—'}
 })
 const blockers=read('TASKS.md').split(/\r?\n/).filter(l=>/^\|\s*B-\d+\s*\|/.test(l)).map(l=>{
  const [id,blocker,blocks,st,action]=cells(l)
  return {id,blocker,blocks,state:st.split(/\s+/)[0],detail:st,action}
 })
 const m=/^## v(\d+\.\d+\.\d+) · (\d{4}-\d{2}-\d{2})/m.exec(read('CHANGELOG.md'))
 assert(m,'CHANGELOG.md needs a "## vX.Y.Z · YYYY-MM-DD" heading for the current release')
 return {version:m[1],validated:m[2],milestones,blockers}
}
const MARK=/\/\* register:start \*\/[\s\S]*?\/\* register:end \*\//
function embedded(text){
 const m=MARK.exec(text)
 assert(m,'register markers missing from docs/assets/app.js')
 return JSON.parse(m[0].slice('/* register:start */'.length,-'/* register:end */'.length))
}
function render(text,r){
 assert(MARK.test(text),'register markers missing from docs/assets/app.js')
 return text.replace(MARK,()=>'/* register:start */'+JSON.stringify(r)+'/* register:end */')
}
module.exports={register,render,embedded,file}
if(require.main===module){
 const text=fs.readFileSync(file,'utf8'),next=render(text,register())
 if(next===text)console.log('register up to date · '+register().milestones.length+' milestones, '+register().blockers.length+' blockers')
 else{fs.writeFileSync(file,next);console.log('register updated · '+register().milestones.length+' milestones, '+register().blockers.length+' blockers')}
}
