import React, { useEffect, useRef } from 'react';
import { BookOpen, X } from 'lucide-react';

interface ManualImplantacaoOperacionalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify?: (msg: string, type: 'success' | 'warning' | 'info') => void;
}

/** Guia da demonstração. Instruções técnicas anteriores estão sujeitas a revisão e não são homologadas. */
export const ManualImplantacaoOperacionalModal: React.FC<ManualImplantacaoOperacionalModalProps> = ({ isOpen, onClose }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onCloseRef.current(); return; }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])')).filter(el => el.getClientRects().length > 0);
      const first = controls[0]; const last = controls[controls.length - 1];
      if (!first || !last) { event.preventDefault(); dialogRef.current.focus(); }
      else if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keydown, true);
    return () => { document.removeEventListener('keydown', keydown, true); if (previous?.isConnected && previous.getClientRects().length) previous.focus(); };
  }, [isOpen]);
  if (!isOpen) return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4">
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="guia-demo-titulo" tabIndex={-1} className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between gap-3 bg-emerald-950 px-4 py-4 text-white sm:px-6">
        <div className="flex items-center gap-3"><BookOpen aria-hidden="true" className="h-6 w-6 shrink-0 text-emerald-200" /><div><h2 id="guia-demo-titulo" className="text-lg font-bold">Guia da demonstração</h2><p className="text-sm text-emerald-100">Orientação de navegação • não é manual de implantação</p></div></div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Fechar guia" className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><X aria-hidden="true" className="h-5 w-5" /></button>
      </div>
      <div className="space-y-5 overflow-y-auto p-4 text-sm leading-relaxed text-slate-700 sm:p-6">
        <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950"><strong>Somente demonstração.</strong> Não use dados reais, documentos gerados ou indicadores para decisões fiscais, bancárias ou operacionais.</p>
        <section><h3 className="text-base font-bold text-emerald-950">Fiscal / LCDPR</h3><p className="mt-1">Explore lançamentos e uma prévia de extrato OFX. As sugestões exigem revisão e não são integradas automaticamente ao livro caixa. Não há transmissão de NF-e nem validação para entrega.</p></section>
        <section><h3 className="text-base font-bold text-emerald-950">Crédito Rural</h3><p className="mt-1">Selecione uma finalidade e use valores de exemplo. O cálculo depende de serviço disponível e utiliza premissas simplificadas; não é proposta nem aprovação bancária.</p></section>
        <section><h3 className="text-base font-bold text-emerald-950">Telemetria e OEE</h3><p className="mt-1">Os cartões mostram leituras simuladas no navegador. Não há conexão validada com máquinas ou sensores nesta demonstração.</p></section>
        <p className="rounded-xl border border-slate-200 bg-slate-50 p-4"><strong>Instalação e documentos técnicos:</strong> instruções anteriores de chicotes, conexão de equipamentos, infraestrutura e procedimentos fiscais ainda precisam de revisão e homologação. Não as utilize para instalação ou operação; procure profissionais habilitados e a documentação do fabricante.</p>
      </div>
      <div className="flex justify-end border-t border-slate-200 px-4 py-3 sm:px-6"><button type="button" onClick={onClose} className="min-h-11 rounded-lg bg-emerald-800 px-5 py-2 font-bold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">Entendi</button></div>
    </div>
  </div>;
};
