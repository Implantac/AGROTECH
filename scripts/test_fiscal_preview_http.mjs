import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import handler, {createFiscalPreviewHandler} from '../api/fiscal-preview.js';
import {createSupabaseFiscal} from '../src/services/supabaseFiscal.mjs';
const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url)));
assert.equal(config.rewrites[0].source,'/api/v1/fiscal/lancamentos');
assert.equal(config.rewrites[0].destination,'/api/fiscal-preview');
assert.equal(config.rewrites[1].source,'/api/v1/fiscal/preview-config');
assert.equal(config.rewrites[1].destination,'/api/fiscal-preview-config');
assert.equal(config.rewrites[2].source,'/api/v1/admin/preview-status');
assert.equal(config.rewrites[2].destination,'/api/admin-preview');
assert.equal(config.rewrites[3].source,'/api/:path*');
const tenant='10000000-0000-4000-8000-000000000001', user='20000000-0000-4000-8000-000000000001', id='30000000-0000-4000-8000-000000000001';
const token='header.payload.signature'; const calls=[];
const reply=data=>new Response(JSON.stringify(data),{status:200});
const fetchImpl=async (url,opts)=>{calls.push([String(url),opts]); if(String(url).includes('/auth/v1/user'))return reply({id:user});
  if(String(url).includes('tenant_members'))return reply([{tenant_id:tenant,user_id:user,papel:'contador'}]);
  const paginada=new URL(url).searchParams.has('or');
  return reply([{id,tenant_id:tenant,created_by:user,data_lancamento:paginada?'2026-01-30':'2026-01-31',descricao:'Exemplo',tipo:'receita',valor_centavos:123,created_at:'2026-01-31T00:00:00Z'}]);};
const service=createSupabaseFiscal({url:'https://example.supabase.co',publishableKey:'sb_publishable_example',fetchImpl});
async function withServer(fn, run) {const server=http.createServer((req,res)=>void fn(req,res)); await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {await run(`http://127.0.0.1:${server.address().port}`);} finally {await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}}
const request=(base,path,opts={})=>fetch(base+path,{...opts,redirect:'manual'});
await withServer(handler,async base=>{
 for(const method of ['GET','POST','DELETE']) {const r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant,{method}); assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');}
 const previousEnv=process.env.VERCEL_ENV, previousFlag=process.env.AGROTECH_FISCAL_PREVIEW;
 try {
  process.env.VERCEL_ENV='production'; process.env.AGROTECH_FISCAL_PREVIEW='1';
  const r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant); assert.equal(r.status,503);
 } finally {
  if(previousEnv===undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV=previousEnv;
  if(previousFlag===undefined) delete process.env.AGROTECH_FISCAL_PREVIEW; else process.env.AGROTECH_FISCAL_PREVIEW=previousFlag;
 }
});
await withServer(createFiscalPreviewHandler({enabled:true,service}),async base=>{
 let r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant,{headers:{Authorization:`Bearer ${token}`}});
 assert.equal(r.status,200); assert.equal(r.headers.get('cache-control'),'no-store'); assert.equal((await r.json()).lancamentos.length,1); assert.equal(calls.length,3);
 r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant,{method:'POST',headers:{Authorization:`Bearer ${token}`}}); assert.equal(r.status,405); assert.equal(calls.length,3);
 r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant); assert.equal(r.status,401);
 r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant+'&tenant_id='+tenant,{headers:{Authorization:`Bearer ${token}`}}); assert.equal(r.status,400);
 r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id=invalid',{headers:{Authorization:`Bearer ${token}`}}); assert.equal(r.status,400); assert.equal(calls.length,3);
 for (const q of ['&cursor_data=2026-01-31','&cursor_id='+id,'&cursor_data=2026-01-31&cursor_data=2026-01-31&cursor_id='+id,'&cursor_data=2026-02-30&cursor_id='+id]) {
  r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant+q,{headers:{Authorization:`Bearer ${token}`}}); assert.equal(r.status,400); assert.equal(calls.length,3);
 }
 r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant+'&cursor_data=2026-01-31&cursor_id='+id,{headers:{Authorization:`Bearer ${token}`}});
 assert.equal(r.status,200); assert.equal(calls.length,6);
 assert.equal(new URL(calls[5][0]).searchParams.get('or'),`(data_lancamento.lt.2026-01-31,and(data_lancamento.eq.2026-01-31,id.lt.${id}))`);
});
await withServer(createFiscalPreviewHandler({enabled:true,service:{listar:async()=>{throw Error('segredo interno')}}}),async base=>{
 const r=await request(base,'/api/v1/fiscal/lancamentos?tenant_id='+tenant,{headers:{Authorization:`Bearer ${token}`}});
 assert.equal(r.status,503); const text=await r.text(); assert.ok(!text.includes('segredo interno')); assert.ok(!text.includes(token));
});
console.log('OK: rota HTTP desativada por padrão, GET simulado com identidade e RLS, POST bloqueado e erros sanitizados.');
