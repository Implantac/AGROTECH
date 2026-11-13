import React, { useState } from 'react';
import {
  Tractor,
  Lock,
  Mail,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  ChevronLeft,
  Eye,
  EyeOff,
  ScanFace,
  Building,
  AlertCircle,
  Cpu,
  Layers,
  Database,
  BookOpen
} from 'lucide-react';
import { AgroTechLogo } from './AgroTechLogo';
import loginWebp1600 from '../assets/hero/hero-2-1600.webp';
import loginWebp824 from '../assets/hero/hero-2-824.webp';
import loginJpg1600 from '../assets/hero/hero-2-1600.jpg';
import loginJpg824 from '../assets/hero/hero-2-824.jpg';

interface LoginScreenProps {
  onLoginSuccess: (userProfile?: { name: string; role: string; farm: string }) => void;
  onBackToLanding: () => void;
  onGoToRegister?: () => void;
  onOpenManual?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onBackToLanding,
  onGoToRegister,
  onOpenManual,
}) => {
  // Sem credenciais pre-preenchidas: o campo comeca vazio. ate a v0.0.0 o
  // form ja abria com e-mail e senha do perfil demo embutidos no bundle.
  const [emailOrCpf, setEmailOrCpf] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [lembrarDispositivo, setLembrarDispositivo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [autenticandoBiometria, setAutenticandoBiometria] = useState(false);
  const [erroLogin, setErroLogin] = useState<string | null>(null);
  const [tokenTroca, setTokenTroca] = useState<string | null>(null);
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacaoSenha, setConfirmacaoSenha] = useState('');
  const [avisoTroca, setAvisoTroca] = useState<string | null>(null);

  // --- MODO DEMONSTRACAO (DESLIGADO POR PADRAO) ---
  // O modo demo permite pular a autenticacao para apresentacoes e treinamentos.
  // ate a v0.0.0 ele estava SEMPRE ativo e permitia entrar como SUPERADMIN
  // com um clique, sem nenhuma credencial - um bypass de autenticacao total.
  // Agora exige VITE_DEMO_MODE=true na build e o botao fica visivel apenas
  // nesse caso. Em producao (VITE_DEMO_MODE ausente ou 'false') o caminho de
  // demo e fisicamente inexistente no bundle.
  const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

  // Perfis Rápidos de Demonstração (1 Clique)
  const perfisDemo = [
    {
      nome: 'Superadministrador Mestre',
      cargo: 'SUPERADMIN',
      cargoLabel: 'Superadministrador Geral (Acesso Total & Governança)',
      fazenda: 'Diretoria Corporativa Matriz',
      email: 'etcsuporte889@gmail.com',
      cultura: 'Governança & Controle de Acesso RBAC',
      badge: 'Superadmin (Acesso Total)'
    },
    {
      nome: 'Carlos Eduardo Silva',
      cargo: 'PRODUTOR',
      cargoLabel: 'Produtor Titular & Gestor da Fazenda',
      fazenda: 'Fazenda Santa Maria (Sorriso/MT)',
      email: 'produtor@superagtech.com.br',
      cultura: 'Soja / Milho Safrinha / Barter',
      badge: 'Produtor Rural'
    },
    {
      nome: 'Engª Juliana Prado',
      cargo: 'AGRONOMO',
      cargoLabel: 'Agrônoma Responsável Técnica (RT)',
      fazenda: 'Agropecuária Rio Verde (Rio Verde/GO)',
      email: 'agronoma@superagtech.com.br',
      cultura: 'Algodão & Grãos Irrigados (MIP / VRA)',
      badge: 'Engenheira Agrônoma'
    },
    {
      nome: 'Valmor Bertoncelli',
      cargo: 'OPERADOR',
      cargoLabel: 'Chefe de Oficina Mecânica & Frotas',
      fazenda: 'Fazenda Primavera (Sapezal/MT)',
      email: 'operador@superagtech.com.br',
      cultura: 'Gestão de Frotas CAN Bus & Oficina',
      badge: 'Operador / Frotas'
    },
    {
      nome: 'Dra. Valéria Campos (CRC)',
      cargo: 'CONTADOR',
      cargoLabel: 'Contadora Rural & Auditora Fiscal',
      fazenda: 'Fazenda Santa Maria (Sorriso/MT)',
      email: 'contadora@superagtech.com.br',
      cultura: 'Livro Caixa Digital LCDPR & SEFAZ',
      badge: 'Contadora / Fiscal'
    },
    {
      nome: 'Dr. Marcelo Arantes',
      cargo: 'VETERINARIO',
      cargoLabel: 'Médico Veterinário SISBOV',
      fazenda: 'Estância Boi Gordo (Araguaia/GO)',
      email: 'veterinario@superagtech.com.br',
      cultura: 'Pecuária SISBOV & Confinamento',
      badge: 'Veterinário / SISBOV'
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErroLogin(null);

    try {
      const resp = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailOrCpf, senha: password })
      });
      const data = await resp.json();

      if (resp.ok && data.sucesso && data.trocaDeSenhaObrigatoria && typeof data.token === 'string' && data.token) {
        sessionStorage.removeItem('agtech_token');
        setTokenTroca(data.token);
        setAvisoTroca(null);
        return;
      }
      if (resp.ok && data.sucesso && typeof data.token === 'string' && data.token) {
        // Nunca substituir identidade ou fazenda ausentes por dados fictícios.
        const usuario = data.usuario;
        if (!usuario || typeof usuario.nome !== 'string' || !usuario.nome.trim() ||
            typeof usuario.perfil !== 'string' || !usuario.perfil.trim() ||
            typeof usuario.fazenda !== 'string' || !usuario.fazenda.trim()) {
          sessionStorage.removeItem('agtech_token');
          setErroLogin('Não foi possível validar o perfil da sessão. Entre em contato com o suporte.');
          return;
        }
        sessionStorage.setItem('agtech_token', data.token);
        onLoginSuccess({ name: usuario.nome, role: usuario.perfil, farm: usuario.fazenda });
      } else {
        setErroLogin(data.erro || 'Credenciais inválidas.');
      }
    } catch {
      // NUNCA autenticar em fallback. ate a v0.0.0, qualquer erro de rede
      // (servidor fora do ar, DNS, CORS) resultava em "login bem-sucedido"
      // com o usuario demo - ou seja, falha de rede virava acesso concedido.
      setErroLogin('Não foi possível conectar ao servidor AGROTECH. Verifique sua conexão e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleTrocaSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroLogin(null);
    if (novaSenha.length < 8 || !novaSenha.trim()) { setErroLogin('A nova senha deve ter pelo menos 8 caracteres.'); return; }
    if (novaSenha !== confirmacaoSenha) { setErroLogin('As senhas não coincidem.'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/trocar-senha', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenTroca}` },
        body: JSON.stringify({ senhaAtual: password, novaSenha })
      });
      const data = await res.json();
      if (!res.ok || !data.sucesso) { setErroLogin(data.erro || 'Não foi possível alterar a senha.'); return; }
      setTokenTroca(null);
      setPassword('');
      setNovaSenha('');
      setConfirmacaoSenha('');
      setAvisoTroca('Senha alterada. Entre novamente com a nova senha.');
    } catch {
      setErroLogin('Não foi possível conectar ao servidor. A troca não foi confirmada.');
    } finally { setLoading(false); }
  };

  const handleSelectDemoProfile = (p: typeof perfisDemo[0]) => {
    // Bloqueio defensivo: mesmo que o botao seja renderizado por engano, o
    // handler nao concede sessao fora do modo demo explicitamente habilitado.
    if (!DEMO_MODE) {
      setErroLogin('O modo demonstração não está habilitado nesta instalação.');
      return;
    }
    setEmailOrCpf(p.email);
    setPassword('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onLoginSuccess({
        name: p.nome,
        role: p.cargo,
        farm: p.fazenda
      });
    }, 350);
  };

  const handleSimularFaceId = () => {
    // Biometria facial e apenas simulacao visual. Sem o modo demo habilitado
    // ela nao pode conceder sessao.
    if (!DEMO_MODE) {
      setErroLogin('A autenticação biométrica não está habilitada nesta instalação. Use e-mail e senha.');
      return;
    }
    setAutenticandoBiometria(true);
    setTimeout(() => {
      setAutenticandoBiometria(false);
      onLoginSuccess({
        name: 'Carlos Eduardo Silva',
        role: 'Autenticação Facial Biométrica ICP',
        farm: 'Fazenda Santa Maria (Sorriso/MT)'
      });
    }, 600);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col justify-between selection:bg-emerald-600 selection:text-white font-sans">
      {/* Barra Superior de Navegação — DEGRADÊ AGRO PULSE (responsiva) */}
      <header className="agro-grad-deep agro-grad-animated px-4 py-3 sm:px-8 flex items-center justify-between gap-2 border-b border-emerald-700/40 shadow-md shadow-emerald-950/20 text-white">
        <button
          type="button"
          onClick={onBackToLanding}
          className="shrink-0 whitespace-nowrap flex items-center gap-2 text-xs font-bold text-white transition cursor-pointer px-3 py-2 rounded-xl hover:bg-white/15 border border-white/30 bg-white/10 backdrop-blur-sm"
        >
          <ChevronLeft className="w-4 h-4 text-emerald-200" />
          <span className="hidden sm:inline">Voltar ao Portal AGROTECH</span>
          <span className="sm:hidden">Voltar</span>
        </button>

        <AgroTechLogo variant="full" theme="dark" size="sm" showBadge={true} />

        <div className="shrink-0 flex items-center gap-2">
          {onOpenManual && (
            <button
              type="button"
              onClick={onOpenManual}
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-white transition cursor-pointer px-2.5 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 shadow-2xs backdrop-blur-sm"
              title="Manual do Usuário & Implantação"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-200" />
              <span className="hidden sm:inline">Manual do Sistema</span>
              <span className="hidden sm:inline text-xs px-1 py-0.2 rounded bg-white/20 text-white font-mono">v2.6</span>
            </button>
          )}

          {onGoToRegister && (
            <button
              type="button"
              onClick={onGoToRegister}
              className="shrink-0 whitespace-nowrap text-xs font-bold text-emerald-100 hover:text-white hover:underline cursor-pointer"
            >
              <span className="hidden sm:inline">Não tem conta? </span>
              <b>Criar conta</b>
            </button>
          )}
        </div>
      </header>

      {/* Conteúdo Central Split Screen de Alto Contraste */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-slate-300 bg-white shadow-xl overflow-hidden">
          
          {/* Lado Esquerdo: Banner Institucional — Foto real da colheita com overlay */}
          <div className="agro-photo-panel lg:col-span-5 text-white p-7 sm:p-9 flex flex-col justify-between space-y-8">
            <picture className="agro-photo-img">
              <source
                type="image/webp"
                srcSet={`${loginWebp824} 824w, ${loginWebp1600} 1600w`}
                sizes="(max-width: 1023px) 100vw, 420px"
              />
              <img
                src={loginJpg1600}
                srcSet={`${loginJpg824} 824w, ${loginJpg1600} 1600w`}
                sizes="(max-width: 1023px) 100vw, 420px"
                alt=""
                loading="eager"
                fetchPriority="high"
              />
            </picture>
            <div className="agro-photo-overlay" aria-hidden="true" />
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Portal Seguro do Produtor</span>
              </div>
              
              <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                Controle operacional da safra na palma da sua mão.
              </h2>
              
              <p className="text-xs text-slate-200 leading-relaxed font-normal">
                Acesse seus talhões, balança rodoviária, telemetria de colheita e o Livro Caixa Digital do Produtor Rural em um ambiente criptografado e offline-first.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 bg-white/10 rounded-xl border border-white/15 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <div className="text-xs">
                  <span className="font-bold text-white block">Criptografia Ponta a Ponta</span>
                  <span className="text-xs text-slate-300">Certificado Digital A1 ICP-Brasil</span>
                </div>
              </div>

              <div className="p-3.5 bg-white/10 rounded-xl border border-white/15 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Database className="w-5 h-5 text-white" />
                </div>
                <div className="text-xs">
                  <span className="font-bold text-white block">Sincronização Outbox Local</span>
                  <span className="text-xs text-slate-300">Opera normalmente mesmo sem sinal 4G/5G</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
              <span>Central Agronômica:</span>
              <b className="text-emerald-300 font-mono">0800 400 AGRO</b>
            </div>
          </div>

          {/* Lado Direito: Formulário de Autenticação com Alto Contraste */}
          <div className="lg:col-span-7 p-7 sm:p-9 space-y-6 flex flex-col justify-between bg-white">
            <div className="space-y-6">
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Acessar Cockpit da Fazenda</h3>
                <p className="text-xs text-slate-600 mt-1.5 font-medium">
                  Digite seu e-mail e senha para acessar.
                </p>
              </div>

              {erroLogin && (
                <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-800 flex items-center gap-2.5 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{erroLogin}</span>
                </div>
              )}

              {avisoTroca && <p role="status" className="p-3 rounded-xl bg-emerald-50 text-emerald-900 text-sm">{avisoTroca}</p>}

              {/* Perfis Rápidos de Demonstração - somente com VITE_DEMO_MODE=true */}
              {DEMO_MODE && !tokenTroca && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider font-extrabold text-slate-700 font-mono">
                    Acesso Rápido de Demonstração (1 Clique):
                  </span>
                  <span className="text-xs text-emerald-800 font-bold bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                    Ambiente Homologado
                  </span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {perfisDemo.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectDemoProfile(p)}
                      className="text-left p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-300 hover:border-emerald-500 transition-all group cursor-pointer shadow-2xs hover:shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-bold text-slate-900 text-xs block group-hover:text-emerald-900">
                          {p.nome}
                        </span>
                        <span className="text-xs px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 font-bold">
                          {p.badge}
                        </span>
                      </div>
                      <span className="text-xs text-slate-600 block font-medium">{p.cargoLabel || p.cargo}</span>
                      <span className="text-xs text-emerald-800 font-mono block mt-0.5 font-semibold">{p.fazenda}</span>
                    </button>
                  ))}
                </div>
              </div>
              )}

              {/* Formulário Tradicional */}
              {tokenTroca ? (
                <form onSubmit={handleTrocaSenha} className="space-y-4 pt-4 border-t border-slate-300">
                  <p role="status" className="text-sm font-bold text-slate-800">Troca obrigatória: defina uma nova senha para continuar.</p>
                  <div><label htmlFor="nova-senha" className="text-sm font-bold block">Nova senha</label>
                    <input id="nova-senha" type="password" autoComplete="new-password" minLength={8} required value={novaSenha} onChange={e => setNovaSenha(e.target.value)} className="w-full rounded-xl border border-slate-300 p-3 text-sm" /></div>
                  <div><label htmlFor="confirmar-senha" className="text-sm font-bold block">Confirme a nova senha</label>
                    <input id="confirmar-senha" type="password" autoComplete="new-password" minLength={8} required value={confirmacaoSenha} onChange={e => setConfirmacaoSenha(e.target.value)} className="w-full rounded-xl border border-slate-300 p-3 text-sm" /></div>
                  <button type="submit" disabled={loading} className="w-full rounded-xl bg-emerald-700 p-3 text-sm font-bold text-white disabled:opacity-60">Alterar senha</button>
                  <button type="button" onClick={() => { setTokenTroca(null); setPassword(''); setNovaSenha(''); setConfirmacaoSenha(''); setErroLogin(null); }} className="text-sm font-bold text-slate-700 underline">Cancelar e voltar ao login</button>
                </form>
              ) : <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-slate-300">
                <div>
                  <label className="text-xs text-slate-800 font-bold block mb-1.5">
                    E-mail Institucional ou CPF do Produtor
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                    <input
                      type="text"
                      required
                      value={emailOrCpf}
                      onChange={(e) => setEmailOrCpf(e.target.value)}
                      placeholder="produtor@superagtech.com.br"
                      className="w-full bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 font-medium placeholder-slate-400 outline-none shadow-2xs transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs text-slate-800 font-bold">
                      Senha de Acesso
                    </label>
                    <a href="#esqueci" className="text-xs font-bold text-emerald-800 hover:underline">
                      Esqueci minha senha
                    </a>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Sua senha segura"
                      className="w-full bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 rounded-xl pl-9 pr-10 py-2.5 text-xs text-slate-900 font-medium placeholder-slate-400 outline-none shadow-2xs transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-medium">
                    <input
                      type="checkbox"
                      checked={lembrarDispositivo}
                      onChange={(e) => setLembrarDispositivo(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 w-4 h-4"
                    />
                    <span>Lembrar este dispositivo</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleSimularFaceId}
                    disabled={autenticandoBiometria}
                    className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 transition cursor-pointer"
                  >
                    <ScanFace className="w-4 h-4 text-emerald-700" />
                    <span>{autenticandoBiometria ? 'Escaneando...' : 'Entrar com Face ID'}</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <span>Autenticando...</span>
                  ) : (
                    <>
                      <span>Entrar no Cockpit da Fazenda</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>}
            </div>

            <div className="pt-4 text-center text-xs text-slate-600 font-medium border-t border-slate-200">
              Precisa de suporte na implantação?{' '}
              <a href="#suporte" className="text-emerald-800 font-bold hover:underline">
                Fale com nossos consultores agrícolas
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Rodapé Seguro */}
      <footer className="p-4 text-center text-xs text-slate-600 border-t border-slate-300 bg-white">
        AGROTECH Enterprise • Ambiente Auditado e Seguro • Conexão Criptografada SSL/TLS 256-bit
      </footer>
    </div>
  );
};

export default LoginScreen;
