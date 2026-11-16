import { lerJsonLimitado } from './respostaJsonLimitada.mjs';
// Preparação isolada para autenticação Supabase; ainda não conectada às rotas.
// Não aceita service_role nem confia em JWT decodificado sem validação remota.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLES = new Set(['proprietario', 'gestor', 'operador', 'contador']);
export class IdentityError extends Error {
  constructor(code) { super(code); this.name = 'IdentityError'; this.code = code; }
}

export function createSupabaseIdentity({ url, publishableKey, fetchImpl = globalThis.fetch }) {
  let base;
  try { base = new URL(url); } catch { throw new IdentityError('CONFIG_INVALIDA'); }
  if (base.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/i.test(base.hostname) ||
      base.port || base.username || base.password || base.pathname !== '/' || base.search || base.hash ||
      typeof publishableKey !== 'string' || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey) ||
      typeof fetchImpl !== 'function') throw new IdentityError('CONFIG_INVALIDA');

  async function request(path, token) {
    let response;
    try {
      response = await fetchImpl(new URL(path, base), {
        method: 'GET', headers: { apikey: publishableKey, Authorization: `Bearer ${token}`, Accept: 'application/json' },
        redirect: 'error', signal: AbortSignal.timeout(5000),
      });
    } catch { throw new IdentityError('SERVICO_INDISPONIVEL'); }
    if (response.status === 401 || response.status === 403) throw new IdentityError('NAO_AUTENTICADO');
    if (!response.ok) throw new IdentityError('SERVICO_INDISPONIVEL');
    try { return await lerJsonLimitado(response, 256 * 1024); } catch { throw new IdentityError('RESPOSTA_INVALIDA'); }
  }

  async function authorize({ token, tenantId, allowedRoles }) {
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) || token.length > 8192)
      throw new IdentityError('NAO_AUTENTICADO');
    if (typeof tenantId !== 'string' || !UUID.test(tenantId) || !Array.isArray(allowedRoles) ||
        !allowedRoles.length || allowedRoles.some(role => !ROLES.has(role))) throw new IdentityError('REQUISICAO_INVALIDA');
    const user = await request('/auth/v1/user', token);
    if (!user || typeof user.id !== 'string' || !UUID.test(user.id)) throw new IdentityError('RESPOSTA_INVALIDA');
    const query = new URLSearchParams({ select: 'tenant_id,user_id,papel', tenant_id: `eq.${tenantId}`, user_id: `eq.${user.id}` });
    const rows = await request(`/rest/v1/agrotech_tenant_members?${query}`, token);
    if (!Array.isArray(rows) || rows.length > 1 || rows.some(row => !row || row.tenant_id !== tenantId || row.user_id !== user.id || !ROLES.has(row.papel)))
      throw new IdentityError('RESPOSTA_INVALIDA');
    if (rows.length === 0 || !allowedRoles.includes(rows[0].papel)) throw new IdentityError('ACESSO_NEGADO');
    return { userId: user.id, tenantId, role: rows[0].papel };
  }
  return Object.freeze({ authorize });
}
