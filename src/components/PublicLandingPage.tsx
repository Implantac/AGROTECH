import React from 'react';
import { ArrowRight, BookOpen, FileText, Landmark, Tractor } from 'lucide-react';
import { AgroTechLogo } from './AgroTechLogo';
import banner from '../assets/hero/hero-3-1600.webp';

interface PublicLandingPageProps {
  onGoToLogin: () => void;
  onEnterPlatformDirectly: () => void;
  onGoToRegister?: () => void;
  onOpenManual?: () => void;
}

/** Entrada de apresentação: não promete recursos ainda não homologados. */
export const PublicLandingPage: React.FC<PublicLandingPageProps> = ({ onGoToLogin, onEnterPlatformDirectly, onOpenManual }) => {
  const areas = [
    { Icon: FileText, title: 'Fiscal / LCDPR', description: 'Conheça exemplos de livro caixa e classificação de extratos. Não transmite notas nem valida arquivos fiscais.' },
    { Icon: Landmark, title: 'Crédito Rural', description: 'Explore uma simulação ilustrativa de financiamento, sem análise de elegibilidade ou proposta bancária.' },
    { Icon: Tractor, title: 'Telemetria / OEE', description: 'Veja exemplos de indicadores de máquinas. Leituras reais e integração com equipamentos ainda precisam de validação.' },
  ];
  return <div className="min-h-screen bg-[#f5f7f2] text-slate-900">
    <header className="border-b border-emerald-900/10 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <AgroTechLogo theme="light" size="sm" />
        <button type="button" onClick={onGoToLogin} className="min-h-11 rounded-xl border border-emerald-800 px-4 text-sm font-bold text-emerald-900 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">Entrar</button>
      </div>
    </header>
    <main>
      <section className="relative overflow-hidden bg-emerald-950 text-white">
        <img src={banner} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="mb-4 inline-block rounded-full border border-emerald-200/40 bg-emerald-950/70 px-3 py-1 text-sm font-semibold text-emerald-100">Ambiente demonstrativo • Sistema em validação</p>
          <h1 className="max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">Uma visão mais clara para a gestão da sua fazenda.</h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-50 sm:text-lg">Conheça exemplos de ferramentas para organizar informações fiscais, explorar crédito e acompanhar indicadores de máquinas.</p>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-emerald-100">Os dados apresentados são fictícios. Integrações, permissões e operações reais ainda estão em validação; não utilize dados reais nesta demonstração.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={onEnterPlatformDirectly} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-emerald-950 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Explorar demonstração <ArrowRight className="h-4 w-4" /></button>
            {onOpenManual && <button type="button" onClick={onOpenManual} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/60 px-5 text-sm font-bold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><BookOpen className="h-4 w-4" /> Abrir guia da demonstração</button>}
          </div>
        </div>
      </section>
      <section aria-labelledby="areas-prioritarias" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-sm font-bold text-emerald-800">COMECE PELO QUE É IMPORTANTE</p>
        <h2 id="areas-prioritarias" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Três áreas para explorar</h2>
        <p className="mt-3 max-w-2xl text-base text-slate-600">Escolha uma área na demonstração e conheça seus exemplos. Cada tela informa suas limitações.</p>
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {areas.map(({Icon,title,description}) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex rounded-xl bg-emerald-50 p-3 text-emerald-800"><Icon aria-hidden="true" className="h-6 w-6" /></span>
            <h3 className="mt-4 text-lg font-bold text-emerald-950">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
          </article>)}
        </div>
        <button type="button" onClick={onEnterPlatformDirectly} className="mt-7 min-h-11 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">Conhecer a plataforma demonstrativa</button>
      </section>
    </main>
    <footer className="border-t border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-600">AGROTECH • Sistema Operacional Rural • Demonstração em validação</footer>
  </div>;
};

export default PublicLandingPage;
