const fs=require('node:fs'),path=require('node:path')
const routes=new Map([['','text/html'],['index.html','text/html'],['assets/app.js','text/javascript'],['assets/local.js','text/javascript'],['assets/cloud.js','text/javascript'],['assets/site.css','text/css']])
const root=path.join(__dirname,'../docs')
const expected=['.nojekyll','assets','assets/app.js','assets/cloud.js','assets/local.js','assets/site.css','index.html']
const actual=fs.readdirSync(root,{recursive:true}).map(x=>x.replaceAll('\\','/')).sort()
require('node:assert').deepStrictEqual(actual,expected)
for(const file of actual)if(fs.lstatSync(path.join(root,file)).isSymbolicLink())throw Error('Unexpected symlink')
const prefix='/personal-finance/'
const server=module.exports=require('node:http').createServer((req,res)=>{
 const route=req.url.slice(prefix.length)
 if(!req.url.startsWith(prefix)||!routes.has(route))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':routes.get(route)+'; charset=utf-8'})
 res.end(fs.readFileSync(path.join(root,route||'index.html')))
})
if(require.main===module)server.listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/personal-finance/'))
