import { lerJsonLimitado } from './respostaJsonLimitada.mjs';
// Camada preparatória; integrada somente a rota de prévia desativada por padrão.
// O token do próprio usuário é usado no PostgREST para manter a RLS ativa.
import { createSupabaseIdentity, IdentityError } from './supabaseIdentity.mjs';
const READ_ROLES = ['proprietario', 'gestor', 'contador'];
const WRITE_ROLES = ['proprietario', 'gestor'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fields = 'id,tenant_id,created_by,data_lancamento,descricao,tipo,valor_centavos,created_at';

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === value;
}
function validInput(data) {
  return data && typeof data === 'object' && !Array.isArray(data) &&
    Object.keys(data).every(k => ['data_lancamento', 'descricao', 'tipo', 'valor_centavos'].includes(k)) &&
    validDate(data.data_lancamento) && typeof data.descricao === 'string' &&
    data.descricao.trim().length > 0 && data.descricao.trim().length <= 500 &&
    ['receita','despesa'].includes(data.tipo) && Number.isSafeInteger(data.valor_centavos) && data.valor_centavos > 0;
}
function validRow(row, tenantId) {
  return row && row.tenant_id === tenantId && typeof row.id === 'string' && UUID.test(row.id) &&
    typeof row.created_by === 'string' && UUID.test(row.created_by) && validDate(row.data_lancamento) &&
    typeof row.descricao === 'string' && row.descricao.trim().length > 0 && row.descricao.trim().length <= 500 &&
    ['receita','despesa'].includes(row.tipo) && Number.isSafeInteger(row.valor_centavos) && row.valor_centavos > 0 &&
    typeof row.created_at === 'string' && !Number.isNaN(Date.parse(row.created_at));
}

export function createSupabaseFiscal({ url, publishableKey, fetchImpl = globalThis.fetch }) {
  // A configuração é validada pelo componente de identidade antes de qualquer chamada.
  const identity = createSupabaseIdentity({url, publishableKey, fetchImpl});
  const base = new URL(url);
  async function send({ token, method, query, body }) {
    let response;
    try {
      response = await fetchImpl(new URL(`/rest/v1/agrotech_lcdpr_lancamentos?${query}`, base), {
        method, headers: { apikey:publishableKey, Authorization:`Bearer ${token}`, Accept:'application/json',
          ...(body ? {'Content-Type':'application/json', Prefer:'return=representation'} : {}) },
        ...(body ? {body:JSON.stringify(body)} : {}), redirect:'error', signal:AbortSignal.timeout(5000),
      });
    } catch { throw new IdentityError('SERVICO_INDISPONIVEL'); }
    if (response.status === 401) throw new IdentityError('NAO_AUTENTICADO');
    if (response.status === 403) throw new IdentityError('ACESSO_NEGADO');
    if (!response.ok) throw new IdentityError('SERVICO_INDISPONIVEL');
    try { return await lerJsonLimitado(response, 512 * 1024); } catch { throw new IdentityError('RESPOSTA_INVALIDA'); }
  }
  async function listar({token, tenantId, cursor}) {
    // Cursor é somente uma posição, nunca uma autorização; validar antes de montar o filtro PostgREST.
    if (cursor !== undefined && (!cursor || typeof cursor !== 'object' || Array.isArray(cursor) ||
      Object.keys(cursor).sort().join(',') !== 'data,id' || !validDate(cursor.data) ||
      typeof cursor.id !== 'string' || !UUID.test(cursor.id))) throw new IdentityError('REQUISICAO_INVALIDA');
    await identity.authorize({token,tenantId,allowedRoles:READ_ROLES});
    const query = new URLSearchParams({select:fields,tenant_id:`eq.${tenantId}`,order:'data_lancamento.desc,id.desc',limit:'101'});
    if (cursor) query.set('or', `(data_lancamento.lt.${cursor.data},and(data_lancamento.eq.${cursor.data},id.lt.${cursor.id}))`);
    const rows = await send({token,method:'GET',query});
    if (!Array.isArray(rows) || rows.length > 101 || rows.some(row=>!validRow(row,tenantId))) throw new IdentityError('RESPOSTA_INVALIDA');
    // Recusar duplicatas, ordem divergente e registros fora do cursor: não tratar
    // uma resposta inconsistente como uma página completa ou confiável.
    const menorQue = (row, prev) => row.data_lancamento < prev.data ||
      (row.data_lancamento === prev.data && row.id.toLowerCase() < prev.id.toLowerCase());
    let anterior = cursor;
    for (const row of rows) {
      if (anterior && !menorQue(row, anterior)) throw new IdentityError('RESPOSTA_INVALIDA');
      anterior = {data:row.data_lancamento,id:row.id};
    }
    const lancamentos = rows.slice(0,100), haMais = rows.length > 100;
    // A paginação não é um snapshot: alterações simultâneas podem mudar os resultados.
    return {lancamentos, haMais, ...(haMais ? {proximoCursor:{data:lancamentos[99].data_lancamento,id:lancamentos[99].id}} : {})};
  }
  async function criar({token,tenantId,lancamento}) {
    if (!validInput(lancamento)) throw new IdentityError('REQUISICAO_INVALIDA');
    const identityData = await identity.authorize({token,tenantId,allowedRoles:WRITE_ROLES});
    const body = {tenant_id:tenantId,data_lancamento:lancamento.data_lancamento,descricao:lancamento.descricao.trim(),
      tipo:lancamento.tipo,valor_centavos:lancamento.valor_centavos};
    const rows = await send({token,method:'POST',query:new URLSearchParams({select:fields}),body});
    if (!Array.isArray(rows) || rows.length !== 1 || !validRow(rows[0],tenantId) || rows[0].created_by !== identityData.userId ||
        rows[0].data_lancamento !== body.data_lancamento || rows[0].descricao !== body.descricao ||
        rows[0].tipo !== body.tipo || rows[0].valor_centavos !== body.valor_centavos) throw new IdentityError('RESPOSTA_INVALIDA');
    return rows[0];
  }
  return Object.freeze({listar,criar});
}
