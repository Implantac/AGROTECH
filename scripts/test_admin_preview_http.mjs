import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import handler,{createAdminPreviewHandler} from '../api/admin-preview.js';
import {createSupabaseAdminGlobal} from '../src/services/supabaseAdminGlobal.mjs';
const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url)));
const index=config.rewrites.findIndex(x=>x.source==='/api/v1/admin/preview-status');const catchall=config.rewrites.findIndex(x=>x.source==='/api/:path*');
assert.ok(index>=0 && index<catchall);assert.equal(config.rewrites[index].destination,'/api/admin-preview');
const id='20000000-0000-4000-8000-000000000001',token='header.payload.signature';let mode='ok',calls=0;
const fetchImpl=async(url,options)=>{calls++;assert.equal(options.headers.Authorization,`Bearer ${token}`);if(mode==='erro')throw new Error('erro interno confidencial');if(String(url).includes('/auth/v1/user'))return Response.json({id});return Response.json(mode==='negado'?false:true)};
const service=createSupabaseAdminGlobal({url:'https://test.supabase.co',publishableKey:'sb_publishable_test',fetchImpl});
async function serverTest(fn,test){const s=http.createServer((req,res)=>void fn(req,res));await new Promise(r=>s.listen(0,'127.0.0.1',r));try{await test(`http://127.0.0.1:${s.address().port}`)}finally{await new Promise(r=>s.close(r))}}
await serverTest(handler,async base=>{
 const prevEnv=process.env.VERCEL_ENV,prevFlag=process.env.AGROTECH_ADMIN_PREVIEW;
 try{for(const environment of ['production','development']){process.env.VERCEL_ENV=environment;process.env.AGROTECH_ADMIN_PREVIEW='1';for(const method of ['GET','POST','DELETE']){const r=await fetch(base,{method});assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');}}}
 finally{if(prevEnv===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=prevEnv;if(prevFlag===undefined)delete process.env.AGROTECH_ADMIN_PREVIEW;else process.env.AGROTECH_ADMIN_PREVIEW=prevFlag;}
});
await serverTest(createAdminPreviewHandler({enabled:true,service}),async base=>{
 const auth={Authorization:`Bearer ${token}`};let r=await fetch(base,{headers:auth});assert.equal(r.status,200);assert.deepEqual(await r.json(),{sucesso:true,autorizado:true});assert.equal(calls,2);
 r=await fetch(base,{method:'POST',headers:auth});assert.equal(r.status,405);assert.equal(calls,2);
 r=await fetch(base);assert.equal(r.status,401);r=await fetch(base+'/?user_id='+id,{headers:auth});assert.equal(r.status,400);assert.equal(calls,2);
 mode='negado';r=await fetch(base,{headers:auth});assert.equal(r.status,403);
 mode='erro';r=await fetch(base,{headers:auth});assert.equal(r.status,503);const body=await r.text();assert.ok(!body.includes('confidencial')&&!body.includes(token));
});
console.log('OK: status administrativo de prévia falha fechado, valida identidade/RPC simuladas e rejeita operação e identificador arbitrário.');
