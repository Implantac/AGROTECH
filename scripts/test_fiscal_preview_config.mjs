import assert from 'node:assert/strict';
import http from 'node:http';
import handler,{createConfigPreviewHandler} from '../api/fiscal-preview-config.js';
async function testar(fn,callback) {const server=http.createServer((req,res)=>void fn(req,res));await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await callback(`http://127.0.0.1:${server.address().port}`)}finally{await new Promise(r=>server.close(r))}}
await testar(handler,async base=>{
 const env=process.env.VERCEL_ENV,flag=process.env.AGROTECH_FISCAL_PREVIEW;
 try {for(const mode of ['production','development']) {process.env.VERCEL_ENV=mode;process.env.AGROTECH_FISCAL_PREVIEW='1'; const r=await fetch(base);assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');}}
 finally {if(env===undefined) delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=env;if(flag===undefined)delete process.env.AGROTECH_FISCAL_PREVIEW;else process.env.AGROTECH_FISCAL_PREVIEW=flag;}
});
await testar(createConfigPreviewHandler({enabled:true,url:'https://test.supabase.co',publishableKey:'sb_publishable_example'}),async base=>{
 let r=await fetch(base);assert.equal(r.status,200);assert.deepEqual(await r.json(),{sucesso:true,url:'https://test.supabase.co',publishableKey:'sb_publishable_example'});r=await fetch(base,{method:'POST'});assert.equal(r.status,405);
});
for(const cfg of [{url:'http://test.supabase.co',publishableKey:'sb_publishable_example'},{url:'https://test.supabase.co',publishableKey:'sb_secret_not_public'}])
 await testar(createConfigPreviewHandler({enabled:true,...cfg}),async base=>{const r=await fetch(base);assert.equal(r.status,503);assert.ok(!(await r.text()).includes(cfg.publishableKey));});
console.log('OK: configuração fiscal limitada a preview, chave publicável e falha fechada.');
