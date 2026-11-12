// Isolado e desativado: nunca importar como substituto da autenticação legada.
// Os dados da sessão ficam somente em memória. O backend continua validando JWT e RLS.
import { createClient } from '@supabase/supabase-js';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const jwt = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const roles = new Set(['proprietario', 'gestor', 'operador', 'contador']);

export function criarSessaoPreview({ url, publishableKey, createClientImpl = createClient, now = () => Date.now() }) {
  let base;
  try { base = new URL(url); } catch { throw new Error('CONFIG_INVALIDA'); }
  if (base.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/i.test(base.hostname) || base.port || base.username || base.password ||
      base.pathname !== '/' || base.search || base.hash || typeof publishableKey !== 'string' ||
      !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey) || typeof createClientImpl !== 'function') throw new Error('CONFIG_INVALIDA');
  const client = createClientImpl(base.origin, publishableKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  let sessao = null, membros = [], sequencia = 0, ocupado = false, saindo = 0, timer = null;
  const listeners = new Set();
  function notificar() { for (const fn of listeners) { try { fn(); } catch { /* um consumidor não bloqueia a limpeza */ } } }
  function limpar() { if (timer) clearTimeout(timer); timer = null; sessao = null; membros = []; notificar(); }
  function ativo() { if (sessao && sessao.expiraEm <= now()) void sair(); return !!sessao; }
  async function sair() {
    sequencia++; limpar();
    // SDK descarta sua sessão local; falha remota não impede apagar o estado desta camada.
    saindo++;
    try { await client.auth.signOut({ scope: 'local' }); } catch { /* não expor erro ou credenciais */ } finally { saindo--; }
  }
  async function entrar(email, senha) {
    if (ocupado || saindo) throw new Error('OPERACAO_EM_ANDAMENTO');
    if (typeof email !== 'string' || email.length > 254 || !email.trim() || typeof senha !== 'string' || !senha || senha.length > 1024)
      throw new Error('CREDENCIAIS_INVALIDAS');
    ocupado = true; const seq = ++sequencia; limpar();
    try {
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (seq !== sequencia) throw new Error('CANCELADO');
      const s = data?.session;
      if (error || !s || typeof s.access_token !== 'string' || s.access_token.length > 8192 || !jwt.test(s.access_token) ||
          !s.user || typeof s.user.id !== 'string' || !uuid.test(s.user.id) || !Number.isSafeInteger(s.expires_at) || s.expires_at * 1000 <= now())
        throw new Error('ENTRADA_INDISPONIVEL');
      const { data: rows, error: memberError } = await client.from('agrotech_tenant_members')
        .select('tenant_id,user_id,papel').eq('user_id', s.user.id).limit(101);
      if (seq !== sequencia) throw new Error('CANCELADO');
      if (memberError || !Array.isArray(rows) || rows.length > 100 || rows.some(r => !r || typeof r.tenant_id !== 'string' || !uuid.test(r.tenant_id) || r.user_id !== s.user.id || !roles.has(r.papel)) ||
          new Set(rows.map(r => r.tenant_id)).size !== rows.length || s.expires_at * 1000 <= now()) throw new Error('VINCULOS_INDISPONIVEIS');
      membros = rows.map(r => ({ tenantId: r.tenant_id, papel: r.papel }));
      sessao = { accessToken: s.access_token, expiraEm: s.expires_at * 1000 };
      const vencimento = () => {
        if (!sessao) return;
        const restante = sessao.expiraEm - now();
        if (restante <= 0) { void sair(); return; }
        timer = setTimeout(vencimento, Math.min(restante, 2147483647));
      };
      vencimento(); notificar();
      return listarFazendas();
    } catch (err) {
      if (seq === sequencia) { await sair(); }
      else { try { await client.auth.signOut({ scope: 'local' }); } catch {} }
      const code = ['CANCELADO', 'VINCULOS_INDISPONIVEIS'].includes(err?.message) ? err.message : 'ENTRADA_INDISPONIVEL';
      throw new Error(code);
    } finally { ocupado = false; }
  }
  function listarFazendas() { return ativo() ? membros.map(m => ({ ...m })) : []; }
  function selecionar(tenantId) {
    if (!ativo() || typeof tenantId !== 'string' || !membros.some(m => m.tenantId === tenantId && m.papel !== 'operador'))
      throw new Error('ACESSO_INDISPONIVEL');
    return { tenantId, accessToken: sessao.accessToken };
  }
  function inscrever(fn) { if (typeof fn !== 'function') throw new Error('REQUISICAO_INVALIDA'); listeners.add(fn); return () => listeners.delete(fn); }
  return Object.freeze({ entrar, sair, listarFazendas, selecionar, inscrever });
}
