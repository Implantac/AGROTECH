import assert from 'node:assert/strict';
import { createSupabaseIdentity } from '../src/services/supabaseIdentity.mjs';
const a = '10000000-0000-4000-8000-000000000001';
const b = '10000000-0000-4000-8000-000000000002';
const user = '20000000-0000-4000-8000-000000000001';
const args = { token: 'header.payload.signature', tenantId: a, allowedRoles: ['gestor'] };
const good = { url: 'https://example.supabase.co', publishableKey: 'sb_publishable_example' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
function mock(auth = json({id:user}), rows = json([{tenant_id:a,user_id:user,papel:'gestor'}])) {
  const calls = [];
  return { calls, fetchImpl: async (url, opts) => { calls.push([String(url), opts]); return calls.length === 1 ? auth : rows; } };
}
async function fails(client, input, code) { await assert.rejects(client.authorize(input), e => e.code === code && !e.message.includes(args.token)); }
for (const changes of [{url:'http://example.supabase.co'}, {url:'https://example.supabase.co.evil.test'}, {url:'https://evil@example.supabase.co'}, {url:'https://example.supabase.co/custom'}, {publishableKey:'sb_secret_dont-use'}])
  assert.throws(() => createSupabaseIdentity({...good,...changes}), e => e.code === 'CONFIG_INVALIDA');
let m = mock();
let client = createSupabaseIdentity({...good,fetchImpl:m.fetchImpl});
assert.deepEqual(await client.authorize(args), {userId:user,tenantId:a,role:'gestor'});
assert.equal(m.calls.length, 2);
assert.equal(m.calls[0][1].headers.Authorization, `Bearer ${args.token}`);
assert.equal(m.calls[1][1].headers.apikey, good.publishableKey);
assert.equal(m.calls[0][1].redirect, 'error');
assert.equal(new URL(m.calls[1][0]).searchParams.get('tenant_id'), `eq.${a}`);
assert.equal(new URL(m.calls[1][0]).searchParams.get('user_id'), `eq.${user}`);
await fails(client,{...args,token:'bad\r\nheader'},'NAO_AUTENTICADO');
await fails(client,{...args,tenantId:'not-a-uuid'},'REQUISICAO_INVALIDA');
await fails(client,{...args,allowedRoles:['admin']},'REQUISICAO_INVALIDA');
for (const [auth,rows,code] of [
  [json({},401),null,'NAO_AUTENTICADO'], [json({},500),null,'SERVICO_INDISPONIVEL'],
  [json({id:'invalid'}),null,'RESPOSTA_INVALIDA'], [json({id:user}),json([]),'ACESSO_NEGADO'],
  [json({id:user}),json([{tenant_id:b,user_id:user,papel:'gestor'}]),'RESPOSTA_INVALIDA'],
  [json({id:user}),json([{tenant_id:a,user_id:user,papel:'contador'}]),'ACESSO_NEGADO'],
  [json({id:user}),json([{tenant_id:a,user_id:user,papel:'gestor'},{tenant_id:a,user_id:user,papel:'gestor'}]),'RESPOSTA_INVALIDA'],
]) {
  m=mock(auth,rows); client=createSupabaseIdentity({...good,fetchImpl:m.fetchImpl}); await fails(client,args,code);
}
client=createSupabaseIdentity({...good,fetchImpl:async()=>{ throw Error('erro sensível'); }});
await fails(client,args,'SERVICO_INDISPONIVEL');
console.log('OK: identidade remota e vínculo simulado, negação por tenant e papel, falhas e configuração segura.');
