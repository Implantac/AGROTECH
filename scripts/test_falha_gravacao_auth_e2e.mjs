import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import {spawn, spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {TEST_PASSWORD} = require('./seed_test_db.cjs');
const root = process.cwd();
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'agrotech-falha-db-'));
let child;
try {
  fs.mkdirSync(path.join(temp,'data'));
  fs.mkdirSync(path.join(temp,'scripts'));
  for (const f of ['server.cjs','package.json','data/agtech_db.clean.template.json','scripts/seed_test_db.cjs']) fs.copyFileSync(path.join(root,f),path.join(temp,f));
  for (const dir of ['src','services']) fs.cpSync(path.join(root,dir),path.join(temp,dir),{recursive:true});
  fs.symlinkSync(fs.realpathSync(path.join(root,'node_modules')),path.join(temp,'node_modules'),'dir');
  assert.equal(spawnSync(process.execPath,['scripts/seed_test_db.cjs'],{cwd:temp,env:{...process.env,NODE_ENV:'test'},stdio:'ignore'}).status,0);
  const db = path.join(temp,'data/agtech_db.json');
  const before = crypto.createHash('sha256').update(fs.readFileSync(db)).digest('hex');
  const preload = path.join(temp,'fail-rename.cjs');
  fs.writeFileSync(preload, "const fs=require('fs'); const original=fs.renameSync; fs.renameSync=function(a,b){ if (String(b).endsWith('/data/agtech_db.json')) { const e=new Error('falha simulada');e.code='EACCES';throw e; } return original.apply(this,arguments); };\n");
  const port = await new Promise((resolve,reject) => {const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
  child=spawn(process.execPath,['--require',preload,'server.cjs'],{cwd:temp,env:{PATH:process.env.PATH, HOME:process.env.HOME, NODE_ENV:'production',PORT:String(port),JWT_SECRET:crypto.randomBytes(32).toString('hex')},stdio:'ignore'});
  const base=`http://127.0.0.1:${port}`;
  let ready=false;
  for(let i=0;i<80;i++){if(child.exitCode!==null) throw new Error('Servidor isolado parou');try {const r=await fetch(base+'/api/v1/health'); if(r.ok){ready=true;break;}}catch{} await new Promise(r=>setTimeout(r,100));}
  assert.ok(ready,'Servidor isolado iniciou');
  async function post(endpoint,payload,token){const r=await fetch(base+endpoint,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:`Bearer ${token}`}:{})},body:JSON.stringify(payload)});return {status:r.status,data:await r.json()};}
  const reg=await post('/api/v1/auth/register',{nome:'Teste',email:'falha@exemplo.invalid',senha:'SenhaTeste123'});
  assert.equal(reg.status,500);assert.equal(reg.data.sucesso,false);assert.ok(!reg.data.token);
  const login=await post('/api/v1/auth/login',{email:'admin@agrotech.com.br',senha:TEST_PASSWORD});
  assert.equal(login.status,200);
  const change=await post('/api/v1/auth/trocar-senha',{senhaAtual:TEST_PASSWORD,novaSenha:'OutraSenhaTeste123'},login.data.token);
  assert.equal(change.status,500);assert.equal(change.data.sucesso,false);
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(db)).digest('hex'),before,'Banco não deve ser alterado');
  assert.ok(!fs.readdirSync(path.join(temp,'data')).some(f=>f.startsWith('agtech_db.json.tmp.')),'Arquivos temporários removidos');
  console.log('PASS: falha de gravação não gera conta, token nem sucesso falso; arquivo temporário removido');
} finally {
  if(child && child.exitCode===null){child.kill('SIGTERM');await new Promise(resolve=>{child.once('exit',resolve);setTimeout(resolve,2000).unref();});}
  fs.rmSync(temp,{recursive:true,force:true});
}
