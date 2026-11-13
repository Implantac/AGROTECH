import assert from 'node:assert/strict';
import {createSupabaseAdminGlobal} from '../src/services/supabaseAdminGlobal.mjs';
const id='20000000-0000-4000-8000-000000000001',token='header.payload.signature',calls=[];
let mode='ok';
const fetchImpl=async (url,opts)=>{calls.push({url:String(url),opts});if(mode==='network')throw Error('interno');if(mode==='unauth')return new Response('{}',{status:401});
 if(String(url).includes('/auth/v1/user'))return new Response(JSON.stringify({id:mode==='baduser'?'invalid':id}));
 return new Response(JSON.stringify(mode==='denied'?false:mode==='badresponse'?{ativo:true}:true));};
const service=createSupabaseAdminGlobal({url:'https://test.supabase.co',publishableKey:'sb_publishable_test',fetchImpl});
assert.deepEqual(await service.verificar(token),{userId:id});assert.equal(calls.length,2);assert.equal(calls[0].opts.headers.Authorization,`Bearer ${token}`);assert.equal(calls[1].opts.headers.Authorization,`Bearer ${token}`);assert.equal(calls[1].opts.method,'POST');assert.equal(calls[1].opts.body,'{}');
async function reject(expected){await assert.rejects(service.verificar(token),e=>e.code===expected)}
mode='denied';await reject('ACESSO_NEGADO');mode='badresponse';await reject('RESPOSTA_INVALIDA');mode='baduser';await reject('RESPOSTA_INVALIDA');mode='unauth';await reject('NAO_AUTENTICADO');mode='network';await reject('SERVICO_INDISPONIVEL');
const count=calls.length;await assert.rejects(service.verificar('invalid'),e=>e.code==='NAO_AUTENTICADO');assert.equal(calls.length,count);
assert.throws(()=>createSupabaseAdminGlobal({url:'https://test.supabase.co',publishableKey:'sb_secret_test',fetchImpl}),e=>e.code==='CONFIG_INVALIDA');
console.log('OK: identidade e RPC de administrador global simuladas; acesso negado e erros tratados.');
