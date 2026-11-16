const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const crypto = require('node:crypto');
const {spawn} = require('node:child_process');
const root = path.resolve(__dirname,'..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'agro-ofx-guard-'));
let child;
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port));});});
async function boot(mode) {
 const port=await freePort();
 child=spawn(process.execPath,['server.cjs'],{cwd:tmp,env:{PATH:process.env.PATH,HOME:process.env.HOME,NODE_ENV:mode,PORT:String(port),JWT_SECRET:crypto.randomBytes(32).toString('hex'),AGROTECH_SINGLE_PORT:'1'},stdio:'ignore'});
 const base=`http://127.0.0.1:${port}`; const end=Date.now()+30000;
 while(Date.now()<end) {if(child.exitCode!==null)throw new Error('Servidor isolado encerrou');try {const r=await fetch(base+'/api/v1/health',{signal:AbortSignal.timeout(500)});if(r.ok)return base;}catch{} await new Promise(r=>setTimeout(r,150));}
 throw new Error('Servidor isolado não iniciou');
}
async function stop(){if(child&&child.exitCode===null){const proc=child; await new Promise(resolve=>{proc.once('exit',resolve);proc.kill();});}child=null;}
(async()=>{try{
 fs.mkdirSync(path.join(tmp,'data'));fs.copyFileSync(path.join(root,'data/agtech_db.clean.template.json'),path.join(tmp,'data/agtech_db.clean.template.json'));
 for(const item of ['server.cjs','package.json','src','services'])fs.cpSync(path.join(root,item),path.join(tmp,item),{recursive:true});
 fs.symlinkSync(path.join(root,'node_modules'),path.join(tmp,'node_modules'),'dir');
 const prod=await boot('production');
 for(const endpoint of ['importar','conciliar']) for(const method of ['GET','POST']){
  const r=await fetch(`${prod}/api/v1/financeiro/ofx/${endpoint}`,{method,headers:{'content-type':'application/json'},...(method==='POST'?{body:JSON.stringify({conteudoOfx:'<OFX></OFX>'})}:{})});
  assert.equal(r.status,503);assert.match(r.headers.get('cache-control'),/no-store/);assert.equal((await r.json()).sucesso,false);
 }
 await stop();
 const test=await boot('test');
 const response=await fetch(`${test}/api/v1/financeiro/ofx/importar`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({conteudoOfx:'<OFX></OFX>'})});
 assert.equal(response.status,200);assert.equal((await response.json()).sucesso,true);
 console.log('PASS: OFX negado em NODE_ENV=production e disponível somente para teste local');
 }finally{await stop();fs.rmSync(tmp,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
