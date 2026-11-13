// Fórmula simplificada para dados previamente agregados; não valida a origem dos
// eventos nem constitui homologação de OEE. Unidades: horas, ha/h, percentual.
export function calcularOee(dados) {
  if (!dados || typeof dados !== 'object') throw new Error('DADOS_OEE_INVALIDOS');
  const { tempoProgramadoH, tempoOperacionalH, tempoParadoH, capacidadeTeoricaHaH, capacidadeRealHaH, qualidadePct } = dados;
  const nums = [tempoProgramadoH, tempoOperacionalH, tempoParadoH, capacidadeTeoricaHaH, capacidadeRealHaH, qualidadePct];
  if (!nums.every(x => typeof x === 'number' && Number.isFinite(x)) || tempoProgramadoH <= 0 ||
      tempoOperacionalH < 0 || tempoOperacionalH > tempoProgramadoH || tempoParadoH < 0 ||
      Math.abs(tempoOperacionalH + tempoParadoH - tempoProgramadoH) > Math.max(1e-9, tempoProgramadoH * 1e-9) ||
      capacidadeTeoricaHaH <= 0 || capacidadeRealHaH < 0 || qualidadePct < 0 || qualidadePct > 100 ||
      (tempoOperacionalH === 0 && capacidadeRealHaH !== 0)) throw new Error('DADOS_OEE_INVALIDOS');
  const disponibilidade = tempoOperacionalH / tempoProgramadoH;
  const desempenho = capacidadeRealHaH / capacidadeTeoricaHaH;
  const qualidade = qualidadePct / 100;
  const oee = disponibilidade * desempenho * qualidade;
  if (![disponibilidade, desempenho, qualidade, oee].every(Number.isFinite)) throw new Error('DADOS_OEE_INVALIDOS');
  // Desempenho acima de 100% pode indicar parâmetro teórico inadequado; não truncar.
  return { disponibilidade, desempenho, qualidade, oee, desempenhoAcimaTeorico: desempenho > 1 };
}
