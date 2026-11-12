// Apenas leitura. Exige dois usuários, dois tenants e dois lançamentos sintéticos já provisionados.
// Nunca grava ou imprime credenciais. Não configura nem cria contas ou vínculos.
import { pathToFileURL } from 'node:url';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const jwt = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
export async function validarIsolamento({url, key, tokenA, tokenB, tenantA, tenantB, registroA, registroB, fetchImpl=globalThis.fetch}) {
  let base; try { base=new URL(url); } catch { throw new Error('CONFIG_INVALIDA'); }
  if(base.protocol!=='https:' || !/^[a-z0-9]+\.supabase\.co$/i.test(base.hostname) || base.port || base.username || base.password || base.pathname!=='/' || base.search || base.hash ||
     typeof key!=='string' || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) ||
     [tokenA,tokenB].some(t=>typeof t!=='string' || t.length>8192 || !jwt.test(t)) || tokenA===tokenB ||
     [tenantA,tenantB,registroA,registroB].some(v=>typeof v!=='string' || !uuid.test(v)) || tenantA===tenantB || registroA===registroB || typeof fetchImpl!=='function') throw new Error('CONFIG_INVALIDA');
  async function get(path, token) {
    let response;
    try { response=await fetchImpl(new URL(path,base),{headers:{apikey:key,Authorization:`Bearer ${token}`,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(10000)}); }
    catch { throw new Error('SERVICO_INDISPONIVEL'); }
    if (!response.ok) throw new Error('RESPOSTA_HTTP_NAO_ESPERADA');
    try { return await response.json(); } catch { throw new Error('RESPOSTA_INVALIDA'); }
  }
  const users=await Promise.all([get('/auth/v1/user',tokenA),get('/auth/v1/user',tokenB)]);
  if(users.some(u=>!u || typeof u.id!=='string' || !uuid.test(u.id)) || users[0].id===users[1].id) throw new Error('USUARIOS_INVALIDOS');
  async function checar(token, id, tenant, registro, visivel) {
    const q = new URLSearchParams({select:'id,tenant_id',id:`eq.${registro}`,tenant_id:`eq.${tenant}`,limit:'2'});
    const rows = await get(`/rest/v1/agrotech_lcdpr_lancamentos?${q}`,token);
    if (!Array.isArray(rows) || (visivel ? rows.length!==1 || rows[0]?.id!==registro || rows[0]?.tenant_id!==tenant : rows.length!==0)) throw new Error('ISOLAMENTO_NAO_COMPROVADO');
    const membersQ=new URLSearchParams({select:'tenant_id,user_id,papel',tenant_id:`eq.${tenant}`,user_id:`eq.${id}`,limit:'2'});
    const members=await get(`/rest/v1/agrotech_tenant_members?${membersQ}`,token);
    if(!Array.isArray(members) || (visivel ? members.length!==1 || members[0]?.tenant_id!==tenant || members[0]?.user_id!==id || !['proprietario','gestor','contador'].includes(members[0]?.papel) : members.length!==0)) throw new Error('VINCULO_NAO_COMPROVADO');
  }
  await checar(tokenA,users[0].id,tenantA,registroA,true);
  await checar(tokenB,users[1].id,tenantB,registroB,true);
  await checar(tokenA,users[1].id,tenantB,registroB,false);
  await checar(tokenB,users[0].id,tenantA,registroA,false);
  return true;
}
async function main() {
  const env=process.env;
  if(env.SUPABASE_TESTE_CONFIRMACAO!=='SOMENTE_DADOS_SINTETICOS') throw new Error('Confirme o uso exclusivo de dados sintéticos.');
  await validarIsolamento({url:env.SUPABASE_TESTE_URL,key:env.SUPABASE_TESTE_PUBLIC_KEY,tokenA:env.SUPABASE_TESTE_TOKEN_A,tokenB:env.SUPABASE_TESTE_TOKEN_B,tenantA:env.SUPABASE_TESTE_TENANT_A,tenantB:env.SUPABASE_TESTE_TENANT_B,registroA:env.SUPABASE_TESTE_REGISTRO_A,registroB:env.SUPABASE_TESTE_REGISTRO_B});
  console.log('OK: Auth e leitura fiscal com dois usuários e isolamento cruzado observados. Este teste é somente leitura e não cobre todas as rotas ou permissões.');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) main().catch(err=>{console.error(`Validação não concluída: ${err.message}`);process.exitCode=1;});
