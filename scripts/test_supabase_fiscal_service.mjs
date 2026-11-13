import assert from 'node:assert/strict';
import { createSupabaseFiscal } from '../src/services/supabaseFiscal.mjs';
const a='10000000-0000-4000-8000-000000000001', b='10000000-0000-4000-8000-000000000002';
const uid='20000000-0000-4000-8000-000000000001', id='30000000-0000-4000-8000-000000000001';
const token='header.payload.signature', input={data_lancamento:'2026-01-31',descricao:'Venda',tipo:'receita',valor_centavos:123};
const row={id,tenant_id:a,created_by:uid,...input,created_at:'2026-01-31T12:00:00Z'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status});
function fixture({role='gestor',members=true,resp=json([row]),fail=false}={}) {
  const calls=[];
  const fetchImpl=async (url,options)=>{ calls.push([String(url),options]); if(fail) throw Error('dados privados');
    if(calls.length===1) return json({id:uid});
    if(calls.length===2) return json(members?[{user_id:uid,tenant_id:a,papel:role}]:[]);
    return resp; };
  return {calls,service:createSupabaseFiscal({url:'https://example.supabase.co',publishableKey:'sb_publishable_example',fetchImpl})};
}
const rejects=(p,code)=>assert.rejects(p,e=>e.code===code&&!e.message.includes(token));
let f=fixture();
assert.deepEqual(await f.service.criar({token,tenantId:a,lancamento:input}),row);
assert.equal(f.calls.length,3); assert.equal(f.calls[2][1].method,'POST');
assert.equal(f.calls[2][1].headers.Authorization,`Bearer ${token}`);
assert.deepEqual(JSON.parse(f.calls[2][1].body),{tenant_id:a,...input});
f=fixture({role:'contador'}); assert.deepEqual(await f.service.listar({token,tenantId:a}),{lancamentos:[row],haMais:false});
assert.equal(new URL(f.calls[2][0]).searchParams.get('tenant_id'),`eq.${a}`);
f=fixture({role:'contador'}); await rejects(f.service.criar({token,tenantId:a,lancamento:input}),'ACESSO_NEGADO'); assert.equal(f.calls.length,2);
f=fixture({role:'operador'}); await rejects(f.service.listar({token,tenantId:a}),'ACESSO_NEGADO');
f=fixture({members:false}); await rejects(f.service.listar({token,tenantId:a}),'ACESSO_NEGADO');
for (const partial of [{data_lancamento:'2026-02-30'},{descricao:'  '},{valor_centavos:0},{valor_centavos:1.5},{valor_centavos:Number.MAX_SAFE_INTEGER+1},{tipo:'outra'},{tenant_id:b},{created_by:uid}]) {
  f=fixture(); await rejects(f.service.criar({token,tenantId:a,lancamento:{...input,...partial}}),'REQUISICAO_INVALIDA'); assert.equal(f.calls.length,0);
}
f=fixture({resp:json([{...row,tenant_id:b}])}); await rejects(f.service.listar({token,tenantId:a}),'RESPOSTA_INVALIDA');
f=fixture({resp:json([{...row,created_by:id}])}); await rejects(f.service.criar({token,tenantId:a,lancamento:input}),'RESPOSTA_INVALIDA');
f=fixture({resp:json({},403)}); await rejects(f.service.criar({token,tenantId:a,lancamento:input}),'ACESSO_NEGADO');
f=fixture({resp:json({},500)}); await rejects(f.service.criar({token,tenantId:a,lancamento:input}),'SERVICO_INDISPONIVEL');
f=fixture({fail:true}); await rejects(f.service.listar({token,tenantId:a}),'SERVICO_INDISPONIVEL');
const paginas=Array.from({length:101},(_,i)=>({...row,id:`30000000-0000-4000-8000-${String(999-i).padStart(12,'0')}`}));
f=fixture({resp:json(paginas)});
const primeira=await f.service.listar({token,tenantId:a});
assert.equal(primeira.haMais,true); assert.deepEqual(primeira.proximoCursor,{data:input.data_lancamento,id:paginas[99].id});
f=fixture({resp:json([paginas[100]])}); await f.service.listar({token,tenantId:a,cursor:primeira.proximoCursor});
const params=new URL(f.calls[2][0]).searchParams;
assert.equal(params.get('tenant_id'),`eq.${a}`);
assert.equal(params.get('or'),`(data_lancamento.lt.2026-01-31,and(data_lancamento.eq.2026-01-31,id.lt.${paginas[99].id}))`);
for (const resp of [[row,row],[paginas[1],paginas[0]]]) {
 f=fixture({resp:json(resp)}); await rejects(f.service.listar({token,tenantId:a}),'RESPOSTA_INVALIDA');
}
f=fixture({resp:json([paginas[99]])}); await rejects(f.service.listar({token,tenantId:a,cursor:primeira.proximoCursor}),'RESPOSTA_INVALIDA');
for (const cursor of [null, {}, {data:'2026-02-30',id}, {data:'2026-01-31',id:'x),tenant_id.neq.'}, {data:'2026-01-31',id,tenant:b}]) {
  f=fixture(); await rejects(f.service.listar({token,tenantId:a,cursor}),'REQUISICAO_INVALIDA'); assert.equal(f.calls.length,0);
}
console.log('OK: serviço fiscal simulado valida entradas, identidade, papel, tenant, cursor, resposta e falhas.');
