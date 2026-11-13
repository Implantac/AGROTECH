export interface DadosOee {
  tempoProgramadoH: number;
  tempoOperacionalH: number;
  tempoParadoH: number;
  capacidadeTeoricaHaH: number;
  capacidadeRealHaH: number;
  qualidadePct: number;
}
export interface ResultadoOee {
  disponibilidade: number;
  desempenho: number;
  qualidade: number;
  oee: number;
  desempenhoAcimaTeorico: boolean;
}
export function calcularOee(dados: DadosOee): ResultadoOee;
