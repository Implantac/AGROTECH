import assert from 'node:assert/strict';
import http from 'node:http';
import fiscal from '../api/fiscal-preview.js';
import fiscalConfig from '../api/fiscal-preview-config.js';
import admin from '../api/admin-preview.js';
const handlers=[{name:'fiscal',handler:fiscal,flag:'AGROTECH_FISCAL_PREVIEW',enabledStatus:401},{name:'config',handler:fiscalConfig,flag:'AGROTECH_FISCAL_PREVIEW',enabledStatus:200},{name:'admin',handler:admin,flag:'AGROTECH_ADMIN_PREVIEW',enabledStatus:401}];
const variables=['VERCEL_ENV','AGROTECH_FISCAL_PREVIEW','AGROTECH_ADMIN_PREVIEW','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY'];
const original=Object.fromEntries(variables.map(k=>[k,process.env[k]]));
try {
 process.env.SUPABASE_URL='https://test.supabase.co';process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';
 for(const item of handlers){
  const server=http.createServer((req,res)=>void item.handler(req,res));await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
   const base=`http://127.0.0.1:${server.address().port}`;
   for(const environment of ['production','development','preview']){
    process.env.VERCEL_ENV=environment;
    for(const flag of [undefined,'0','true','1']){
     if(flag===undefined)delete process.env[item.flag];else process.env[item.flag]=flag;
     const r=await fetch(base);const expected=environment==='preview' && flag==='1'?item.enabledStatus:503;
     assert.equal(r.status,expected,`${item.name} ${environment} ${flag}`);assert.equal(r.headers.get('cache-control'),'no-store');
    }
   }
   delete process.env.VERCEL_ENV;process.env[item.flag]='1';assert.equal((await fetch(base)).status,503);
  }finally{await new Promise(resolve=>server.close(resolve));}
 }
 console.log('OK: matriz de ambiente e flags falha fechada nas três rotas experimentais.');
} finally {for(const key of variables){if(original[key]===undefined)delete process.env[key];else process.env[key]=original[key];}}
