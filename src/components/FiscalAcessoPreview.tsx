import React, { useEffect, useState } from 'react';
import { FiscalAcessoExperimental, type GerenciadorSessaoFiscal } from './FiscalAcessoExperimental';
import { criarSessaoPreview } from '../services/supabaseSessaoPreview.mjs';
import { lerJsonLimitado } from '../services/respostaJsonLimitada.mjs';

// Montado apenas com flag de build; a configuração depende de guarda server-side.
export function FiscalAcessoPreview() {
  const [gerenciador, setGerenciador] = useState<GerenciadorSessaoFiscal | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function carregar() {
      try {
        const r = await fetch('/api/v1/fiscal/preview-config', {cache:'no-store',redirect:'error',signal:controller.signal});
        if (!r.ok) throw new Error('indisponivel');
        const dados: unknown = await lerJsonLimitado(r, 16 * 1024);
        if (!dados || typeof dados !== 'object') throw new Error('invalido');
        const cfg = dados as { sucesso?: unknown; url?: unknown; publishableKey?: unknown };
        if (cfg.sucesso !== true || typeof cfg.url !== 'string' || typeof cfg.publishableKey !== 'string') throw new Error('invalido');
        const manager = criarSessaoPreview({url:cfg.url,publishableKey:cfg.publishableKey}) as GerenciadorSessaoFiscal;
        if (!controller.signal.aborted) setGerenciador(manager);
      } catch { if (!controller.signal.aborted) setErro(true); }
    }
    void carregar();
    return () => controller.abort();
  }, []);
  if (erro) return <p role="status" className="rounded border border-amber-300 p-4 text-sm">Acesso fiscal experimental indisponível nesta prévia. Nenhuma sessão foi iniciada.</p>;
  if (!gerenciador) return <p role="status" className="text-sm">Verificando disponibilidade da prévia fiscal…</p>;
  return <FiscalAcessoExperimental gerenciador={gerenciador} />;
}
