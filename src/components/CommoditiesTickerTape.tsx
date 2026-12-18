import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, Droplet } from 'lucide-react';

export interface CommodityItem {
  id: string;
  nome: string;
  preco: number;
  unidade: string;
  variacao: number;
  tendencia: 'ALTA' | 'BAIXA' | 'ESTAVEL' | 'FAVORAVEL';
}

interface CommoditiesTickerTapeProps {
  onOpenDeltaT?: () => void;
}

export const CommoditiesTickerTape: React.FC<CommoditiesTickerTapeProps> = ({
  onOpenDeltaT
}) => {
  const [cotacoes, setCotacoes] = useState<CommodityItem[]>([
    { id: 'SOJA_MT', nome: 'Soja Sorriso/Sinop', preco: 136.50, unidade: 'R$/sc', variacao: +0.82, tendencia: 'ALTA' },
    { id: 'SOJA_CBOT', nome: 'Soja Chicago (CBOT)', preco: 11.85, unidade: 'US$/bu', variacao: +1.15, tendencia: 'ALTA' },
    { id: 'MILHO_B3', nome: 'Milho B3 Campinas', preco: 58.20, unidade: 'R$/sc', variacao: -0.45, tendencia: 'BAIXA' },
    { id: 'BOI_B3', nome: 'Boi Gordo B3', preco: 242.50, unidade: 'R$/@', variacao: +0.65, tendencia: 'ALTA' },
    { id: 'ALGODAO', nome: 'Algodão Pluma B3', preco: 138.00, unidade: 'R$/@', variacao: +0.12, tendencia: 'ESTAVEL' },
    { id: 'CAFE_NY', nome: 'Café Arábica NY', preco: 1180.00, unidade: 'R$/sc', variacao: +1.40, tendencia: 'ALTA' },
    { id: 'DOLAR_PTAX', nome: 'Dólar PTAX (BACEN)', preco: 5.42, unidade: 'R$', variacao: -0.28, tendencia: 'BAIXA' },
    { id: 'BARTER_MAP', nome: 'Relação Barter MAP', preco: 32.6, unidade: 'sc/ton', variacao: -1.10, tendencia: 'FAVORAVEL' }
  ]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<string>('Ao vivo');

  const fetchCotacoes = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/v1/mercado/cotacoes');
      if (res.ok) {
        const data = await res.json();
        if (data.ticker && Array.isArray(data.ticker)) {
          setCotacoes(data.ticker);
          setLastUpdate(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
        }
      }
    } catch {
      // mantém cotações padrão
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCotacoes();
    const interval = setInterval(fetchCotacoes, 60000); // 1 minuto
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-[#0E3327] text-white/90 border-b border-[#1D3E2B] px-4 sm:px-6 h-9 flex items-center justify-between text-[13px] overflow-hidden select-none print:hidden z-10">
      {/* Label de Abertura de Mercado */}
      <div className="flex items-center gap-2 shrink-0 pr-3 border-r border-emerald-900/60">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
        <span className="font-semibold text-[13px] text-emerald-100/90">
          Mercado
        </span>
      </div>

      {/* Ticker Horizontal com Scroll Suave */}
      <div className="flex items-center gap-7 overflow-x-auto no-scrollbar px-4 flex-1">
        {cotacoes.map((item) => {
          const isPositive = item.variacao >= 0;
          return (
            <div
              key={item.id}
              className="flex items-center gap-2 whitespace-nowrap text-[13px] cursor-default shrink-0"
            >
              <span className="text-slate-300 font-sans font-medium">{item.nome}:</span>
              <span className="font-bold text-white">
                {item.unidade === 'R$' || item.unidade.startsWith('R$')
                  ? `R$ ${item.preco.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : item.unidade === 'US$/bu'
                  ? `US$ ${item.preco.toFixed(2)}`
                  : `${item.preco.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} ${item.unidade}`}
              </span>
              <span
                className={`flex items-center text-xs font-bold ${
                  item.tendencia === 'FAVORAVEL'
                    ? 'text-emerald-400'
                    : isPositive
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {isPositive ? (
                  <TrendingUp className="w-3 h-3 mr-0.5 inline" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-0.5 inline" />
                )}
                {isPositive ? '+' : ''}
                {item.variacao.toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Ações Rápidas à Direita: Atualizar & Abrir Barter / Dossiê */}
      <div className="flex items-center gap-2 shrink-0 pl-3 border-l border-emerald-900/60 text-xs">
        <button
          type="button"
          onClick={fetchCotacoes}
          className="p-1 rounded hover:bg-emerald-800/40 text-emerald-300 hover:text-white transition cursor-pointer"
          title={`Atualizar cotações (Última: ${lastUpdate})`}
        >
          <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>

        {onOpenDeltaT && (
          <button
            type="button"
            onClick={onOpenDeltaT}
            className="hidden lg:flex items-center gap-1.5 px-2.5 min-h-[28px] rounded-full bg-emerald-400/10 hover:bg-emerald-400/20 text-emerald-100 transition cursor-pointer font-medium whitespace-nowrap"
            title="Janela de pulverização: Delta T 5,2°C, condições ideais"
          >
            <Droplet className="w-3.5 h-3.5 text-emerald-300" />
            <span>ΔT 5,2°C · janela ideal</span>
          </button>
        )}
      </div>
    </div>
  );
};
