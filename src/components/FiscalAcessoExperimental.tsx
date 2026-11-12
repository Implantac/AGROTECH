import React, { useEffect, useRef, useState } from 'react';
import { FiscalConsultaExperimental, type SessaoFiscalPreview } from './FiscalConsultaExperimental';

type Vinculo = { tenantId: string; papel: 'proprietario' | 'gestor' | 'operador' | 'contador' };
export type GerenciadorSessaoFiscal = {
  entrar(email: string, senha: string): Promise<Vinculo[]>;
  sair(): Promise<void>;
  listarFazendas(): Vinculo[];
  selecionar(tenantId: string): SessaoFiscalPreview;
  inscrever(callback: () => void): () => void;
};

// Componente isolado: só deve ser montado em ambiente de teste controlado.
// Não usa a sessão legada nem atribui permissões; a API precisa validar JWT e RLS.
export function FiscalAcessoExperimental({ gerenciador }: { gerenciador: GerenciadorSessaoFiscal }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [vinculos, setVinculos] = useState<Vinculo[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [sessao, setSessao] = useState<SessaoFiscalPreview | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [entrou, setEntrou] = useState(false);
  const geracao = useRef(0);
  const [erro, setErro] = useState('');
  useEffect(() => {
    let ativo = true;
    const versao = ++geracao.current;
    setSessao(null); setTenantId(''); setEntrou(false);
    const atualizar = () => {
      if (!ativo) return;
      const atual = gerenciador.listarFazendas();
      setVinculos(atual);
      if (atual.length === 0) { setEntrou(false); setSessao(null); setTenantId(''); }
      setSessao(anterior => {
        if (!anterior || !atual.some(v => v.tenantId === anterior.tenantId && v.papel !== 'operador')) return null;
        try { return gerenciador.selecionar(anterior.tenantId); } catch { return null; }
      });
      setTenantId(anterior => atual.some(v => v.tenantId === anterior && v.papel !== 'operador') ? anterior : '');
    };
    atualizar();
    const unsubscribe = gerenciador.inscrever(atualizar);
    return () => { ativo = false; if (geracao.current === versao) geracao.current++; unsubscribe(); void gerenciador.sair(); };
  }, [gerenciador]);
  async function entrar(event: React.FormEvent) {
    event.preventDefault();
    if (ocupado) return;
    setErro(''); setSessao(null); setTenantId(''); setOcupado(true);
    const versao = geracao.current;
    const senhaInformada = senha; setSenha('');
    try {
      const novos = await gerenciador.entrar(email, senhaInformada);
      if (geracao.current !== versao) return;
      setVinculos(novos); setEmail(''); setEntrou(true);
    } catch { if (geracao.current === versao) setErro('Não foi possível entrar ou consultar seus vínculos.'); }
    finally { if (geracao.current === versao) setOcupado(false); }
  }
  async function sair() {
    setSessao(null); setTenantId(''); setVinculos([]); setEntrou(false); setSenha(''); setEmail(''); setErro(''); setOcupado(true);
    const versao = geracao.current;
    try { await gerenciador.sair(); } finally { if (geracao.current === versao) setOcupado(false); }
  }
  function selecionar(id: string) {
    setSessao(null); setTenantId(''); setErro('');
    if (!id) return;
    try { const atual = gerenciador.selecionar(id); setTenantId(id); setSessao(atual); }
    catch { setErro('Não foi possível selecionar esta fazenda. Entre novamente.'); }
  }
  const fazendas = vinculos.filter(v => v.papel !== 'operador');
  return <section className="space-y-4 rounded-xl border border-amber-300 p-4" aria-labelledby="acesso-fiscal-experimental">
    <h2 id="acesso-fiscal-experimental" className="font-semibold">Acesso fiscal experimental</h2>
    <p className="text-sm">Somente para testes controlados. Não use dados ou credenciais de produção.</p>
    {!entrou ? <form onSubmit={entrar} className="space-y-2">
      <label className="block">E-mail <input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} disabled={ocupado} className="block rounded border p-2" /></label>
      <label className="block">Senha <input type="password" required autoComplete="current-password" value={senha} onChange={e => setSenha(e.target.value)} disabled={ocupado} className="block rounded border p-2" /></label>
      <button disabled={ocupado} className="rounded bg-blue-700 px-3 py-2 text-white disabled:opacity-50">Entrar para teste</button>
    </form> : <div className="space-y-2">
      <label className="block">Fazenda de teste
        <select value={tenantId} onChange={e => selecionar(e.target.value)} disabled={ocupado} className="block rounded border p-2">
          <option value="">Selecione uma fazenda</option>
          {fazendas.map(v => <option key={v.tenantId} value={v.tenantId}>{v.tenantId} ({v.papel})</option>)}
        </select>
      </label>
      {fazendas.length === 0 && <p role="status">Nenhum vínculo com acesso à consulta fiscal.</p>}
      <button type="button" disabled={ocupado} onClick={sair} className="rounded border px-3 py-2">Sair</button>
    </div>}
    {erro && <p role="alert" className="text-red-800">{erro}</p>}
    <FiscalConsultaExperimental sessao={sessao} />
  </section>;
}
