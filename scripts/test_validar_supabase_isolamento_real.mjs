import assert from 'node:assert/strict';
import { validarIsolamento } from './validar_supabase_isolamento_real.mjs';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002',ra='30000000-0000-4000-8000-000000000001',rb='30000000-0000-4000-8000-000000000002',ua='20000000-0000-4000-8000-000000000001',ub='20000000-0000-4000-8000-000000000002';
let leak=false, leakMember=false, same=false, called=0;
async function fetchImpl(url,opts) {
 called++; const t=opts.headers.Authorization.endsWith('tokenA.sig')?'a':'b', u=t==='a'?ua:ub;
 if(url.pathname==='/auth/v1/user') return {ok:true,json:async()=>({id:same?ua:u})};
 const own=url.searchParams.get('tenant_id')===`eq.${t==='a'?a:b}`;
 let rows=[];
 if(url.pathname.includes('lancamentos')) { const tenant=url.searchParams.get('tenant_id').slice(3),id=url.searchParams.get('id').slice(3); if(own||leak) rows=[{id,tenant_id:tenant}]; }
 else if(own||leak||leakMember) rows=[{tenant_id:url.searchParams.get('tenant_id').slice(3),user_id:url.searchParams.get('user_id').slice(3),papel:'gestor'}];
 return {ok:true,json:async()=>rows};
}
const cfg={url:'https://demo.supabase.co',key:'sb_publishable_test',tokenA:'header.tokenA.sig',tokenB:'header.tokenB.sig',tenantA:a,tenantB:b,registroA:ra,registroB:rb,fetchImpl};
assert.equal(await validarIsolamento(cfg),true);assert.equal(called,10);
leak=true;await assert.rejects(validarIsolamento(cfg),/ISOLAMENTO_NAO_COMPROVADO/);leak=false;leakMember=true;await assert.rejects(validarIsolamento(cfg),/VINCULO_NAO_COMPROVADO/);leakMember=false;same=true;await assert.rejects(validarIsolamento(cfg),/USUARIOS_INVALIDOS/);same=false;
await assert.rejects(validarIsolamento({...cfg,url:'https://evil.test'}),/CONFIG_INVALIDA/);
await assert.rejects(validarIsolamento({...cfg,tokenB:cfg.tokenA}),/CONFIG_INVALIDA/);
await assert.rejects(validarIsolamento({...cfg,key:'sb_secret_test'}),/CONFIG_INVALIDA/);
console.log('OK: validador de isolamento em modo simulado; vazamentos e configuração inválida são rejeitados.');
