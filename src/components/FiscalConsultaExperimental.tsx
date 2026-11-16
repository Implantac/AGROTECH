import React, { useEffect, useRef, useState } from 'react';
import { lerJsonLimitado } from '../services/respostaJsonLimitada.mjs';

// Sessão deve vir futuramente do Supabase Auth; nunca reutilizar o JWT legado.
export type SessaoFiscalPreview = { accessToken: string; tenantId: string };
type Lancamento = { id: string; data_lancamento: string; descricao: string; tipo: 'receita' | 'despesa'; valor_centavos: number };
type Cursor = { data: string; id: string };
type Resultado = { token: string; tenantId: string; linhas: Lancamento[]; haMais: boolean; proximoCursor?: Cursor };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function FiscalConsultaExperimental({ sessao }: { sessao: SessaoFiscalPreview | null }) {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const request = useRef<AbortController | null>(null);
  const tenantId = sessao?.tenantId;
  const accessToken = sessao?.accessToken;
  useEffect(() => {
    request.current?.abort(); request.current = null;
    setResultado(null); setErro(''); setCarregando(false);
    return () => { request.current?.abort(); request.current = null; };
  }, [tenantId, accessToken]);
  const visivel = resultado && resultado.tenantId === tenantId && resultado.token === accessToken ? resultado : null;

  async function consultar(cursor?: Cursor) {
    if (!tenantId || !uuid.test(tenantId) || !accessToken || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(accessToken) || accessToken.length > 8192) {
      setErro('Sessão Supabase ou fazenda selecionada indisponível.'); return;
    }
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    let expirou = false;
    const timer = setTimeout(() => { expirou = true; controller.abort(); }, 10000);
    setResultado(null); setErro(''); setCarregando(true);
    try {
      const query = new URLSearchParams({ tenant_id: tenantId });
      if (cursor) { query.set('cursor_data', cursor.data); query.set('cursor_id', cursor.id); }
      const response = await fetch(`/api/v1/fiscal/lancamentos?${query}`, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
        cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal: controller.signal,
      });
      if (!response.ok) throw new Error('indisponivel');
      const data: unknown = await lerJsonLimitado(response, 512 * 1024);
      if (!data || typeof data !== 'object') throw new Error('invalid');
      const payload = data as { sucesso?: unknown; lancamentos?: unknown; haMais?: unknown; proximoCursor?: unknown };
      if (payload.sucesso !== true || typeof payload.haMais !== 'boolean' || !Array.isArray(payload.lancamentos) || payload.lancamentos.length > 100 ||
          !payload.lancamentos.every((item: unknown) => {
            if (!item || typeof item !== 'object') return false;
            const x = item as Record<string, unknown>;
            return typeof x.id === 'string' && uuid.test(x.id) && typeof x.data_lancamento === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.data_lancamento) &&
              typeof x.descricao === 'string' && x.descricao.trim().length > 0 && x.descricao.length <= 500 &&
              (x.tipo === 'receita' || x.tipo === 'despesa') && Number.isSafeInteger(x.valor_centavos) && Number(x.valor_centavos) > 0 && x.tenant_id === tenantId;
          })) throw new Error('invalid');
      let proximoCursor: Cursor | undefined;
      if (payload.haMais) {
        const c = payload.proximoCursor as Record<string, unknown> | null;
        const ultimo = payload.lancamentos[payload.lancamentos.length - 1] as Lancamento | undefined;
        if (payload.lancamentos.length !== 100 || !ultimo || !c || typeof c !== 'object' || c.id !== ultimo.id || c.data !== ultimo.data_lancamento) throw new Error('invalid');
        proximoCursor = { data: ultimo.data_lancamento, id: ultimo.id };
      } else if (payload.proximoCursor !== undefined) throw new Error('invalid');
      if (!controller.signal.aborted) setResultado({token:accessToken,tenantId,linhas:payload.lancamentos as Lancamento[],haMais:payload.haMais,proximoCursor});
    } catch {
      if (request.current === controller && (!controller.signal.aborted || expirou)) {
        setErro(expirou ? 'A consulta demorou mais que o esperado. Tente novamente.' : 'Não foi possível consultar os lançamentos. Confira sua sessão e tente novamente.');
      }
    } finally {
      clearTimeout(timer);
      if (request.current === controller) {
        request.current = null;
        setCarregando(false);
      }
    }
  }
  return <section aria-labelledby="fiscal-preview-title" className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-3">
    <h3 id="fiscal-preview-title" className="font-semibold">Consulta fiscal experimental</h3>
    <p className="text-sm">Somente leitura e testes. Os resultados não são integrados à demonstração nem representam LCDPR validado.</p>
    {!sessao && <p role="status" className="text-sm">Sessão Supabase não conectada. Consulta indisponível.</p>}
    <button type="button" onClick={() => void consultar()} disabled={!sessao || carregando} className="rounded bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
      {carregando ? 'Consultando…' : 'Consultar lançamentos'}
    </button>
    {erro && <p role="alert" className="text-sm text-red-800">{erro}</p>}
    {visivel && <div role="status" className="space-y-2 text-sm">
      {visivel.linhas.length === 0 ? <p>Nenhum lançamento encontrado.</p> : <ul className="space-y-1">{visivel.linhas.map(item =>
        <li key={item.id}>{item.data_lancamento} · {item.descricao} · {item.tipo} · {(item.valor_centavos / 100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</li>)}</ul>}
      {visivel.haMais && visivel.proximoCursor && <button type="button" disabled={carregando} onClick={() => void consultar(visivel.proximoCursor)} className="rounded border border-blue-700 px-3 py-2 text-blue-900 disabled:opacity-50">Próxima página</button>}
      <p>Consulta experimental: alterações simultâneas podem modificar os resultados entre páginas.</p>
    </div>}
  </section>;
}
