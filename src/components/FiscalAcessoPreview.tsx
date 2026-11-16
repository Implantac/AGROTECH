import React, { useEffect, useState } from 'react';
import { FiscalAcessoExperimental, type GerenciadorSessaoFiscal } from './FiscalAcessoExperimental';
import { criarSessaoPreview } from '../services/supabaseSessaoPreview.mjs';
import { lerJsonLimitado } from '../services/respostaJsonLimitada.mjs';

// Montado apenas com flag de build; a configuração depende de guarda server-side.
export function FiscalAcessoPreview() {
  const [gerenciador, setGerenciador] = useState<GerenciadorSessaoFiscal | null>(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let ativo = true, expirou = false;
    const timer = setTimeout(() => { expirou = true; controller.abort(); }, 10000);
    async function carregar() {
      try {
        const r = await fetch('/api/v1/fiscal/preview-config', {cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
        if (!r.ok) throw new Error('indisponivel');
        const dados: unknown = await lerJsonLimitado(r, 16 * 1024);
        if (!dados || typeof dados !== 'object') throw new Error('invalido');
        const cfg = dados as { sucesso?: unknown; url?: unknown; publishableKey?: unknown };
        if (cfg.sucesso !== true || typeof cfg.url !== 'string' || typeof cfg.publishableKey !== 'string') throw new Error('invalido');
        const manager = criarSessaoPreview({url:cfg.url,publishableKey:cfg.publishableKey}) as GerenciadorSessaoFiscal;
        if (ativo && !controller.signal.aborted) setGerenciador(manager);
      } catch { if (ativo && (!controller.signal.aborted || expirou)) setErro(true); }
      finally { clearTimeout(timer); }
    }
    void carregar();
    return () => { ativo = false; clearTimeout(timer); controller.abort(); };
  }, [tentativa]);
  if (erro) return <div className="rounded border border-amber-300 p-4 text-sm space-y-3">
    <p role="status">Acesso fiscal experimental indisponível nesta prévia. Nenhuma sessão foi iniciada.</p>
    <button type="button" onClick={() => { setErro(false); setTentativa(n => n + 1); }} className="min-h-[44px] rounded border border-amber-800 px-3 font-semibold text-amber-950 hover:bg-amber-50">Tentar novamente</button>
  </div>;
  if (!gerenciador) return <p role="status" className="text-sm">Verificando disponibilidade da prévia fiscal…</p>;
  return <FiscalAcessoExperimental gerenciador={gerenciador} />;
}
