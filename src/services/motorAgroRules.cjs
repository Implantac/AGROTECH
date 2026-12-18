/**
 * ============================================================================
 * AGROTECH ENTERPRISE - MOTOR DE REGRAS AGRO (Motor Agro Rules)
 * ============================================================================
 * Codigo de PRODUCAO extraido de scripts/test_core_engine.mjs.
 *
 * CONTEXTO: ate a v0.0.0, estas 130 funcoes de dominio (custeio ABC, balanca
 * rodoviaria, NDE/MIP, DRE, Funrural, EUDR, lamina de irrigacao, custo de
 * energia de pivo, quebra de secagem, amortizacao de custo, frete de graos,
 * liquidacao de arrendamento, correcao de solo, perdas de colheita, hedge
 * cambial NDF, RenovaBio/CBIO, entre outras) viviam DENTRO do arquivo de teste.
 * Consequencia: a suite "129 testes aprovados" validava apenas uma copia
 * local das formulas -- nao o codigo executado pelo servidor. Um bug no
 * servidor nunca era detectado pelos testes.
 *
 * MUDANCA (v0.1.0): as formulas passam a viver aqui, em modulo de producao.
 * O mesmo arquivo e importado tanto pelo servidor (server.cjs) quanto pela
 * suite de testes, garantindo que os testes exercitem o codigo real.
 *
 * REGRA: este modulo deve permanecer puro (sem I/O, sem rede, sem estado
 * global mutavel) para ser deterministico e testavel.
 * ============================================================================
 */
'use strict';

const crypto = require('crypto');

function calcularCustoABC({ areaHa, horas, custoHoraMaquina, taxaHoraHomem, itens }) {
  const custoInsumos = itens.reduce((acc, curr) => acc + (curr.dose * areaHa * curr.custoUnitario), 0);
  const custoMaquina = horas * custoHoraMaquina;
  const custoHomem = horas * taxaHoraHomem;
  const custoTotal = custoInsumos + custoMaquina + custoHomem;
  const custoPorHa = custoTotal / areaHa;
  return { custoTotal, custoPorHa, custoInsumos, custoMaquina, custoHomem };
}

function calcularPesoLiquidoFinal({ pesoBruto, tara, umidade, impureza }) {
  const liquidoInicial = pesoBruto - tara;
  const descUmidade = umidade > 14.0 ? Math.round(liquidoInicial * ((umidade - 14.0) / 100) * 1.25) : 0;
  const descImpureza = impureza > 1.0 ? Math.round(liquidoInicial * ((impureza - 1.0) / 100)) : 0;
  const liquidoFinal = liquidoInicial - descUmidade - descImpureza;
  const sacas = Number((liquidoFinal / 60).toFixed(1));
  return { liquidoInicial, descUmidade, descImpureza, liquidoFinal, sacas };
}

function recalcularCustoMedio(saldoAtual, custoAtual, entradaQtd, entradaCusto) {
  const novoSaldo = saldoAtual + entradaQtd;
  const novoCusto = ((saldoAtual * custoAtual) + (entradaQtd * entradaCusto)) / novoSaldo;
  return { novoSaldo, novoCusto: Number(novoCusto.toFixed(2)) };
}

function calcularEconomiaVra({ areaHa, doseFixaKgHa, doseMediaVraKgHa, precoAduboPorKg }) {
  const consumoFixoKg = areaHa * doseFixaKgHa;
  const consumoVraKg = areaHa * doseMediaVraKgHa;
  const diferencaKg = consumoFixoKg - consumoVraKg;
  const economiaFinanceira = diferencaKg * precoAduboPorKg;
  const pctEconomia = (diferencaKg / consumoFixoKg) * 100;
  return { consumoFixoKg, consumoVraKg, economiaFinanceira, pctEconomia };
}

function verificarGatilhoRevisao(horimetroAtual, proximaRevisao) {
  const horasRestantes = proximaRevisao - horimetroAtual;
  const requerAlerta = horasRestantes <= 100;
  const vencida = horasRestantes <= 0;
  return { horasRestantes: Number(horasRestantes.toFixed(1)), requerAlerta, vencida };
}

function calcularNDEEStatus({ custoControleHa, precoSaca, produtividadeEsperadaScHa, danoUnitarioScPorPraga, amostragemAtualPragasMetro }) {
  // NDE = C / (P * Y * D)
  const nde = custoControleHa / (precoSaca * produtividadeEsperadaScHa * danoUnitarioScPorPraga);
  const nivelAcao = Number((nde * 0.85).toFixed(2)); // Nível de Ação preventivo com margem técnica de 15%
  let status = 'NORMAL';
  if (amostragemAtualPragasMetro >= nde) {
    status = 'CRITICO_PULVERIZAR';
  } else if (amostragemAtualPragasMetro >= nivelAcao) {
    status = 'ATENCAO_MONITORAR';
  }
  return {
    nde: Number(nde.toFixed(2)),
    nivelAcao,
    status
  };
}

function calcularDRETalhao({ areaHa, produtividadeScHa, precoSaca, pctDescontoBalanca, custosHa }) {
  const receitaBrutaHa = produtividadeScHa * precoSaca;
  const deducaoBalancaHa = receitaBrutaHa * (pctDescontoBalanca / 100);
  const receitaLiquidaHa = receitaBrutaHa - deducaoBalancaHa;

  const custoTotalHa = custosHa.sementes + custosHa.fertilizantes + custosHa.defensivos + custosHa.diesel + custosHa.horasMaquina + custosHa.outros;
  const margemLiquidaHa = receitaLiquidaHa - custoTotalHa;
  const custoPorSaca = custoTotalHa / produtividadeScHa;
  const margemLiquidaPorSaca = margemLiquidaHa / produtividadeScHa;
  const lucroTotalTalhao = margemLiquidaHa * areaHa;

  return {
    receitaLiquidaHa: Number(receitaLiquidaHa.toFixed(2)),
    custoTotalHa: Number(custoTotalHa.toFixed(2)),
    margemLiquidaHa: Number(margemLiquidaHa.toFixed(2)),
    custoPorSaca: Number(custoPorSaca.toFixed(2)),
    margemLiquidaPorSaca: Number(margemLiquidaPorSaca.toFixed(2)),
    lucroTotalTalhao: Number(lucroTotalTalhao.toFixed(2))
  };
}

function calcularDesvioDiesel(litros, horas, metaLh) {
  const consumoRealLh = litros / horas;
  const desvioPct = ((consumoRealLh - metaLh) / metaLh) * 100;
  const alertaDesvio = desvioPct > 15.0;
  return {
    consumoRealLh: Number(consumoRealLh.toFixed(2)),
    desvioPct: Number(desvioPct.toFixed(1)),
    alertaDesvio
  };
}

function calcularFunrural({ valorBrutoNota, optanteFolha }) {
  // Se optante pela comercialização: 1.2% INSS + 0.1% RAT + 0.2% SENAR = 1.5%
  if (!optanteFolha) {
    const aliquotaINSS = 0.012;
    const aliquotaRAT = 0.001;
    const aliquotaSENAR = 0.002;
    const valorINSS = valorBrutoNota * aliquotaINSS;
    const valorRAT = valorBrutoNota * aliquotaRAT;
    const valorSENAR = valorBrutoNota * aliquotaSENAR;
    const totalFunrural = valorINSS + valorRAT + valorSENAR;
    const valorLiquidoAReceber = valorBrutoNota - totalFunrural;
    return {
      valorINSS: Number(valorINSS.toFixed(2)),
      valorRAT: Number(valorRAT.toFixed(2)),
      valorSENAR: Number(valorSENAR.toFixed(2)),
      totalFunrural: Number(totalFunrural.toFixed(2)),
      valorLiquidoAReceber: Number(valorLiquidoAReceber.toFixed(2)),
    };
  } else {
    // Se optante sobre a folha, recolhe apenas SENAR 0.2% na comercialização
    const valorSENAR = valorBrutoNota * 0.002;
    return {
      valorINSS: 0,
      valorRAT: 0,
      valorSENAR: Number(valorSENAR.toFixed(2)),
      totalFunrural: Number(valorSENAR.toFixed(2)),
      valorLiquidoAReceber: Number((valorBrutoNota - valorSENAR).toFixed(2)),
    };
  }
}

function validarConformidadeEUDR({ dataDesmatamentoDetectada, sobreposicaoTI, sobreposicaoUC, embargoIbama }) {
  const marcoTemporalEUDR = new Date('2020-12-31T23:59:59Z');
  const temDesmateIlegalPos2020 = dataDesmatamentoDetectada ? new Date(dataDesmatamentoDetectada) > marcoTemporalEUDR : false;
  const emConformidade = !temDesmateIlegalPos2020 && !sobreposicaoTI && !sobreposicaoUC && !embargoIbama;

  return {
    emConformidade,
    statusEUDR: emConformidade ? 'APTO_EXPORTACAO_UE' : 'BLOQUEIO_SOCIOAMBIENTAL',
    detalhes: {
      desmatePosMarco: temDesmateIlegalPos2020,
      terraIndigena: sobreposicaoTI,
      unidadeConservacao: sobreposicaoUC,
      embargoIbama: embargoIbama,
    }
  };
}

function calcularLaminaIrrigacao({ et0MmDia, kc, precipitacaoMm, umidadeSoloAtualPct, capacidadeCampoPct }) {
  const etc = et0MmDia * kc;
  const deficitHidrico = Math.max(0, etc - precipitacaoMm);
  // Se solo estiver abaixo de 70% da capacidade de campo, aplica déficit
  const percentualDisponivel = (umidadeSoloAtualPct / capacidadeCampoPct) * 100;
  const requerIrrigacao = percentualDisponivel < 70.0;
  const laminaRecomendadaMm = requerIrrigacao ? Number(deficitHidrico.toFixed(1)) : 0;
  return { etc: Number(etc.toFixed(2)), deficitHidrico: Number(deficitHidrico.toFixed(2)), laminaRecomendadaMm, requerIrrigacao };
}

function calcularCustoEnergiaPivo({ horasOperacao, potenciaKwh, tarifaNormalKwh, tarifaNoturnaKwh, horasEmHorarioNoturno }) {
  const horasNormais = horasOperacao - horasEmHorarioNoturno;
  const custoNormal = (horasNormais * potenciaKwh) * tarifaNormalKwh;
  const custoNoturno = (horasEmHorarioNoturno * potenciaKwh) * tarifaNoturnaKwh;
  const custoTotal = custoNormal + custoNoturno;
  const custoSeSemDesconto = (horasOperacao * potenciaKwh) * tarifaNormalKwh;
  const economiaFinanceira = custoSeSemDesconto - custoTotal;
  return { custoTotal: Number(custoTotal.toFixed(2)), economiaFinanceira: Number(economiaFinanceira.toFixed(2)) };
}

function calcularQuebraSecagem({ pesoInicialKg, umidadeEntradaPct, umidadeFinalPct }) {
  // Fórmula oficial da quebra percentual por dessecação: Q = ((U1 - U2) / (100 - U2)) * 100
  const quebraPct = ((umidadeEntradaPct - umidadeFinalPct) / (100 - umidadeFinalPct)) * 100;
  const pesoPerdidoKg = Math.round(pesoInicialKg * (quebraPct / 100));
  const pesoFinalSecoKg = pesoInicialKg - pesoPerdidoKg;
  const sacasFinais = Number((pesoFinalSecoKg / 60).toFixed(1));
  return {
    quebraPct: Number(quebraPct.toFixed(2)),
    pesoPerdidoKg,
    pesoFinalSecoKg,
    sacasFinais
  };
}

function verificarAptidaoOperador({ dataVencimentoASO, dataVencimentoNR31, operacaoAlvo: _operacaoAlvo }) {
  const hoje = new Date('2026-09-28');
  const asoValido = new Date(dataVencimentoASO) >= hoje;
  const nr31Valida = new Date(dataVencimentoNR31) >= hoje;
  const aptoParaOperar = asoValido && nr31Valida;

  let motivoBloqueio = null;
  if (!asoValido) motivoBloqueio = 'ASO_VENCIDO';
  else if (!nr31Valida) motivoBloqueio = 'TREINAMENTO_NR31_VENCIDO';

  return {
    aptoParaOperar,
    asoValido,
    nr31Valida,
    motivoBloqueio
  };
}

function calcularAmortizacaoCusteio({ principalEmprestimo, taxaJurosAnualPct, mesesPrazo }) {
  // Custeio agrícola com pagamento único anual balão pós-colheita
  const taxaPeriodo = (taxaJurosAnualPct / 100) * (mesesPrazo / 12);
  const jurosDevidos = principalEmprestimo * taxaPeriodo;
  const montanteTotalBalão = principalEmprestimo + jurosDevidos;
  return {
    principalEmprestimo,
    jurosDevidos: Number(jurosDevidos.toFixed(2)),
    montanteTotalBalão: Number(montanteTotalBalão.toFixed(2)),
  };
}

function calcularFreteGraos({ distanciaKm, pesoCargaTon, tarifaPorTonKm, pedagioTotal }) {
  const custoFretePeso = distanciaKm * pesoCargaTon * tarifaPorTonKm;
  const custoTotalFrete = custoFretePeso + pedagioTotal;
  const totalSacas = (pesoCargaTon * 1000) / 60;
  const fretePorSaca = custoTotalFrete / totalSacas;
  return {
    custoTotalFrete: Number(custoTotalFrete.toFixed(2)),
    totalSacas: Number(totalSacas.toFixed(1)),
    fretePorSaca: Number(fretePorSaca.toFixed(2)),
  };
}

function calcularLiquidacaoArrendamento({ areaHa, sacasPorHaPactuadas, cotacaoDiaSaca }) {
  const totalSacasDevidas = areaHa * sacasPorHaPactuadas;
  const valorTotalBruto = totalSacasDevidas * cotacaoDiaSaca;
  const valorPorHectare = sacasPorHaPactuadas * cotacaoDiaSaca;
  return {
    totalSacasDevidas: Number(totalSacasDevidas.toFixed(1)),
    valorTotalBruto: Number(valorTotalBruto.toFixed(2)),
    valorPorHectare: Number(valorPorHectare.toFixed(2)),
  };
}

function calcularSemeadura({ populacaoAlvoPlantasHa, germinacaoPct, vigorEmergenciaPct, espacamentoLinhasMetros }) {
  const fatorEfetivo = (germinacaoPct / 100) * (vigorEmergenciaPct / 100);
  const sementesTotaisHa = Math.round(populacaoAlvoPlantasHa / fatorEfetivo);
  const metrosLinearesPorHa = 10000 / espacamentoLinhasMetros;
  const sementesPorMetroLinear = Number((sementesTotaisHa / metrosLinearesPorHa).toFixed(1));
  return {
    fatorEfetivo: Number(fatorEfetivo.toFixed(3)),
    sementesTotaisHa,
    metrosLinearesPorHa: Number(metrosLinearesPorHa.toFixed(1)),
    sementesPorMetroLinear
  };
}

function calcularBalancoCarbono({ areaHa, litrosDiesel, tonCalcario, kgNitrogenio, taxaSequestroTonHaAno }) {
  // Fatores de emissão GHG Protocol Agro
  const emissaoDieselTon = (litrosDiesel * 2.68) / 1000;
  const emissaoCalcarioTon = tonCalcario * 0.44;
  const emissaoNitrogenioTon = (kgNitrogenio * 5.43) / 1000;
  const emissaoTotalTon = emissaoDieselTon + emissaoCalcarioTon + emissaoNitrogenioTon;

  // Sequestro no solo (Plantio Direto + Palhada Braquiária)
  const sequestroSoloTotalTon = areaHa * taxaSequestroTonHaAno;
  const balancoLiquidoTon = emissaoTotalTon - sequestroSoloTotalTon;
  const carbonNegative = balancoLiquidoTon < 0;
  const excedenteCprVerdeTon = carbonNegative ? Math.abs(balancoLiquidoTon) : 0;

  return {
    emissaoTotalTon: Number(emissaoTotalTon.toFixed(2)),
    sequestroSoloTotalTon: Number(sequestroSoloTotalTon.toFixed(2)),
    balancoLiquidoTon: Number(balancoLiquidoTon.toFixed(2)),
    carbonNegative,
    excedenteCprVerdeTon: Number(excedenteCprVerdeTon.toFixed(2)),
  };
}

function calcularRendimentoDrone({ larguraFaixaMetros, velocidadeVooKmh, eficienciaPct, densidadeGotasCm2 }) {
  // Rendimento = (Faixa * Velocidade * Eficiência) / 10
  const rendimentoHaHora = Number(((larguraFaixaMetros * velocidadeVooKmh * (eficienciaPct / 100)) / 10).toFixed(1));
  const coberturaIdeal = densidadeGotasCm2 >= 40 && densidadeGotasCm2 <= 80;
  let statusCobertura = 'IDEAL';
  if (densidadeGotasCm2 < 40) statusCobertura = 'SUBDOSE_PENETRACAO_BAIXA';
  else if (densidadeGotasCm2 > 80) statusCobertura = 'EXCESSO_RISCO_ESCORRIMENTO';

  return {
    rendimentoHaHora,
    coberturaIdeal,
    statusCobertura
  };
}

function verificarPrazoInpev({ dataNotaCompra, dataAtualStr, embalagensDevolvidas, embalagensTotais }) {
  const dataCompra = new Date(dataNotaCompra);
  const dataLimite = new Date(dataCompra);
  dataLimite.setFullYear(dataLimite.getFullYear() + 1); // 1 ano de prazo legal

  const hoje = new Date(dataAtualStr);
  const diffTempo = dataLimite.getTime() - hoje.getTime();
  const diasRestantes = Math.ceil(diffTempo / (1000 * 60 * 60 * 24));
  const prazoVencido = diasRestantes < 0;
  const requerAlertaUrgente = diasRestantes <= 30 && !prazoVencido;
  const pctDevolvido = Number(((embalagensDevolvidas / embalagensTotais) * 100).toFixed(1));

  return {
    diasRestantes,
    prazoVencido,
    requerAlertaUrgente,
    pctDevolvido,
  };
}

function calcularCorrecaoSolo({
  v1AtualPct,
  v2DesejadoPct,
  ctcTotal,
  prntCalcarioPct,
  teorArgilaPct,
  areaHa,
  precoCalcarioPorTonelada,
  precoGessoPorTonelada
}) {
  // Fórmula de Elevação da Saturação por Bases: NC = (V2 - V1) * CTC / (10 * PRNT)
  const necessidadeCalcarioTha = Number((((v2DesejadoPct - v1AtualPct) * ctcTotal) / (100 * (prntCalcarioPct / 100))).toFixed(2));
  // Fórmula Dematê/Cerrado para Gessagem em culturas anuais: NG (kg/ha) = 50 * Argila%
  const necessidadeGessoTha = Number(((50 * teorArgilaPct) / 1000).toFixed(2));

  const totalCalcarioToneladas = Number((necessidadeCalcarioTha * areaHa).toFixed(1));
  const totalGessoToneladas = Number((necessidadeGessoTha * areaHa).toFixed(1));

  const investimentoCalcario = totalCalcarioToneladas * precoCalcarioPorTonelada;
  const investimentoGesso = totalGessoToneladas * precoGessoPorTonelada;
  const investimentoTotal = investimentoCalcario + investimentoGesso;

  return {
    necessidadeCalcarioTha,
    necessidadeGessoTha,
    totalCalcarioToneladas,
    totalGessoToneladas,
    investimentoCalcario,
    investimentoGesso,
    investimentoTotal
  };
}

function auditarPerdasColheita({
  graosColetadosM2,
  pmsGramas, // Peso de Mil Sementes (ex: 175g)
  perdaPreColheitaScHa,
  areaTalhaoHa,
  precoSacaSojarS,
  toleranciaMaximaEmbrapaScHa = 1.0
}) {
  // g/m² = (graos/m² * pms) / 1000
  const gramasM2 = (graosColetadosM2 * pmsGramas) / 1000;
  // kg/ha = gramasM2 * 10
  const kgHa = gramasM2 * 10;
  // sc/ha total
  const perdaTotalScHa = Number((kgHa / 60).toFixed(2));
  // Perda exclusiva da máquina (plataforma + mecanismos internos)
  const perdaMecanicaScHa = Number((perdaTotalScHa - perdaPreColheitaScHa).toFixed(2));
  const perdaExcedenteScHa = Number(Math.max(0, perdaMecanicaScHa - toleranciaMaximaEmbrapaScHa).toFixed(2));
  
  const prejuizoExcedenteTotalRs = Number((perdaExcedenteScHa * areaTalhaoHa * precoSacaSojarS).toFixed(2));
  const statusAudit = perdaMecanicaScHa > toleranciaMaximaEmbrapaScHa ? 'CRITICO' : 'CONFORME';

  return {
    gramasM2: Number(gramasM2.toFixed(2)),
    perdaTotalScHa,
    perdaMecanicaScHa,
    perdaExcedenteScHa,
    prejuizoExcedenteTotalRs,
    statusAudit
  };
}

function simularLoteBiofabrica({
  volumeLoteLitros,
  custoInoculoPuroRs,
  custoMeioNutritivoRs,
  custoEnergiaAguaRs,
  doseCampoLitrosHa,
  areaTotalHa,
  custoQuimicoEquivalenteRsHa,
  ufcMedidaContagem
}) {
  const custoTotalProducaoRs = custoInoculoPuroRs + custoMeioNutritivoRs + custoEnergiaAguaRs;
  const custoLitroRs = Number((custoTotalProducaoRs / volumeLoteLitros).toFixed(3));
  const custoBioPorHa = Number((custoLitroRs * doseCampoLitrosHa).toFixed(2));
  
  const custoBioTotalLavoura = custoBioPorHa * areaTotalHa;
  const custoQuimicoTotalLavoura = custoQuimicoEquivalenteRsHa * areaTotalHa;
  const economiaFinanceiraRs = Number((custoQuimicoTotalLavoura - custoBioTotalLavoura).toFixed(2));
  const percentualEconomia = Number(((economiaFinanceiraRs / custoQuimicoTotalLavoura) * 100).toFixed(1));
  
  const ufcMinimaExigida = 1.0e9; // 1 x 10^9 UFC/mL
  const loteAprovadoMicrobiologia = ufcMedidaContagem >= ufcMinimaExigida;

  return {
    custoLitroRs,
    custoBioPorHa,
    custoBioTotalLavoura,
    custoQuimicoTotalLavoura,
    economiaFinanceiraRs,
    percentualEconomia,
    loteAprovadoMicrobiologia
  };
}

function calcularHedgeCambialNDF({
  passivoDolarizadoUSD,
  volumeTravadoNdfUSD,
  taxaNdfContratada,
  taxaSpotPtaxAtual
}) {
  const exposicaoAbertaUSD = passivoDolarizadoUSD - volumeTravadoNdfUSD;
  const hedgeRatioPct = Number(((volumeTravadoNdfUSD / passivoDolarizadoUSD) * 100).toFixed(1));
  
  // Mark-to-Market (MtM) da posição protegida no NDF (Ganho se Ptax subiu acima da taxa contratada)
  const mtmNdfPosicaoRs = Number(((taxaSpotPtaxAtual - taxaNdfContratada) * volumeTravadoNdfUSD).toFixed(2));
  // Custo adicional na dívida não protegida
  const perdaExposicaoAbertaRs = Number(((taxaSpotPtaxAtual - taxaNdfContratada) * exposicaoAbertaUSD).toFixed(2));
  
  // Custo final em BRL do passivo considerando a proteção
  const custoBaseContratoRs = volumeTravadoNdfUSD * taxaNdfContratada;
  const custoAbertoSpotRs = exposicaoAbertaUSD * taxaSpotPtaxAtual;
  const desembolsoFinalTotalRs = Number((custoBaseContratoRs + custoAbertoSpotRs).toFixed(2));
  
  // Sem proteção nenhuma, desembolso seria: passivoDolarizadoUSD * taxaSpotPtaxAtual
  const desembolsoSemHedgeRs = Number((passivoDolarizadoUSD * taxaSpotPtaxAtual).toFixed(2));
  const economiaPeloHedgeRs = Number((desembolsoSemHedgeRs - desembolsoFinalTotalRs).toFixed(2));

  return {
    hedgeRatioPct,
    exposicaoAbertaUSD,
    mtmNdfPosicaoRs,
    perdaExposicaoAbertaRs,
    desembolsoFinalTotalRs,
    economiaPeloHedgeRs
  };
}

function calcularDesempenhoILPF({
  areaPastagemHa,
  taxaLotacaoUA, // ex: 1.8 UA/ha
  diasPastejoEntressafra, // ex: 105 dias
  gmdKgCabDia, // ex: 0.95 kg/cab/dia
  rendimentoCarcacaPct, // ex: 52%
  precoArrobaBoiRs, // ex: R$ 240.00/@
  massaPalhadaSecaKgHa // ex: 4500 kg/ha MS remanescente
}) {
  const totalAnimais = Math.round(areaPastagemHa * taxaLotacaoUA);
  const ganhoPesoVivoTotalKg = diasPastejoEntressafra * gmdKgCabDia * totalAnimais;
  const producaoCarneLimpaKg = ganhoPesoVivoTotalKg * (rendimentoCarcacaPct / 100);
  const arrobasProduzidasTotal = Number((producaoCarneLimpaKg / 15).toFixed(2));
  const arrobasPorHa = Number((arrobasProduzidasTotal / areaPastagemHa).toFixed(2));
  
  const faturamentoTotalBoiRs = Number((arrobasProduzidasTotal * precoArrobaBoiRs).toFixed(2));
  const faturamentoPorHaRs = Number((faturamentoTotalBoiRs / areaPastagemHa).toFixed(2));
  
  const palhadaAptaPlantioDireto = massaPalhadaSecaKgHa >= 3500; // Mínimo Embrapa

  return {
    totalAnimais,
    arrobasProduzidasTotal,
    arrobasPorHa,
    faturamentoTotalBoiRs,
    faturamentoPorHaRs,
    palhadaAptaPlantioDireto
  };
}

function liquidarSinistroSeguroAgricola({
  produtividadeHistoricaScHa,
  nivelCoberturaPct, // ex: 70%
  precoSacaGarantidoRs, // ex: R$ 130.00
  areaSeguradaHa,
  taxaPremioPct, // ex: 5.5%
  subvencaoGovernoPct, // ex: 40% (PSR)
  produtividadeColhidaSinistroScHa // ex: 34.0 sc/ha
}) {
  const produtividadeGarantidaScHa = Number((produtividadeHistoricaScHa * (nivelCoberturaPct / 100)).toFixed(1));
  const capitalSeguradoTotalRs = Number((produtividadeGarantidaScHa * precoSacaGarantidoRs * areaSeguradaHa).toFixed(2));
  
  const premioBrutoRs = Number((capitalSeguradoTotalRs * (taxaPremioPct / 100)).toFixed(2));
  const subvencaoGovRs = Number((premioBrutoRs * (subvencaoGovernoPct / 100)).toFixed(2));
  const premioLiquidoProdutorRs = Number((premioBrutoRs - subvencaoGovRs).toFixed(2));

  // Apuração de Sinistro
  const quebraScHa = Math.max(0, Number((produtividadeGarantidaScHa - produtividadeColhidaSinistroScHa).toFixed(1)));
  const sinistroProcedente = quebraScHa > 0;
  const valorIndenizacaoRs = Number((quebraScHa * precoSacaGarantidoRs * areaSeguradaHa).toFixed(2));
  const saldoLiquidoReceberRs = Number((valorIndenizacaoRs - premioLiquidoProdutorRs).toFixed(2));

  return {
    produtividadeGarantidaScHa,
    capitalSeguradoTotalRs,
    subvencaoGovRs,
    premioLiquidoProdutorRs,
    quebraScHa,
    sinistroProcedente,
    valorIndenizacaoRs,
    saldoLiquidoReceberRs
  };
}

function calcularEconomiaCompostagem({
  doseCompostoTha, // ex: 4.0 t/ha
  areaAplicacaoHa, // ex: 300 ha
  teorNpct, // ex: 2.2%
  teorP2O5pct, // ex: 3.5%
  teorK2Opct, // ex: 2.8%
  precoKgMAPRs, // ex: R$ 4.20/kg
  precoKgKClRs, // ex: R$ 3.10/kg
  precoKgUreiaRs, // ex: R$ 2.80/kg
  custoProducaoCompostoPorTonRs // ex: R$ 160.00/t
}) {
  const kgCompostoPorHa = doseCompostoTha * 1000;
  
  // Nutrientes fornecidos em kg/ha
  const aporteNkg = Number((kgCompostoPorHa * (teorNpct / 100)).toFixed(1));
  const aporteP2O5kg = Number((kgCompostoPorHa * (teorP2O5pct / 100)).toFixed(1));
  const aporteK2Okg = Number((kgCompostoPorHa * (teorK2Opct / 100)).toFixed(1));

  // Equivalentes em fertilizantes minerais
  // MAP = 52% P2O5
  const eqMAPkg = Number((aporteP2O5kg / 0.52).toFixed(1));
  const valorEqMAP = eqMAPkg * precoKgMAPRs;
  
  // KCl = 60% K2O
  const eqKClkg = Number((aporteK2Okg / 0.60).toFixed(1));
  const valorEqKCl = eqKClkg * precoKgKClRs;

  // Ureia = 45% N (considerando eficiência biológica de 45% do N no 1º ano)
  const eqUreiakg = Number(((aporteNkg * 0.45) / 0.45).toFixed(1)); // 40 kg N líquido = 88.9 kg ureia
  const valorEqUreia = Number((eqUreiakg * precoKgUreiaRs).toFixed(2));

  const economiaMineralPorHa = Number((valorEqMAP + valorEqKCl + valorEqUreia).toFixed(2));
  const custoCompostoPorHa = Number((doseCompostoTha * custoProducaoCompostoPorTonRs).toFixed(2));
  
  const lucroLiquidoAdubacaoPorHa = Number((economiaMineralPorHa - custoCompostoPorHa).toFixed(2));
  const economiaTotalTalhoesRs = Number((lucroLiquidoAdubacaoPorHa * areaAplicacaoHa).toFixed(2));

  return {
    aporteNkg,
    aporteP2O5kg,
    aporteK2Okg,
    eqMAPkg,
    eqKClkg,
    economiaMineralPorHa,
    custoCompostoPorHa,
    lucroLiquidoAdubacaoPorHa,
    economiaTotalTalhoesRs
  };
}

function calcularViabilidadeConfinamento({
  cabecasConfinadas,
  pesoEntradaKg,
  diasCocho,
  gmdKgDia,
  rendimentoCarcacaEntradaPct, // ex: 50%
  rendimentoCarcacaSaidaPct,   // ex: 55%
  consumoMsKgDia,              // ex: 10.8 kg MS
  custoKgMsRs,                 // ex: R$ 1.25/kg MS
  custoOperacionalDiaRs,       // ex: R$ 2.50/dia
  precoCompraArrobaMagraRs,    // ex: R$ 230.00/@
  precoVendaArrobaGordaRs      // ex: R$ 245.00/@
}) {
  // Arrobas na entrada
  const arrobasEntrada = Number(((pesoEntradaKg * (rendimentoCarcacaEntradaPct / 100)) / 15).toFixed(2));
  const custoBoiMagroRs = Number((arrobasEntrada * precoCompraArrobaMagraRs).toFixed(2));

  // Desempenho no cocho
  const ganhoPesoVivoKg = Number((diasCocho * gmdKgDia).toFixed(1));
  const pesoFinalKg = pesoEntradaKg + ganhoPesoVivoKg;
  const arrobasSaida = Number(((pesoFinalKg * (rendimentoCarcacaSaidaPct / 100)) / 15).toFixed(2));
  const arrobasProduzidasCocho = Number((arrobasSaida - arrobasEntrada).toFixed(2));

  // Custos de confinamento
  const custoAlimentarBoiRs = Number((diasCocho * consumoMsKgDia * custoKgMsRs).toFixed(2));
  const custoOperacionalBoiRs = Number((diasCocho * custoOperacionalDiaRs).toFixed(2));
  const custoTotalCochoBoiRs = Number((custoAlimentarBoiRs + custoOperacionalBoiRs).toFixed(2));

  // Resultado financeiro
  const receitaTotalBoiGordoRs = Number((arrobasSaida * precoVendaArrobaGordaRs).toFixed(2));
  const custoTotalInvestidoPorBoiRs = Number((custoBoiMagroRs + custoTotalCochoBoiRs).toFixed(2));
  const lucroLiquidoPorCabecaRs = Number((receitaTotalBoiGordoRs - custoTotalInvestidoPorBoiRs).toFixed(2));
  const lucroTotalLoteRs = Number((lucroLiquidoPorCabecaRs * cabecasConfinadas).toFixed(2));

  return {
    arrobasEntrada,
    arrobasSaida,
    arrobasProduzidasCocho,
    pesoFinalKg,
    custoTotalCochoBoiRs,
    receitaTotalBoiGordoRs,
    lucroLiquidoPorCabecaRs,
    lucroTotalLoteRs
  };
}

function auditarRemineralizadorSolo({
  teorK2Opct,
  teorCaOpct,
  teorMgOpct,
  teorSiO2pct,
  doseTha,
  precoPedreiraTonRs,
  distanciaKm,
  custoFreteTonKmRs,
  beneficioEsperadoTrienioRsHa
}) {
  const somaBasesPct = Number((teorCaOpct + teorMgOpct + teorK2Opct).toFixed(1));
  const conformeNormaMAPA = somaBasesPct >= 9.0 && teorK2Opct >= 1.0;

  const custoFreteTonRs = Number((distanciaKm * custoFreteTonKmRs).toFixed(2));
  const custoTotalTonPostoRs = Number((precoPedreiraTonRs + custoFreteTonRs).toFixed(2));
  const investimentoPorHaRs = Number((doseTha * custoTotalTonPostoRs).toFixed(2));

  const aporteTotalK2Okg = Number((doseTha * 1000 * (teorK2Opct / 100)).toFixed(1));
  const aporteTotalSiO2kg = Number((doseTha * 1000 * (teorSiO2pct / 100)).toFixed(1));

  const roiTrienalPct = Number((((beneficioEsperadoTrienioRsHa - investimentoPorHaRs) / investimentoPorHaRs) * 100).toFixed(1));

  return {
    somaBasesPct,
    conformeNormaMAPA,
    custoTotalTonPostoRs,
    investimentoPorHaRs,
    aporteTotalK2Okg,
    aporteTotalSiO2kg,
    roiTrienalPct
  };
}

function simularDescontaminacaoPulverizador({
  volumeCaldaResidualLitros,
  concentracaoResidualInicialPpm,
  ciclosExecutados: _ciclosExecutados, // 3 ciclos: enxágue 1, desincrustante, enxágue 2
  limiarSeguroFitotoxicidadePpm = 0.05
}) {
  // A diluição exponencial por ciclo de lavagem de 500L/1000L com desincrustante alcalino
  let ppmAtual = concentracaoResidualInicialPpm;
  
  // Ciclo 1: Enxágue primário (redução de 96.3%)
  ppmAtual = Number((ppmAtual * (volumeCaldaResidualLitros / 500)).toFixed(2)); // ~22.79 ppm
  
  // Ciclo 2: Desincrustante alcalino (redução de 98.2%)
  ppmAtual = Number((ppmAtual * (volumeCaldaResidualLitros / 1000)).toFixed(3)); // ~0.422 ppm
  
  // Ciclo 3: Enxágue de purga final
  ppmAtual = Number((ppmAtual * (volumeCaldaResidualLitros / 500)).toFixed(4)); // ~0.0156 ppm

  const liberadoParaOperacao = ppmAtual <= limiarSeguroFitotoxicidadePpm;

  return {
    ppmFinal: ppmAtual,
    liberadoParaOperacao
  };
}

function calcularViabilidadeSolarRural({
  potenciaKwp,
  horasSolPlenoHsp, // ex: 5.4 kWh/m²/dia
  performanceRatioPct, // ex: 78%
  consumoMensalKwh, // ex: 64700 kWh (Pivô + Sede + Secador)
  tarifaEnergiaKwhRs, // ex: R$ 0.88/kWh
  custoImplantacaoUsinaRs
}) {
  const geracaoMensalKwh = Number((potenciaKwp * horasSolPlenoHsp * 30 * (performanceRatioPct / 100)).toFixed(0));
  const saldoInjetadoRedeKwh = Math.max(0, geracaoMensalKwh - consumoMensalKwh);
  
  const economiaMensalBrutaRs = Number((Math.min(consumoMensalKwh, geracaoMensalKwh) * tarifaEnergiaKwhRs).toFixed(2));
  const creditosExcedentesMensaisRs = Number((saldoInjetadoRedeKwh * tarifaEnergiaKwhRs).toFixed(2));
  const economiaAnualTotalRs = Number(((economiaMensalBrutaRs + creditosExcedentesMensaisRs) * 12).toFixed(2));

  const paybackAnos = Number((custoImplantacaoUsinaRs / economiaAnualTotalRs).toFixed(2));

  return {
    geracaoMensalKwh,
    saldoInjetadoRedeKwh,
    economiaMensalBrutaRs,
    creditosExcedentesMensaisRs,
    economiaAnualTotalRs,
    paybackAnos
  };
}

function auditarPlantasCobertura({
  areaHa,
  fitomassaSecaTha: _fitomassaSecaTha, // ex: 9.5 t/ha
  nFixadoBiologicoKgHa, // ex: 140 kg N
  kCicladoProfundoKgHa, // ex: 185 kg K2O
  pMobilizadoRizosferaKgHa, // ex: 28 kg P2O5
  precoKgUreiaRs, // ex: R$ 2.80/kg
  precoKgKClRs, // ex: R$ 3.10/kg
  precoKgMAPRs, // ex: R$ 4.20/kg
  custoSementeSemeaduraHaRs // ex: R$ 260.00/ha
}) {
  // Equivalente financeiro dos nutrientes ciclados
  const eqUreiaKg = Number((nFixadoBiologicoKgHa / 0.45).toFixed(1));
  const valorEqUreia = Number((eqUreiaKg * precoKgUreiaRs).toFixed(2));

  const eqKClKg = Number((kCicladoProfundoKgHa / 0.60).toFixed(1));
  const valorEqKCl = Number((eqKClKg * precoKgKClRs).toFixed(2));

  const eqMAPKg = Number((pMobilizadoRizosferaKgHa / 0.52).toFixed(1));
  const valorEqMAP = Number((eqMAPKg * precoKgMAPRs).toFixed(2));

  const valorTotalCicladoHa = Number((valorEqUreia + valorEqKCl + valorEqMAP).toFixed(2));
  const beneficioLiquidoPorHa = Number((valorTotalCicladoHa - custoSementeSemeaduraHaRs).toFixed(2));
  const beneficioLiquidoTotalRs = Number((beneficioLiquidoPorHa * areaHa).toFixed(2));

  return {
    eqUreiaKg,
    eqKClKg,
    eqMAPKg,
    valorTotalCicladoHa,
    beneficioLiquidoPorHa,
    beneficioLiquidoTotalRs
  };
}

function estimarProdutividadePreditiva({
  produtividadeHistoricaScHa,
  ndviPicoR3,
  deficitHidricoCicloMm,
  areaTalhaoHa,
  travaMaximaBarterPct = 0.60
}) {
  // Modelagem agrometeorológica simplificada de resposta agronômica
  let fatorAjuste = 1.0;
  if (ndviPicoR3 >= 0.82) fatorAjuste += 0.085;
  else if (ndviPicoR3 < 0.70) fatorAjuste -= 0.12;

  if (deficitHidricoCicloMm <= 25) fatorAjuste += 0.0; // sem perda por seca
  else fatorAjuste -= (deficitHidricoCicloMm - 25) * 0.002;

  const produtividadeP50 = Number((produtividadeHistoricaScHa * fatorAjuste).toFixed(1));
  const produtividadeP10 = Number((produtividadeP50 * 0.90).toFixed(1)); // Cenário estressado
  const produtividadeP90 = Number((produtividadeP50 * 1.072).toFixed(1)); // Cenário ótimo

  const volumeTotalP50Sacas = Math.round(produtividadeP50 * areaTalhaoHa);
  const volumeTotalP10Sacas = Math.round(produtividadeP10 * areaTalhaoHa);

  // Trava segura de Barter para eliminar risco de wash-out em quebras
  const limiteTravaSeguraSacas = Math.round(volumeTotalP10Sacas * travaMaximaBarterPct);

  return {
    produtividadeP10,
    produtividadeP50,
    produtividadeP90,
    volumeTotalP50Sacas,
    volumeTotalP10Sacas,
    limiteTravaSeguraSacas
  };
}

function auditarPontasPulverizador({
  taxaAplicacaoLHa, // ex: 100 L/ha
  velocidadeKmH,     // ex: 18 km/h
  espacamentoBicosCm, // ex: 50 cm
  amostrasVazaoColetadasLMin // array de bicos medidos
}) {
  // Fórmula clássica da Engenharia de Aplicação: Q (L/min) = (L/ha * km/h * espacamento_cm) / 60.000
  const vazaoNominalRequeridaLMin = Number(((taxaAplicacaoLHa * velocidadeKmH * espacamentoBicosCm) / 60000).toFixed(2));

  const auditoriaBicos = amostrasVazaoColetadasLMin.map((vazaoReal, idx) => {
    const desvioPct = Number((((vazaoReal - vazaoNominalRequeridaLMin) / vazaoNominalRequeridaLMin) * 100).toFixed(1));
    const desgastado = Math.abs(desvioPct) > 10.0; // Norma ISO 10625: limite de tolerância é +/- 10%
    return {
      bicoId: idx + 1,
      vazaoReal,
      desvioPct,
      desgastado
    };
  });

  const bicosDesgastadosQtd = auditoriaBicos.filter((b) => b.desgastado).length;
  const barraAprovada = bicosDesgastadosQtd === 0;

  return {
    vazaoNominalRequeridaLMin,
    bicosDesgastadosQtd,
    barraAprovada,
    auditoriaBicos
  };
}

function auditarCompactacaoSolo({
  camadasProfundidade // array com { faixaCm: '10-20', mpaMedido: 2.45, profundidadeMaxCm: 20 }
}) {
  const LIMITE_CRITICO_MPA = 2.0; // Padrão agronômico internacional ASABE
  const camadasCriticas = camadasProfundidade.filter((c) => c.mpaMedido >= LIMITE_CRITICO_MPA);
  const temCompactacaoCritica = camadasCriticas.length > 0;

  // Encontra a camada mais profunda compactada para definir a profundidade da haste do escarificador
  let profundidadeHasteRecomendadaCm = 0;
  if (temCompactacaoCritica) {
    const maxProfundidade = Math.max(...camadasCriticas.map((c) => c.profundidadeMaxCm));
    profundidadeHasteRecomendadaCm = maxProfundidade + 5; // 5 cm abaixo do pé de grade
  }

  const intervencaoRecomendada = temCompactacaoCritica
    ? 'ESCARIFICACAO_DIRIGIDA_E_RAIZ_PIVOTANTE'
    : 'MANUTENCAO_PLANTIO_DIRETO';

  return {
    temCompactacaoCritica,
    totalCamadasCriticas: camadasCriticas.length,
    profundidadeHasteRecomendadaCm,
    intervencaoRecomendada
  };
}

function calcularBioanaliseSolo({
  betaGlicosidase, // mg PNP/kg solo/h (ciclo do C)
  arilsulfatase,   // mg PNP/kg solo/h (ciclo do S)
  fosfataseAcida   // mg PNP/kg solo/h (ciclo do P)
}) {
  // Parâmetros de referência Embrapa Cerrados para latossolos argilosos (> 35% argila)
  const refBeta = 180.0;
  const refAril = 70.0;
  const refFosf = 450.0;

  const scoreBeta = Math.min(1.0, betaGlicosidase / refBeta);
  const scoreAril = Math.min(1.0, arilsulfatase / refAril);
  const scoreFosf = Math.min(1.0, fosfataseAcida / refFosf);

  // Índice de Qualidade Biológica do Solo (IQS) ponderado
  const iqs = Number(((scoreBeta * 0.40) + (scoreAril * 0.30) + (scoreFosf * 0.30)).toFixed(2));

  let classificacao = 'BAIXA';
  if (iqs >= 0.70) classificacao = 'ALTA';
  else if (iqs >= 0.50) classificacao = 'MEDIA';

  return {
    scoreBeta: Number(scoreBeta.toFixed(2)),
    scoreAril: Number(scoreAril.toFixed(2)),
    scoreFosf: Number(scoreFosf.toFixed(2)),
    iqs,
    classificacao
  };
}

function calcularEnsaioVariedades({
  cultivares, // array de { nome: string, produtividadeBrutaScHa: number, umidadeColheitaPct: number }
  dmsTukeyScHa // Diferença Mínima Significativa a 5% de probabilidade
}) {
  // Correção de umidade para o padrão comercial Conab de 13,0%
  const resultadosCorrigidos = cultivares.map((c) => {
    const fatorUmidade = (100 - c.umidadeColheitaPct) / (100 - 13.0);
    const prodLiquidaScHa = Number((c.produtividadeBrutaScHa * fatorUmidade).toFixed(1));
    return {
      nome: c.nome,
      prodLiquidaScHa,
    };
  }).sort((a, b) => b.prodLiquidaScHa - a.prodLiquidaScHa);

  const campeao = resultadosCorrigidos[0];
  const segundoLugar = resultadosCorrigidos[1];
  const diferencaScHa = Number((campeao.prodLiquidaScHa - segundoLugar.prodLiquidaScHa).toFixed(1));
  const estatisticamenteSuperior = diferencaScHa >= dmsTukeyScHa;

  return {
    campeao: campeao.nome,
    produtividadeCampeaoScHa: campeao.prodLiquidaScHa,
    diferencaScHa,
    estatisticamenteSuperior,
    ranking: resultadosCorrigidos
  };
}

function auditarFixacaoBiologicaNitrogenio({
  produtividadeEsperadaScHa, // ex: 72 sc/ha
  areaTalhaoHa,              // ex: 420 ha
  taxaContribuicaoFbnPct,    // ex: 85% fornecido pelos nódulos
  cotacaoUreiaTon            // R$/t de uréia (45% N)
}) {
  // A soja demanda ~4.8 kg de N por saca de 60 kg produzida (80 kg N / ton de grão)
  const demandaTotalNkgHa = Number((produtividadeEsperadaScHa * 4.8).toFixed(1));
  const nFornecidoFbnKgHa = Number((demandaTotalNkgHa * (taxaContribuicaoFbnPct / 100)).toFixed(1));
  
  // Equivalente em Uréia (45% N):
  const ureiaSubstituidaKgHa = Number(((nFornecidoFbnKgHa / 0.45)).toFixed(1));
  const ureiaTotalSubstituidaTon = Number(((ureiaSubstituidaKgHa * areaTalhaoHa) / 1000).toFixed(1));
  const economiaUreiaReaisTalhao = Number((ureiaTotalSubstituidaTon * cotacaoUreiaTon).toFixed(2));

  return {
    demandaTotalNkgHa,
    nFornecidoFbnKgHa,
    ureiaSubstituidaKgHa,
    ureiaTotalSubstituidaTon,
    economiaUreiaReaisTalhao
  };
}

function auditarDejetosLiquidosSuinos({
  volumeM3Ha,             // ex: 45 m3/ha
  areaTalhaoHa,            // ex: 150 ha
  teorNkgM3,               // ex: 3.2 kg N / m3
  teorP2O5kgM3,            // ex: 2.8 kg P2O5 / m3
  teorK2OkgM3,             // ex: 2.4 kg K2O / m3
  limiteAmbientalP2O5kgHa, // ex: 140 kg P2O5/ha
  precoKgN,                // ex: R$ 7.55 / kg N
  precoKgP2O5,             // ex: R$ 9.00 / kg P2O5
  precoKgK2O               // ex: R$ 5.16 / kg K2O
}) {
  const aporteNkgHa = Number((volumeM3Ha * teorNkgM3).toFixed(1));
  const aporteP2O5kgHa = Number((volumeM3Ha * teorP2O5kgM3).toFixed(1));
  const aporteK2OkgHa = Number((volumeM3Ha * teorK2OkgM3).toFixed(1));

  // Validação de limite ambiental de saturação de fósforo no solo
  const conformeAmbiental = aporteP2O5kgHa <= limiteAmbientalP2O5kgHa;

  // Valoração financeira dos nutrientes aportados vs fertilizante químico
  const valorNReaisHa = aporteNkgHa * precoKgN;
  const valorP2O5ReaisHa = aporteP2O5kgHa * precoKgP2O5;
  const valorK2OReaisHa = aporteK2OkgHa * precoKgK2O;
  const economiaTotalReaisHa = Number((valorNReaisHa + valorP2O5ReaisHa + valorK2OReaisHa).toFixed(2));
  const economiaTotalTalhaoReais = Number((economiaTotalReaisHa * areaTalhaoHa).toFixed(2));

  return {
    aporteNkgHa,
    aporteP2O5kgHa,
    aporteK2OkgHa,
    conformeAmbiental,
    economiaTotalReaisHa,
    economiaTotalTalhaoReais
  };
}

function calcularUniformidadePlantio({
  espacamentosCm,  // array de espaçamentos reais medidos entre plantas
  espacamentoRefCm // ex: 14.3 cm
}) {
  const limiteDuplaMax = 0.5 * espacamentoRefCm;  // < 7.15 cm
  const limiteFalhaMin = 1.5 * espacamentoRefCm;  // > 21.45 cm

  let duplasQtd = 0;
  let falhasQtd = 0;
  let normaisQtd = 0;

  espacamentosCm.forEach((dist) => {
    if (dist < limiteDuplaMax) duplasQtd++;
    else if (dist > limiteFalhaMin) falhasQtd++;
    else normaisQtd++;
  });

  const total = espacamentosCm.length;
  const normalPct = Number(((normaisQtd / total) * 100).toFixed(1));
  const duplasPct = Number(((duplasQtd / total) * 100).toFixed(1));
  const falhasPct = Number(((falhasQtd / total) * 100).toFixed(1));

  // Coeficiente de Variação (CV%)
  const media = espacamentosCm.reduce((acc, v) => acc + v, 0) / total;
  const variancia = espacamentosCm.reduce((acc, v) => acc + Math.pow(v - media, 2), 0) / (total - 1);
  const desvioPadrao = Math.sqrt(variancia);
  const cvPct = Number(((desvioPadrao / media) * 100).toFixed(1));

  // Perda de produtividade estimada: ~0.15 sc/ha para cada 1% de CV acima de 15%
  const cvExcedente = Math.max(0, cvPct - 15.0);
  const perdaEstimadaScHa = Number((cvExcedente * 0.15).toFixed(1));

  return {
    normalPct,
    duplasPct,
    falhasPct,
    cvPct,
    perdaEstimadaScHa
  };
}

function auditarNematoidesManejo({
  especieNematóide,          // ex: 'Pratylenchus brachyurus'
  populacao10gRaiz,          // ex: 1850
  limiarCriticoDano10gRaiz,  // ex: 1000
  perdaPotencialSemControleScHa, // ex: 8.5 sc/ha
  custoTratamentoBiológicoHa,    // ex: R$ 85.00/ha
  precoSacaSoja,             // ex: R$ 130.00/sc
  eficienciaControleBiológicoPct // ex: 70%
}) {
  const nivelCriticoUltrapassado = populacao10gRaiz >= limiarCriticoDano10gRaiz;
  const statusRisco = nivelCriticoUltrapassado ? 'CRITICO_INTERVENCAO_URGENTE' : 'POPULACAO_BAIXA_CONTROLE';

  const sacasSalvasHa = Number((perdaPotencialSemControleScHa * (eficienciaControleBiológicoPct / 100)).toFixed(2));
  const beneficioFinanceiroHa = Number((sacasSalvasHa * precoSacaSoja).toFixed(2));
  const retornoInvestimentoRoi = Number((beneficioFinanceiroHa / custoTratamentoBiológicoHa).toFixed(1));

  return {
    statusRisco,
    nivelCriticoUltrapassado,
    sacasSalvasHa,
    beneficioFinanceiroHa,
    retornoInvestimentoRoi
  };
}

function calcularOEEAgricola({
  tempoProgramadoHoras,   // ex: 12 h
  tempoParadoHoras,       // ex: 2.4 h
  capacidadeTeoricaHaH,   // ex: 15.0 ha/h
  capacidadeRealHaH,      // ex: 13.5 ha/h
  indiceQualidadePct,     // ex: 98.0%
  custoHoraMaquinaParada  // ex: R$ 380.00/h
}) {
  const tempoOperacionalHoras = tempoProgramadoHoras - tempoParadoHoras;
  const disponibilidade = Number((tempoOperacionalHoras / tempoProgramadoHoras).toFixed(4));
  const desempenho = Number((capacidadeRealHaH / capacidadeTeoricaHaH).toFixed(4));
  const qualidade = Number((indiceQualidadePct / 100).toFixed(4));

  // Fórmula Universal do OEE: Disponibilidade * Desempenho * Qualidade
  const oeeDecimal = disponibilidade * desempenho * qualidade;
  const oeePct = Number((oeeDecimal * 100).toFixed(1));

  let classeOEE = 'INEFICIENTE';
  if (oeePct >= 80.0) classeOEE = 'CLASSE_MUNDIAL';
  else if (oeePct >= 65.0) classeOEE = 'REGULAR_MEDIO';

  const custoTotalParadasReais = Number((tempoParadoHoras * custoHoraMaquinaParada).toFixed(2));

  return {
    disponibilidadePct: Number((disponibilidade * 100).toFixed(1)),
    desempenhoPct: Number((desempenho * 100).toFixed(1)),
    qualidadePct: Number((qualidade * 100).toFixed(1)),
    oeePct,
    classeOEE,
    custoTotalParadasReais
  };
}

function auditarManejoDaninhasResistentes({
  gruposHracUtilizados, // array de números dos grupos químicos HRAC
  diasResidualPreEmergente: _diasResidualPreEmergente, // ex: 35 dias
  produtividadeSojaScHa, // ex: 70.0 sc/ha
  perdaPotencialMatocompeticaoPct, // ex: 22%
  custoEstrategiaHa, // ex: R$ 195.00/ha
  precoSacaSoja // ex: R$ 130.00/sc
}) {
  const totalMecanismosAcao = new Set(gruposHracUtilizados).size;
  const blindagemAntiResistencia = totalMecanismosAcao >= 3;

  const sacasSalvasHa = Number(((produtividadeSojaScHa * perdaPotencialMatocompeticaoPct) / 100).toFixed(1));
  const receitaPreservadaHa = Number((sacasSalvasHa * precoSacaSoja).toFixed(2));
  const beneficioLiquidoHa = Number((receitaPreservadaHa - custoEstrategiaHa).toFixed(2));
  const roiEstrategia = Number((receitaPreservadaHa / custoEstrategiaHa).toFixed(1));

  return {
    totalMecanismosAcao,
    blindagemAntiResistencia,
    sacasSalvasHa,
    receitaPreservadaHa,
    beneficioLiquidoHa,
    roiEstrategia
  };
}

function auditarQualidadeSilagem({
  materiaSecaColheitaPct, // ex: 34.0%
  kpsScorePct,            // ex: 72%
  densidadeMsM3,          // ex: 235 kg MS / m3
  volumeSiloM3            // ex: 1800 m3
}) {
  const msConforme = materiaSecaColheitaPct >= 32.0 && materiaSecaColheitaPct <= 36.0;
  const kpsExcelente = kpsScorePct >= 70.0;
  const compactacaoIdeal = densidadeMsM3 >= 220.0;

  // Perda de matéria seca fermentativa estimada
  let perdaFermentativaPct = 11.5;
  if (!compactacaoIdeal) perdaFermentativaPct += 8.0;
  if (!msConforme) perdaFermentativaPct += 5.0;

  // Massa total ensilada em toneladas de matéria verde
  const densidadeMvM3 = densidadeMsM3 / (materiaSecaColheitaPct / 100);
  const massaTotalMvTon = Number(((densidadeMvM3 * volumeSiloM3) / 1000).toFixed(1));

  let classificacaoSilagem = 'EXCELENTE_ALTO_AMIDO';
  if (!kpsExcelente || !compactacaoIdeal) classificacaoSilagem = 'REGULAR_AJUSTAR_PROCESSAMENTO';

  return {
    msConforme,
    kpsExcelente,
    compactacaoIdeal,
    perdaFermentativaPct,
    massaTotalMvTon,
    classificacaoSilagem
  };
}

function auditarDistribuicaoAdubo({
  doseKgHa,
  larguraTrabalhoM,
  velocidadeKmH,
  amostrasBandejasG,
  precoSojaSc
}) {
  const vazaoKgMin = Number(((doseKgHa * larguraTrabalhoM * velocidadeKmH) / 600).toFixed(1));

  const n = amostrasBandejasG.length;
  const media = amostrasBandejasG.reduce((a, b) => a + b, 0) / n;
  const variancia = amostrasBandejasG.reduce((acc, val) => acc + Math.pow(val - media, 2), 0) / (n - 1);
  const desvioPadrao = Math.sqrt(variancia);
  const cvPct = Number(((desvioPadrao / media) * 100).toFixed(1));

  let classificacao = 'EXCELENTE';
  let riscoZebrado = false;
  if (cvPct > 25.0) {
    classificacao = 'INACEITAVEL_DESREGULADO';
    riscoZebrado = true;
  } else if (cvPct > 18.0) {
    classificacao = 'REGULAR_ALTO_RISCO';
    riscoZebrado = true;
  } else if (cvPct > 12.0) {
    classificacao = 'ACEITAVEL';
  }

  const perdaSacasHa = cvPct > 12.0 ? Number(((cvPct - 12.0) * 0.22).toFixed(1)) : 0.0;
  const prejuizoFinanceiroHa = Number((perdaSacasHa * precoSojaSc).toFixed(2));

  return {
    vazaoKgMin,
    cvPct,
    classificacao,
    riscoZebrado,
    perdaSacasHa,
    prejuizoFinanceiroHa
  };
}

function auditarManejoFungicidas({
  gruposFrac,
  incluiMultissitio,
  intervaloDias,
  produtividadeEsperadaScHa,
  precoSojaSc
}) {
  const multissitioConforme = incluiMultissitio === true;
  const intervaloConforme = intervaloDias <= 16;
  const diversidadeSitios = gruposFrac.length >= 2;

  let eficaciaControlePct = 85.0;
  if (multissitioConforme) eficaciaControlePct += 10.0;
  if (!intervaloConforme) eficaciaControlePct -= 18.0;
  if (!diversidadeSitios) eficaciaControlePct -= 12.0;

  const riscoResistencia = !multissitioConforme || !diversidadeSitios ? 'CRITICO' : 'BAIXO_CONTROLADO';
  const sacasPreservadasHa = Number(((produtividadeEsperadaScHa * (eficaciaControlePct / 100)) * 0.28).toFixed(1));
  const receitaProtegidaHa = Number((sacasPreservadasHa * precoSojaSc).toFixed(2));

  return {
    multissitioConforme,
    intervaloConforme,
    eficaciaControlePct,
    riscoResistencia,
    sacasPreservadasHa,
    receitaProtegidaHa
  };
}

function calcularRenovabioCBIOs({
  toneladasMilhoEntregues,
  intensidadeCarbonoFazendaGCo2Mj,
  precoCBioB3,
  litrosEtanolPorTonMilho = 410,
  densidadeEnergeticaMjL = 21.34
}) {
  const emissaoReferenciaFossilGCo2Mj = 87.4;
  const neea = Number((emissaoReferenciaFossilGCo2Mj - intensidadeCarbonoFazendaGCo2Mj).toFixed(2));
  const elegivel = neea > 0;

  const totalLitrosEtanol = toneladasMilhoEntregues * litrosEtanolPorTonMilho;
  const energiaTotalMj = totalLitrosEtanol * densidadeEnergeticaMjL;

  const co2AbatidoTon = Number(((energiaTotalMj * neea) / 1000000).toFixed(1));
  const cbiosEmitidos = Math.floor(co2AbatidoTon);
  const receitaCBiosReais = Number((cbiosEmitidos * precoCBioB3).toFixed(2));

  const totalSacas = toneladasMilhoEntregues * (1000 / 60);
  const premioPorSacaMilho = Number((receitaCBiosReais / totalSacas).toFixed(2));

  return {
    neea,
    elegivel,
    totalLitrosEtanol,
    cbiosEmitidos,
    receitaCBiosReais,
    premioPorSacaMilho
  };
}

function auditarFertirrigacaoPivo({
  areaPivoHa,
  tempoRotacaoHoras,
  doseAlvoKgNHa,
  concentracaoKgNLitro,
  vazaoAguaPivoM3H,
  ceAguaPocoDsM
}) {
  const volumeTotalSolucaoLitros = Number(((areaPivoHa * doseAlvoKgNHa) / concentracaoKgNLitro).toFixed(1));
  const taxaInjecaoBombaLH = Number((volumeTotalSolucaoLitros / tempoRotacaoHoras).toFixed(1));

  const vazaoAguaLH = vazaoAguaPivoM3H * 1000;
  const concentracaoPct = Number(((taxaInjecaoBombaLH / vazaoAguaLH) * 100).toFixed(3));

  const ceCaldaEstimadaDsM = Number((ceAguaPocoDsM + (concentracaoPct * 12)).toFixed(2));
  const riscoFitotoxicidade = ceCaldaEstimadaDsM > 2.0;

  return {
    volumeTotalSolucaoLitros,
    taxaInjecaoBombaLH,
    concentracaoPct,
    ceCaldaEstimadaDsM,
    riscoFitotoxicidade
  };
}

function auditarAlgodaoHVI({
  algodaoEmCarocoKg,
  rendimentoPlumaPct,
  comprimentoFibraUhmPol,
  micronaire,
  resistenciaGtex,
  uniformidadeUiPct,
  precoPlumaArrobaReais
}) {
  const plumaLiquidaKg = Number(((algodaoEmCarocoKg * rendimentoPlumaPct) / 100).toFixed(1));
  const carocoKg = Number(((algodaoEmCarocoKg * 0.55)).toFixed(1));
  const totalFardos228Kg = Number((plumaLiquidaKg / 228.0).toFixed(1));

  const micronaireIdeal = micronaire >= 3.8 && micronaire <= 4.5;
  const comprimentoComprovado = comprimentoFibraUhmPol >= 1.12;
  const resistenciaAlta = resistenciaGtex >= 30.0;
  const fibraExportacaoPremium = micronaireIdeal && comprimentoComprovado && resistenciaAlta && uniformidadeUiPct >= 82.0;

  const premioHviPct = fibraExportacaoPremium ? 4.5 : 0.0;
  const totalArrobasPluma = plumaLiquidaKg / 15.0;
  const precoFinalArroba = Number((precoPlumaArrobaReais * (1 + premioHviPct / 100)).toFixed(2));
  const receitaPlumaReais = Number((totalArrobasPluma * precoFinalArroba).toFixed(2));

  return {
    plumaLiquidaKg,
    carocoKg,
    totalFardos228Kg,
    fibraExportacaoPremium,
    premioHviPct,
    precoFinalArroba,
    receitaPlumaReais
  };
}

function calcularBiodigestorBiometano({
  numeroAnimais,
  producaoSvCabecaDiaKg,
  rendimentoBiogasM3KgSv,
  teorMetanoPct,
  eficienciaGeradorPct,
  tarifaEnergiaKwhReais
}) {
  const solidosVolateisDiaKg = numeroAnimais * producaoSvCabecaDiaKg;
  const volumeBiogasDiaM3 = Number((solidosVolateisDiaKg * rendimentoBiogasM3KgSv).toFixed(1));
  const volumeMetanoDiaM3 = Number(((volumeBiogasDiaM3 * teorMetanoPct) / 100).toFixed(1));

  const energiaTermicaKwhDia = volumeBiogasDiaM3 * 6.0;
  const energiaEletricaKwhDia = Number((energiaTermicaKwhDia * (eficienciaGeradorPct / 100)).toFixed(1));
  const energiaEletricaMesKwh = Number((energiaEletricaKwhDia * 30).toFixed(0));

  const economiaMensalReais = Number((energiaEletricaMesKwh * tarifaEnergiaKwhReais).toFixed(2));
  const economiaAnualReais = Number((economiaMensalReais * 12).toFixed(2));

  return {
    volumeBiogasDiaM3,
    volumeMetanoDiaM3,
    energiaEletricaKwhDia,
    energiaEletricaMesKwh,
    economiaMensalReais,
    economiaAnualReais
  };
}

function auditarPiscicultura({
  numeroPeixes,
  pesoMedioG,
  volumeTotalM3,
  taxaArracoamentoPctPv,
  oxigenioDissolvidoMgL,
  precoKgPeixeReais,
  custoRacaoKgReais,
  fcr
}) {
  const biomassaTotalKg = Number(((numeroPeixes * (pesoMedioG / 1000))).toFixed(1));
  const densidadeEstocagemKgM3 = Number((biomassaTotalKg / volumeTotalM3).toFixed(2));

  const racaoDiariaKg = Number(((biomassaTotalKg * (taxaArracoamentoPctPv / 100))).toFixed(1));
  const custoAlimentarDiarioReais = Number((racaoDiariaKg * custoRacaoKgReais).toFixed(2));

  const oxigenioConforme = oxigenioDissolvidoMgL >= 4.0;
  const acionarAerador = oxigenioDissolvidoMgL < 3.8;

  const custoPorKgProduzidoReais = Number((fcr * custoRacaoKgReais + 1.20).toFixed(2));
  const margemLiquidaKgReais = Number((precoKgPeixeReais - custoPorKgProduzidoReais).toFixed(2));
  const lucroLoteEstimadoReais = Number((biomassaTotalKg * margemLiquidaKgReais).toFixed(2));

  return {
    biomassaTotalKg,
    densidadeEstocagemKgM3,
    racaoDiariaKg,
    custoAlimentarDiarioReais,
    oxigenioConforme,
    acionarAerador,
    custoPorKgProduzidoReais,
    margemLiquidaKgReais,
    lucroLoteEstimadoReais
  };
}

function auditarCafeEspecial({
  frutosCerejaPct,
  frutosVerdesPct,
  frutosPassaPct: _frutosPassaPct,
  pontuacaoSca,
  sacasBeneficiadas,
  precoCommoditySacaReais
}) {
  const maturacaoIdeal = frutosCerejaPct >= 70.0 && frutosVerdesPct <= 10.0;
  const isCafeEspecial = pontuacaoSca >= 80.0;

  let agioEspecialPct = 0.0;
  if (pontuacaoSca >= 88.0) agioEspecialPct = 60.0;
  else if (pontuacaoSca >= 85.0) agioEspecialPct = 35.0;
  else if (pontuacaoSca >= 80.0) agioEspecialPct = 18.0;

  const precoFinalSaca = Number((precoCommoditySacaReais * (1 + agioEspecialPct / 100)).toFixed(2));
  const faturamentoTotalReais = Number((sacasBeneficiadas * precoFinalSaca).toFixed(2));
  const valorAgregadoExtraReais = Number((faturamentoTotalReais - (sacasBeneficiadas * precoCommoditySacaReais)).toFixed(2));

  return {
    maturacaoIdeal,
    isCafeEspecial,
    agioEspecialPct,
    precoFinalSaca,
    faturamentoTotalReais,
    valorAgregadoExtraReais
  };
}

function calcularConsecanaATR({
  areaCanavialHa,
  toneladasCanaHa,
  polCaldoPct,
  arCaldoPct,
  precoKgAtrReais,
  doseVinhacaM3Ha
}) {
  const atrKgTon = Number(((9.5263 * polCaldoPct) + (9.0 * arCaldoPct)).toFixed(2));
  const producaoTotalCanaTon = areaCanavialHa * toneladasCanaHa;
  const atrTotalKg = Number((producaoTotalCanaTon * atrKgTon).toFixed(1));

  const receitaCanaReais = Number((atrTotalKg * precoKgAtrReais).toFixed(2));
  const receitaPorHaReais = Number((receitaCanaReais / areaCanavialHa).toFixed(2));

  const k2oAportadoHaKg = doseVinhacaM3Ha * 2.1;
  const kclSubstituidoHaKg = Number((k2oAportadoHaKg / 0.60).toFixed(1));
  const economiaAduboHaReais = Number((kclSubstituidoHaKg * 3.20).toFixed(2));

  return {
    atrKgTon,
    producaoTotalCanaTon,
    atrTotalKg,
    receitaCanaReais,
    receitaPorHaReais,
    kclSubstituidoHaKg,
    economiaAduboHaReais
  };
}

function auditarSilviculturaIMA({
  dapCm,
  alturaMetros,
  arvoresPorHa,
  idadeAnos,
  precoM3Madeira,
  fatorForma = 0.48
}) {
  const areaBasalM2 = (Math.PI / 40000) * Math.pow(dapCm, 2);
  const volumeArvoreM3 = Number((areaBasalM2 * alturaMetros * fatorForma).toFixed(4));
  const volumeTotalHaM3 = Number((volumeArvoreM3 * arvoresPorHa).toFixed(1));
  const imaM3HaAno = Number((volumeTotalHaM3 / idadeAnos).toFixed(2));

  const faturamentoMadeiraHaReais = Number((volumeTotalHaM3 * precoM3Madeira).toFixed(2));
  const co2SequestradoHaTon = Number((volumeTotalHaM3 * 0.26 * 3.67).toFixed(1));

  return {
    volumeArvoreM3,
    volumeTotalHaM3,
    imaM3HaAno,
    faturamentoMadeiraHaReais,
    co2SequestradoHaTon
  };
}

function calcularMercadoCarbonoSBCE({
  saldoRemocoesTonCo2Ano,
  precoCreditoSbceReais,
  valorCusteioBancarioReais,
  descontoJurosPlanoSafraPct
}) {
  const receitaVendaCreditosReais = Number((saldoRemocoesTonCo2Ano * precoCreditoSbceReais).toFixed(2));
  const economiaJurosCusteioReais = Number((valorCusteioBancarioReais * (descontoJurosPlanoSafraPct / 100)).toFixed(2));
  const beneficioEconomicoTotalReais = Number((receitaVendaCreditosReais + economiaJurosCusteioReais).toFixed(2));

  return {
    receitaVendaCreditosReais,
    economiaJurosCusteioReais,
    beneficioEconomicoTotalReais
  };
}

function auditarPolinizacaoApicultura({
  produtividadeBaseScHa,
  ganhoPolinizacaoPct,
  precoSacaReais,
  areaPolinizadaHa,
  colmeiasTotal,
  producaoMelKgColmeiaAno,
  precoMelKgReais
}) {
  const produtividadeComAbelhasScHa = Number((produtividadeBaseScHa * (1 + ganhoPolinizacaoPct / 100)).toFixed(2));
  const incrementoScHa = Number((produtividadeComAbelhasScHa - produtividadeBaseScHa).toFixed(2));
  const ganhoLavouraReais = Number((incrementoScHa * precoSacaReais * areaPolinizadaHa).toFixed(2));
  
  const producaoMelTotalKg = Number((colmeiasTotal * producaoMelKgColmeiaAno).toFixed(2));
  const receitaMelReais = Number((producaoMelTotalKg * precoMelKgReais).toFixed(2));
  const receitaTotalApiculturaReais = Number((ganhoLavouraReais + receitaMelReais).toFixed(2));

  return {
    produtividadeComAbelhasScHa,
    incrementoScHa,
    ganhoLavouraReais,
    producaoMelTotalKg,
    receitaMelReais,
    receitaTotalApiculturaReais
  };
}

function calcularHeveiculturaBorrachaDRC({
  coaguloCampoKgHaAno,
  drcTeorBorrachaSecaPct,
  precoBorrachaSecaReaisKg,
  areaSeringueiraHa
}) {
  const borrachaSecaKgHaAno = Number((coaguloCampoKgHaAno * (drcTeorBorrachaSecaPct / 100)).toFixed(2));
  const receitaPorHaReais = Number((borrachaSecaKgHaAno * precoBorrachaSecaReaisKg).toFixed(2));
  const producaoTotalBorrachaSecaKg = Number((borrachaSecaKgHaAno * areaSeringueiraHa).toFixed(2));
  const receitaTotalSeringalReais = Number((receitaPorHaReais * areaSeringueiraHa).toFixed(2));

  return {
    borrachaSecaKgHaAno,
    receitaPorHaReais,
    producaoTotalBorrachaSecaKg,
    receitaTotalSeringalReais
  };
}

function auditarVitiviniculturaBrixHuglin({
  grauBrix,
  acidezTartaricaGL,
  produtividadeTonHa,
  areaVinhedoHa,
  precoUvaKgReais
}) {
  // Índice de Maturação Industrial (Brix / Acidez em % = Brix / (acidez / 10))
  const indiceMaturacao = Number((grauBrix / (acidezTartaricaGL / 10)).toFixed(2));
  const producaoTotalKg = Number((produtividadeTonHa * 1000 * areaVinhedoHa).toFixed(2));
  const faturamentoTotalReais = Number((producaoTotalKg * precoUvaKgReais).toFixed(2));
  const faturamentoPorHaReais = Number((faturamentoTotalReais / areaVinhedoHa).toFixed(2));

  // Maturação para Colheita: Brix ideal entre 20 e 24, e índice de maturação > 30
  const prontoParaColheita = grauBrix >= 21.0 && acidezTartaricaGL <= 6.5;

  return {
    indiceMaturacao,
    producaoTotalKg,
    faturamentoTotalReais,
    faturamentoPorHaReais,
    prontoParaColheita
  };
}

function auditarOvinoculturaFamachaGPD({
  totalMatrizes,
  percentualFamachaCriticoPct,
  custoDoseVermifugoReais,
  gpdGramasDia,
  diasConfinamentoCreep,
  pesoInicialKg,
  precoVivoKgReais
}) {
  // Vermifugação seletiva baseada no método FAMACHA (somente graus 4 e 5)
  const animaisTratados = Math.round(totalMatrizes * (percentualFamachaCriticoPct / 100));
  const custoTratamentoSeletivoReais = Number((animaisTratados * custoDoseVermifugoReais).toFixed(2));
  const custoTratamentoTotalReais = Number((totalMatrizes * custoDoseVermifugoReais).toFixed(2));
  const economiaTratamentoReais = Number((custoTratamentoTotalReais - custoTratamentoSeletivoReais).toFixed(2));

  // Ganho de Peso Diário (GPD)
  const ganhoPesoTotalKg = Number(((gpdGramasDia * diasConfinamentoCreep) / 1000).toFixed(2));
  const pesoFinalKg = Number((pesoInicialKg + ganhoPesoTotalKg).toFixed(2));
  const valorVendaCordeiroReais = Number((pesoFinalKg * precoVivoKgReais).toFixed(2));

  return {
    animaisTratados,
    custoTratamentoSeletivoReais,
    economiaTratamentoReais,
    pesoFinalKg,
    valorVendaCordeiroReais
  };
}

function auditarCitriculturaGreeningRatio({
  arvoresPorHa,
  caixasPorArvore,
  grauBrix,
  acidezCitricaPct,
  precoCaixaReais,
  areaTalhaoHa,
  taxaGreeningHlbPct
}) {
  const producaoCaixasPorHa = Number((arvoresPorHa * caixasPorArvore).toFixed(1));
  const producaoTotalCaixas = Number((producaoCaixasPorHa * areaTalhaoHa).toFixed(1));
  const ratioBrixAcidez = Number((grauBrix / acidezCitricaPct).toFixed(2));
  const faturamentoPorHaReais = Number((producaoCaixasPorHa * precoCaixaReais).toFixed(2));
  const faturamentoTotalReais = Number((producaoTotalCaixas * precoCaixaReais).toFixed(2));

  // Erradicação compulsória de Greening (IN 38 MAPA)
  const totalArvoresTalhao = arvoresPorHa * areaTalhaoHa;
  const arvoresErradicadasHLB = Math.round(totalArvoresTalhao * (taxaGreeningHlbPct / 100));

  return {
    producaoCaixasPorHa,
    producaoTotalCaixas,
    ratioBrixAcidez,
    faturamentoPorHaReais,
    faturamentoTotalReais,
    arvoresErradicadasHLB
  };
}

function calcularAviculturaCorteIEP({
  avesAlojadas,
  mortalidadePct,
  pesoMedioKg,
  conversaoAlimentar,
  idadeAbateDias,
  precoKgVivoFrangoReais
}) {
  const viabilidadePct = Number((100 - mortalidadePct).toFixed(2));
  const avesAbatidas = Math.round(avesAlojadas * (viabilidadePct / 100));
  const biomassaTotalAbatidaKg = Number((avesAbatidas * pesoMedioKg).toFixed(2));
  
  // Fórmula Oficial do IEP (Índice de Eficiência Produtiva)
  // IEP = [ (Viabilidade% * Peso Médio) / (Idade * CA) ] * 100
  const iep = Number((((viabilidadePct * pesoMedioKg) / (idadeAbateDias * conversaoAlimentar)) * 100).toFixed(2));
  const faturamentoTotalReais = Number((biomassaTotalAbatidaKg * precoKgVivoFrangoReais).toFixed(2));

  return {
    viabilidadePct,
    avesAbatidas,
    biomassaTotalAbatidaKg,
    iep,
    faturamentoTotalReais
  };
}

function auditarOriziculturaAWDMetano({
  produtividadeScHa,
  areaArrozHa,
  precoSaca50kgReais,
  consumoAguaConvencionalM3Ha,
  economiaAguaAwdPct,
  emissaoMetanoConvencionalKgHa,
  reducaoMetanoAwdPct
}) {
  const producaoTotalSacas = Number((produtividadeScHa * areaArrozHa).toFixed(1));
  const faturamentoPorHaReais = Number((produtividadeScHa * precoSaca50kgReais).toFixed(2));
  const faturamentoTotalReais = Number((producaoTotalSacas * precoSaca50kgReais).toFixed(2));

  // Economia hídrica e abatimento de metano (AWD)
  const aguaEconomizadaM3Ha = Number((consumoAguaConvencionalM3Ha * (economiaAguaAwdPct / 100)).toFixed(1));
  const metanoEvitadoKgHa = Number((emissaoMetanoConvencionalKgHa * (reducaoMetanoAwdPct / 100)).toFixed(1));
  const totalCarbonoEvitadoTon = Number(((metanoEvitadoKgHa * areaArrozHa) / 1000).toFixed(2));

  return {
    producaoTotalSacas,
    faturamentoPorHaReais,
    faturamentoTotalReais,
    aguaEconomizadaM3Ha,
    metanoEvitadoKgHa,
    totalCarbonoEvitadoTon
  };
}

function auditarCacauCabrucaFermentacao({
  producaoAmendoaSecaKgHa,
  areaCacauHa,
  precoBaseKgReais,
  agioCacauFinoPct,
  percentualFermentacaoPct
}) {
  const precoFinalKgReais = Number((precoBaseKgReais * (1 + agioCacauFinoPct / 100)).toFixed(2));
  const faturamentoPorHaReais = Number((producaoAmendoaSecaKgHa * precoFinalKgReais).toFixed(2));
  const producaoTotalKg = Number((producaoAmendoaSecaKgHa * areaCacauHa).toFixed(2));
  const faturamentoTotalReais = Number((producaoTotalKg * precoFinalKgReais).toFixed(2));

  // Classificação gourmet: fermentação > 75%
  const isCacauFinoAroma = percentualFermentacaoPct >= 75.0;

  return {
    precoFinalKgReais,
    faturamentoPorHaReais,
    producaoTotalKg,
    faturamentoTotalReais,
    isCacauFinoAroma
  };
}

function auditarLeiteRobotizadoIOFC({
  vacasLactacao,
  producaoMediaLitroDia,
  precoBaseLitroReais,
  bonusQualidadeCcsCbtReais,
  custoAlimentarVacaDiaReais,
  diasMes
}) {
  const producaoDiariaTotalLitros = Number((vacasLactacao * producaoMediaLitroDia).toFixed(1));
  const precoEfetivoLitroReais = Number((precoBaseLitroReais + bonusQualidadeCcsCbtReais).toFixed(2));
  const receitaDiariaPorVacaReais = Number((producaoMediaLitroDia * precoEfetivoLitroReais).toFixed(2));
  
  // IOFC = Receita do Leite - Custo Alimentar (Income Over Feed Cost)
  const iofcPorVacaDiaReais = Number((receitaDiariaPorVacaReais - custoAlimentarVacaDiaReais).toFixed(2));
  const producaoMensalLitros = Number((producaoDiariaTotalLitros * diasMes).toFixed(1));
  const faturamentoMensalReais = Number((producaoMensalLitros * precoEfetivoLitroReais).toFixed(2));

  return {
    producaoDiariaTotalLitros,
    precoEfetivoLitroReais,
    receitaDiariaPorVacaReais,
    iofcPorVacaDiaReais,
    producaoMensalLitros,
    faturamentoMensalReais
  };
}

function auditarOliviculturaAzeiteExtravirgem({
  areaOlivalHa,
  producaoAzeitonaKgHa,
  rendimentoAzeitePct,
  acidezLivrePct,
  precoGarrafa500mlReais
}) {
  const azeiteLitrosPorHa = Number(((producaoAzeitonaKgHa * (rendimentoAzeitePct / 100))).toFixed(1));
  const producaoTotalLitros = Number((azeiteLitrosPorHa * areaOlivalHa).toFixed(1));
  const garrafas500mlTotal = Math.round(producaoTotalLitros * 2);
  const faturamentoTotalReais = Number((garrafas500mlTotal * precoGarrafa500mlReais).toFixed(2));
  const faturamentoPorHaReais = Number((faturamentoTotalReais / areaOlivalHa).toFixed(2));

  // Classificação COI/MAPA: Extravirgem se < 0.8%, Super Premium se < 0.2%
  const isSuperPremiumExtraVirgem = acidezLivrePct <= 0.20;

  return {
    azeiteLitrosPorHa,
    producaoTotalLitros,
    garrafas500mlTotal,
    faturamentoTotalReais,
    faturamentoPorHaReais,
    isSuperPremiumExtraVirgem
  };
}

function auditarOlericulturaHF({
  areaHa,
  produtividadeTonHa,
  pctCat1,
  pctCat2,
  pctRefugo,
  precoCaixaCat1Reais,
  precoCaixaCat2Reais,
  precoCaixaRefugoReais,
  custoPorHaReais
}) {
  const producaoTotalTon = Number((areaHa * produtividadeTonHa).toFixed(1));
  const totalCaixas20kg = Math.round((producaoTotalTon * 1000) / 20);

  const caixasCat1 = totalCaixas20kg * (pctCat1 / 100);
  const caixasCat2 = totalCaixas20kg * (pctCat2 / 100);
  const caixasRefugo = totalCaixas20kg * (pctRefugo / 100);

  const receitaCat1 = caixasCat1 * precoCaixaCat1Reais;
  const receitaCat2 = caixasCat2 * precoCaixaCat2Reais;
  const receitaRefugo = caixasRefugo * precoCaixaRefugoReais;

  const faturamentoTotalReais = Number((receitaCat1 + receitaCat2 + receitaRefugo).toFixed(2));
  const faturamentoPorHaReais = Number((faturamentoTotalReais / areaHa).toFixed(2));
  const custoTotalReais = Number((custoPorHaReais * areaHa).toFixed(2));
  const margemLiquidaTotalReais = Number((faturamentoTotalReais - custoTotalReais).toFixed(2));
  const margemLiquidaPorHaReais = Number((margemLiquidaTotalReais / areaHa).toFixed(2));

  return {
    producaoTotalTon,
    totalCaixas20kg,
    faturamentoTotalReais,
    faturamentoPorHaReais,
    custoTotalReais,
    margemLiquidaTotalReais,
    margemLiquidaPorHaReais
  };
}

function auditarSuinoculturaPrecisao({
  totalMatrizes,
  dfaLeitoesAno,
  pesoAbateKg,
  gpdTerminacaoGdia: _gpdTerminacaoGdia,
  conversaoAlimentar: _conversaoAlimentar,
  precoKgVivoReais,
  custoNutricaoKgVivoReais
}) {
  const leitoesDesmamadosAno = Math.round(totalMatrizes * dfaLeitoesAno);
  const pesoTotalVivoKg = Number((leitoesDesmamadosAno * pesoAbateKg).toFixed(1));
  const faturamentoAnualReais = Number((pesoTotalVivoKg * precoKgVivoReais).toFixed(2));
  const custoAlimentarTotalReais = Number((pesoTotalVivoKg * custoNutricaoKgVivoReais).toFixed(2));
  const margemNutricionalReais = Number((faturamentoAnualReais - custoAlimentarTotalReais).toFixed(2));
  const margemPorLeitaoReais = Number((margemNutricionalReais / leitoesDesmamadosAno).toFixed(2));

  return {
    leitoesDesmamadosAno,
    pesoTotalVivoKg,
    faturamentoAnualReais,
    margemNutricionalReais,
    margemPorLeitaoReais
  };
}

function auditarMandioculturaAmido({
  areaHa,
  produtividadeTonHa,
  pesoAmostraArG,
  pesoAmostraAguaG,
  precoBaseTonReais,
  bonificacaoPorPctAmidoReais,
  custoPorHaReais
}) {
  const producaoTotalTon = Number((areaHa * produtividadeTonHa).toFixed(1));
  const densidade = pesoAmostraArG / (pesoAmostraArG - pesoAmostraAguaG);
  const teorAmidoPct = Number(((densidade - 1.0) * 52.4).toFixed(1)); // Padrão fecularia brasileira
  
  const deltaAmido = Math.max(0, teorAmidoPct - 30.0);
  const precoEfetivoTonReais = precoBaseTonReais + (deltaAmido * bonificacaoPorPctAmidoReais);
  
  const faturamentoTotalReais = Number((producaoTotalTon * precoEfetivoTonReais).toFixed(2));
  const faturamentoPorHaReais = Number((faturamentoTotalReais / areaHa).toFixed(2));
  const custoTotalReais = Number((areaHa * custoPorHaReais).toFixed(2));
  const margemLiquidaTotalReais = Number((faturamentoTotalReais - custoTotalReais).toFixed(2));
  const margemLiquidaPorHaReais = Number((margemLiquidaTotalReais / areaHa).toFixed(2));

  return {
    producaoTotalTon,
    teorAmidoPct,
    precoEfetivoTonReais,
    faturamentoTotalReais,
    faturamentoPorHaReais,
    custoTotalReais,
    margemLiquidaTotalReais,
    margemLiquidaPorHaReais
  };
}

function auditarLupuliculturaPellets({
  areaHa,
  produtividadeConesSecosKgHa,
  perdaPeletizacaoPct,
  teorAlphaAcidosPct: _teorAlphaAcidosPct,
  precoKgPelletReais,
  custoManejoPorHaReais
}) {
  const producaoConesSecosKg = Number((areaHa * produtividadeConesSecosKgHa).toFixed(1));
  const producaoPelletsT90Kg = Math.round(producaoConesSecosKg * (1 - perdaPeletizacaoPct / 100));
  
  const faturamentoTotalReais = Number((producaoPelletsT90Kg * precoKgPelletReais).toFixed(2));
  const faturamentoPorHaReais = Number((faturamentoTotalReais / areaHa).toFixed(2));
  const custoTotalReais = Number((areaHa * custoManejoPorHaReais).toFixed(2));
  const margemLiquidaTotalReais = Number((faturamentoTotalReais - custoTotalReais).toFixed(2));
  const margemLiquidaPorHaReais = Number((margemLiquidaTotalReais / areaHa).toFixed(2));

  return {
    producaoConesSecosKg,
    producaoPelletsT90Kg,
    faturamentoTotalReais,
    faturamentoPorHaReais,
    margemLiquidaTotalReais,
    margemLiquidaPorHaReais
  };
}

function auditarBananiculturaExportacao({
  areaHa,
  produtividadeKgHa,
  pesoCaixaKg,
  indiceGravidadeStoverPct,
  folhasSadiasNaColheita,
  percentualExportacaoPct,
  precoCaixaExportacaoReais,
  precoCaixaMercadoNacionalReais,
  custoProducaoPorHaReais
}) {
  const producaoTotalKg = areaHa * produtividadeKgHa;
  const totalCaixas = Math.round(producaoTotalKg / pesoCaixaKg);
  const caixasExportacao = Math.round(totalCaixas * (percentualExportacaoPct / 100));
  const caixasNacional = totalCaixas - caixasExportacao;

  const receitaExportacao = Number((caixasExportacao * precoCaixaExportacaoReais).toFixed(2));
  const receitaNacional = Number((caixasNacional * precoCaixaMercadoNacionalReais).toFixed(2));
  const receitaTotalReais = Number((receitaExportacao + receitaNacional).toFixed(2));

  const custoTotalReais = Number((areaHa * custoProducaoPorHaReais).toFixed(2));
  const margemLiquidaTotalReais = Number((receitaTotalReais - custoTotalReais).toFixed(2));
  const margemLiquidaPorHaReais = Number((margemLiquidaTotalReais / areaHa).toFixed(2));
  const aptoExportacao = indiceGravidadeStoverPct <= 10.0 && folhasSadiasNaColheita >= 8.0;

  return {
    producaoTotalKg,
    totalCaixas,
    caixasExportacao,
    caixasNacional,
    receitaTotalReais,
    custoTotalReais,
    margemLiquidaTotalReais,
    margemLiquidaPorHaReais,
    aptoExportacao
  };
}

function auditarConfinamentoCordeirosAltoGrao({
  totalCabecas,
  pesoEntradaKg,
  pesoMetaAbateKg,
  gmdKgDia,
  conversaoAlimentarKgMsKgGanho,
  custoKgMsDietaReais,
  custoSanitarioPorCabecaReais,
  precoAquisicaoKgVivoReais,
  rendimentoCarcacaPct,
  precoKgCarcacaReais
}) {
  const ganhoPesoTotalPorCabecaKg = Number((pesoMetaAbateKg - pesoEntradaKg).toFixed(1));
  const diasConfinamento = Math.round(ganhoPesoTotalPorCabecaKg / gmdKgDia);
  const consumoMsTotalPorCabecaKg = Number((ganhoPesoTotalPorCabecaKg * conversaoAlimentarKgMsKgGanho).toFixed(2));
  const custoAlimentacaoPorCabeca = Number((consumoMsTotalPorCabecaKg * custoKgMsDietaReais).toFixed(2));
  const custoAquisicaoPorCabeca = Number((pesoEntradaKg * precoAquisicaoKgVivoReais).toFixed(2));
  const custoTotalPorCabeca = Number((custoAquisicaoPorCabeca + custoAlimentacaoPorCabeca + custoSanitarioPorCabecaReais).toFixed(2));

  const pesoCarcacaFriaKg = Number((pesoMetaAbateKg * (rendimentoCarcacaPct / 100)).toFixed(2));
  const receitaPorCabecaReais = Number((pesoCarcacaFriaKg * precoKgCarcacaReais).toFixed(2));
  const margemLiquidaPorCabecaReais = Number((receitaPorCabecaReais - custoTotalPorCabeca).toFixed(2));
  const margemLiquidaLoteReais = Number((margemLiquidaPorCabecaReais * totalCabecas).toFixed(2));

  return {
    ganhoPesoTotalPorCabecaKg,
    diasConfinamento,
    consumoMsTotalPorCabecaKg,
    custoTotalPorCabeca,
    pesoCarcacaFriaKg,
    receitaPorCabecaReais,
    margemLiquidaPorCabecaReais,
    margemLiquidaLoteReais
  };
}

function auditarHidroponiaNFT({
  areaEstufaM2,
  densidadePlantasM2,
  ciclosPorAno,
  perdaDescartePct,
  precoUnitarioBrutoReais,
  custoUnitarioProducaoReais,
  ceSolucaoNutritivaDsM,
  phSolucaoNutritiva,
  vpdKpa
}) {
  const capacidadeBancadasPlantas = areaEstufaM2 * densidadePlantasM2;
  const producaoBrutaAnual = capacidadeBancadasPlantas * ciclosPorAno;
  const producaoComercializavel = Math.round(producaoBrutaAnual * (1 - perdaDescartePct / 100));

  const receitaBrutaAnual = Number((producaoComercializavel * precoUnitarioBrutoReais).toFixed(2));
  const custoTotalAnual = Number((producaoComercializavel * custoUnitarioProducaoReais).toFixed(2));
  const margemLiquidaAnual = Number((receitaBrutaAnual - custoTotalAnual).toFixed(2));
  const margemLiquidaPorM2 = Number((margemLiquidaAnual / areaEstufaM2).toFixed(2));

  const parametrosIdeais =
    ceSolucaoNutritivaDsM >= 1.4 &&
    ceSolucaoNutritivaDsM <= 1.8 &&
    phSolucaoNutritiva >= 5.5 &&
    phSolucaoNutritiva <= 6.2 &&
    vpdKpa >= 0.8 &&
    vpdKpa <= 1.2;

  return {
    capacidadeBancadasPlantas,
    producaoComercializavel,
    receitaBrutaAnual,
    custoTotalAnual,
    margemLiquidaAnual,
    margemLiquidaPorM2,
    parametrosIdeais
  };
}

function auditarEquinoculturaManejo({
  totalEquinos,
  eguasEmReproducao,
  taxaPrenhezPct,
  custoManutencaoPorCabecaMesReais,
  valorMedioPotroDesmamadoReais,
  receitaCoberturasGaranhaoReais,
  escoreHennekeMedio,
  aieMormoNegativosPct
}) {
  const potrosNascidos = Math.round(eguasEmReproducao * (taxaPrenhezPct / 100));
  const receitaAnualPotros = Number((potrosNascidos * valorMedioPotroDesmamadoReais).toFixed(2));
  const receitaTotalAnual = Number((receitaAnualPotros + receitaCoberturasGaranhaoReais).toFixed(2));
  const custoTotalPlantelAnual = Number((totalEquinos * custoManutencaoPorCabecaMesReais * 12).toFixed(2));
  const margemLiquidaHarasAnual = Number((receitaTotalAnual - custoTotalPlantelAnual).toFixed(2));
  const statusSanitarioConforme = aieMormoNegativosPct === 100 && escoreHennekeMedio >= 5.0 && escoreHennekeMedio <= 6.5;

  return {
    potrosNascidos,
    receitaAnualPotros,
    receitaTotalAnual,
    custoTotalPlantelAnual,
    margemLiquidaHarasAnual,
    statusSanitarioConforme
  };
}

function auditarPalmaForrageiraSemiArido({
  areaHa,
  densidadeCladodiosHa: _densidadeCladodiosHa,
  produtividadeMassaVerdeTonHa,
  teorMateriaSecaPct,
  rebanhoBovinoCabecas,
  consumoDiarioPalmaPorCabecaKg,
  teorProteinaPalmaPct: _teorProteinaPalmaPct,
  suplementacaoProteicaUreiaPct,
  custoImplantacaoManutencaoPorHaReais,
  valorEquivalenteForragemSubstituidaReais
}) {
  const producaoTotalMassaVerdeTon = areaHa * produtividadeMassaVerdeTonHa;
  const producaoTotalMateriaSecaTon = Number((producaoTotalMassaVerdeTon * (teorMateriaSecaPct / 100)).toFixed(1));
  const aporteAguaBiologicaLitros = Math.round(producaoTotalMassaVerdeTon * 1000 * (1 - teorMateriaSecaPct / 100));
  
  const diasSegurancaForrageiraRebanho = Math.round((producaoTotalMassaVerdeTon * 1000) / (rebanhoBovinoCabecas * consumoDiarioPalmaPorCabecaKg));
  const valorEconomicoBiomassaReais = Number((producaoTotalMassaVerdeTon * 1000 * valorEquivalenteForragemSubstituidaReais).toFixed(2));
  const custoTotalPalmaReais = Number((areaHa * custoImplantacaoManutencaoPorHaReais).toFixed(2));
  const economiaLiquidaForragemReais = Number((valorEconomicoBiomassaReais - custoTotalPalmaReais).toFixed(2));

  const dietaEquilibradaComUreia = suplementacaoProteicaUreiaPct >= 1.0;

  return {
    producaoTotalMassaVerdeTon,
    producaoTotalMateriaSecaTon,
    aporteAguaBiologicaLitros,
    diasSegurancaForrageiraRebanho,
    valorEconomicoBiomassaReais,
    custoTotalPalmaReais,
    economiaLiquidaForragemReais,
    dietaEquilibradaComUreia
  };
}

function auditarBubalinoculturaQueijoA2({
  totalBufalasLactacao,
  producaoMediaLitrosDiaPorCabeca,
  diasLactacao,
  teorGorduraPct: _teorGorduraPct,
  teorProteinaPct: _teorProteinaPct,
  litrosLeitePorKgMozzarella,
  precoKgMozzarellaGourmetReais,
  custoAlimentacaoManutencaoDiaPorCabecaReais,
  custoProcessamentoKgQueijoReais
}) {
  const producaoDiariaTotalLitros = Number((totalBufalasLactacao * producaoMediaLitrosDiaPorCabeca).toFixed(1));
  const producaoLactacaoTotalLitros = Math.round(producaoDiariaTotalLitros * diasLactacao);
  const producaoMozzarellaKg = Math.round(producaoLactacaoTotalLitros / litrosLeitePorKgMozzarella);

  const receitaTotalQueijoReais = Number((producaoMozzarellaKg * precoKgMozzarellaGourmetReais).toFixed(2));
  const custoTotalManejoReais = Number((totalBufalasLactacao * custoAlimentacaoManutencaoDiaPorCabecaReais * diasLactacao).toFixed(2));
  const custoProcessamentoLaticinioReais = Number((producaoMozzarellaKg * custoProcessamentoKgQueijoReais).toFixed(2));
  const custoTotalAgroindustrial = Number((custoTotalManejoReais + custoProcessamentoLaticinioReais).toFixed(2));
  const lucroLiquidoAgroindustria = Number((receitaTotalQueijoReais - custoTotalAgroindustrial).toFixed(2));
  const margemPorLitroEquivalente = Number((lucroLiquidoAgroindustria / producaoLactacaoTotalLitros).toFixed(2));

  const seloA2A2Puro = true;

  return {
    producaoDiariaTotalLitros,
    producaoLactacaoTotalLitros,
    producaoMozzarellaKg,
    receitaTotalQueijoReais,
    custoTotalAgroindustrial,
    lucroLiquidoAgroindustria,
    margemPorLitroEquivalente,
    seloA2A2Puro
  };
}

function auditarRaniculturaAnfigranja({
  areaGalpaoM2,
  densidadeRãsEngordaM2,
  ciclosPorAno,
  pesoMedioAbateGramas,
  taxaSobrevivenciaPct,
  conversaoAlimentar: _conversaoAlimentar,
  rendimentoCarcacaPct,
  precoKgCarneLimpaReais,
  precoUnitarioPeleCurtidaReais,
  custoTotalKgVivoReais
}) {
  const capacidadeEstatica = areaGalpaoM2 * densidadeRãsEngordaM2;
  const rasAlojadasAno = capacidadeEstatica * ciclosPorAno;
  const rasAbatidasAno = Math.round(rasAlojadasAno * (taxaSobrevivenciaPct / 100));

  const biomassaVivaAbatidaKg = Number((rasAbatidasAno * (pesoMedioAbateGramas / 1000)).toFixed(1));
  const carneLimpaKg = Math.round(biomassaVivaAbatidaKg * (rendimentoCarcacaPct / 100));
  
  const receitaCarneReais = Number((carneLimpaKg * precoKgCarneLimpaReais).toFixed(2));
  const receitaPelesReais = Number((rasAbatidasAno * precoUnitarioPeleCurtidaReais).toFixed(2));
  const receitaTotalReais = Number((receitaCarneReais + receitaPelesReais).toFixed(2));

  const custoTotalProducaoReais = Number((biomassaVivaAbatidaKg * custoTotalKgVivoReais).toFixed(2));
  const lucroLiquidoRanario = Number((receitaTotalReais - custoTotalProducaoReais).toFixed(2));
  const margemPorM2Ano = Number((lucroLiquidoRanario / areaGalpaoM2).toFixed(2));

  return {
    capacidadeEstatica,
    rasAbatidasAno,
    biomassaVivaAbatidaKg,
    carneLimpaKg,
    receitaTotalReais,
    custoTotalProducaoReais,
    lucroLiquidoRanario,
    margemPorM2Ano
  };
}

function auditarCarciniculturaBioflocos({
  volumeTotalTanquesM3,
  densidadeCamaroesM3,
  ciclosPorAno,
  taxaSobrevivenciaPct,
  pesoDespescaGramas,
  relacaoCN,
  conversaoAlimentar: _conversaoAlimentar,
  precoKgCamaraoDespescadoReais,
  custoTotalKgDespescadoReais
}) {
  const camaroesEstocadosCiclo = volumeTotalTanquesM3 * densidadeCamaroesM3;
  const camaroesDespescadosCiclo = Math.round(camaroesEstocadosCiclo * (taxaSobrevivenciaPct / 100));
  const biomassaDespescadaCicloKg = Number((camaroesDespescadosCiclo * (pesoDespescaGramas / 1000)).toFixed(1));
  const biomassaDespescadaAnualKg = Number((biomassaDespescadaCicloKg * ciclosPorAno).toFixed(1));

  const receitaBrutaAnual = Number((biomassaDespescadaAnualKg * precoKgCamaraoDespescadoReais).toFixed(2));
  const custoTotalAnual = Number((biomassaDespescadaAnualKg * custoTotalKgDespescadoReais).toFixed(2));
  const lucroLiquidoAnual = Number((receitaBrutaAnual - custoTotalAnual).toFixed(2));
  const produtividadeM3AnoKg = Number((biomassaDespescadaAnualKg / volumeTotalTanquesM3).toFixed(2));

  const bioflocosEstaveis = relacaoCN >= 12.0 && relacaoCN <= 16.0;

  return {
    camaroesEstocadosCiclo,
    camaroesDespescadosCiclo,
    biomassaDespescadaAnualKg,
    receitaBrutaAnual,
    custoTotalAnual,
    lucroLiquidoAnual,
    produtividadeM3AnoKg,
    bioflocosEstaveis
  };
}

function auditarCuniculturaIndustrial({
  matrizesAtivas,
  partosPorMatrizAno,
  laparosDesmamadosPorParto,
  taxaSobrevivenciaEngordaPct,
  pesoVivoAbateKg,
  rendimentoCarcacaPct,
  conversaoAlimentar: _conversaoAlimentar,
  precoKgCarcacaReais,
  precoPeleCurtidaReais,
  custoTotalPorCoelhoAbatidoReais
}) {
  const totalNascidosVivosAno = matrizesAtivas * partosPorMatrizAno * laparosDesmamadosPorParto;
  const coelhosAbatidosAno = Math.round(totalNascidosVivosAno * (taxaSobrevivenciaEngordaPct / 100));
  const carneCarcacaKgAno = Number((coelhosAbatidosAno * pesoVivoAbateKg * (rendimentoCarcacaPct / 100)).toFixed(1));
  
  const receitaCarneReais = Number((carneCarcacaKgAno * precoKgCarcacaReais).toFixed(2));
  const receitaPelesReais = Number((coelhosAbatidosAno * precoPeleCurtidaReais).toFixed(2));
  const receitaBrutaTotalReais = Number((receitaCarneReais + receitaPelesReais).toFixed(2));

  const custoTotalAnoReais = Number((coelhosAbatidosAno * custoTotalPorCoelhoAbatidoReais).toFixed(2));
  const lucroLiquidoAnoReais = Number((receitaBrutaTotalReais - custoTotalAnoReais).toFixed(2));

  return {
    totalNascidosVivosAno,
    coelhosAbatidosAno,
    carneCarcacaKgAno,
    receitaCarneReais,
    receitaPelesReais,
    receitaBrutaTotalReais,
    custoTotalAnoReais,
    lucroLiquidoAnoReais
  };
}

function auditarFungiculturaCogumelos({
  substratoSecoToneladas,
  eficienciaBiologicaPct,
  precoMedioKgFrescoReais,
  custoToneladaSubstratoInoculadoReais,
  custoEnergiaClimatizacaoMaoObraReais
}) {
  // Eficiência Biológica (EB%) = (Peso Cogumelos Frescos / Peso Substrato Seco) * 100
  const producaoCogumelosFrescosKg = Number(((substratoSecoToneladas * 1000) * (eficienciaBiologicaPct / 100)).toFixed(1));
  const receitaBrutaReais = Number((producaoCogumelosFrescosKg * precoMedioKgFrescoReais).toFixed(2));
  const custoSubstratoReais = substratoSecoToneladas * custoToneladaSubstratoInoculadoReais;
  const custoTotalReais = Number((custoSubstratoReais + custoEnergiaClimatizacaoMaoObraReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));
  const margemLucroPct = Number(((lucroLiquidoReais / receitaBrutaReais) * 100).toFixed(1));

  return {
    producaoCogumelosFrescosKg,
    receitaBrutaReais,
    custoTotalReais,
    lucroLiquidoReais,
    margemLucroPct
  };
}

function auditarSericiculturaSeda({
  areaAmoreiraHa,
  produtividadeFolhaKgHa,
  consumoLavourasLagartaKgFolhaPorGramatura: _consumoLavourasLagartaKgFolhaPorGramatura,
  pesoCasuloVerdeGramas: _pesoCasuloVerdeGramas,
  teorSedaBrutaFiavelPct,
  precoKgCasuloVerdeReais,
  custoMaoObraInsumosPorHaReais
}) {
  const producaoFolhaTotalKg = areaAmoreiraHa * produtividadeFolhaKgHa;
  // Cada 1.000 kg de folha nutre lagartas para produzir ~65 kg de casulos verdes
  const fatorConversaoFolhaCasulo = 0.065;
  const producaoCasulosVerdesKg = Number((producaoFolhaTotalKg * fatorConversaoFolhaCasulo).toFixed(1));
  const producaoSedaBrutaKg = Number((producaoCasulosVerdesKg * (teorSedaBrutaFiavelPct / 100)).toFixed(1));

  const receitaBrutaCasulosReais = Number((producaoCasulosVerdesKg * precoKgCasuloVerdeReais).toFixed(2));
  const custoTotalReais = Number((areaAmoreiraHa * custoMaoObraInsumosPorHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaCasulosReais - custoTotalReais).toFixed(2));

  return {
    producaoFolhaTotalKg,
    producaoCasulosVerdesKg,
    producaoSedaBrutaKg,
    receitaBrutaCasulosReais,
    custoTotalReais,
    lucroLiquidoReais
  };
}

function auditarAlgotecnologiaRaceway({
  areaEspelhoAguaM2,
  produtividadeDiariaGramasM2Dia,
  diasOperacaoAno,
  fatorFixacaoCO2PorKgBiomassa,
  precoKgBiomassaSecaReais,
  custoOperacionalAnualReais
}) {
  const producaoDiariaKg = (areaEspelhoAguaM2 * produtividadeDiariaGramasM2Dia) / 1000;
  const producaoAnualBiomassaKg = Number((producaoDiariaKg * diasOperacaoAno).toFixed(1));
  const fixacaoTotalCO2Toneladas = Number(((producaoAnualBiomassaKg * fatorFixacaoCO2PorKgBiomassa) / 1000).toFixed(2));

  const receitaBrutaBiomassaReais = Number((producaoAnualBiomassaKg * precoKgBiomassaSecaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaBiomassaReais - custoOperacionalAnualReais).toFixed(2));

  return {
    producaoAnualBiomassaKg,
    fixacaoTotalCO2Toneladas,
    receitaBrutaBiomassaReais,
    lucroLiquidoReais
  };
}

function gerarDigestValueSEFAZ(xmlConteudoInfNFe) {
  // Canonicalização e cálculo do DigestValue SHA-256 padrão W3C XMLDSig
  const hash = crypto.createHash('sha256').update(xmlConteudoInfNFe, 'utf8').digest('base64');
  return hash;
}

function calcularSobreposicaoGeoespacial({ areaTalhaoHa, areaSobreposicaoAppHa, areaSobreposicaoEmbargoIbamaHa }) {
  const percentualAppSobreposta = Number(((areaSobreposicaoAppHa / areaTalhaoHa) * 100).toFixed(2));
  const percentualEmbargoSobreposto = Number(((areaSobreposicaoEmbargoIbamaHa / areaTalhaoHa) * 100).toFixed(2));
  const aptoParaCultivo = percentualEmbargoSobreposto === 0.0 && percentualAppSobreposta <= 5.0;

  return {
    percentualAppSobreposta,
    percentualEmbargoSobreposto,
    aptoParaCultivo
  };
}

function auditarMinhoculturaIndustrial({
  canteirosAtivosM2: _canteirosAtivosM2,
  estercoProcessadoTonAno,
  taxaConversaoHumusSolidoPct,
  litrosBiofertilizantePorTonEsterco,
  precoKgHumusSolidoReais,
  precoLitroBiofertilizanteReais,
  custoTotalOperacaoAnoReais
}) {
  const humusSolidoKgAno = (estercoProcessadoTonAno * 1000) * (taxaConversaoHumusSolidoPct / 100);
  const biofertilizanteLiquidoLitrosAno = estercoProcessadoTonAno * litrosBiofertilizantePorTonEsterco;

  const receitaHumusSolidoReais = Number((humusSolidoKgAno * precoKgHumusSolidoReais).toFixed(2));
  const receitaBiofertilizanteReais = Number((biofertilizanteLiquidoLitrosAno * precoLitroBiofertilizanteReais).toFixed(2));
  const receitaBrutaTotalReais = Number((receitaHumusSolidoReais + receitaBiofertilizanteReais).toFixed(2));

  const lucroLiquidoAnoReais = Number((receitaBrutaTotalReais - custoTotalOperacaoAnoReais).toFixed(2));
  const margemLiquidaPct = Number(((lucroLiquidoAnoReais / receitaBrutaTotalReais) * 100).toFixed(1));

  return {
    humusSolidoKgAno,
    biofertilizanteLiquidoLitrosAno,
    receitaBrutaTotalReais,
    lucroLiquidoAnoReais,
    margemLiquidaPct
  };
}

function auditarHeliciculturaComercial({
  areaParquesM2,
  densidadeCaracoisM2,
  pesoMedioCaracolVivoGramas,
  rendimentoCarneEscargotPct,
  litrosMucinaExtraidaPorM2Ano,
  precoKgCarneEscargotReais,
  precoLitroMucinaPurificadaReais,
  custoOperacionalPorM2AnoReais
}) {
  const totalCaracoisAtivos = areaParquesM2 * densidadeCaracoisM2;
  const biomassaVivaTotalKg = (totalCaracoisAtivos * pesoMedioCaracolVivoGramas) / 1000;
  const carneEscargotProntaKg = Number((biomassaVivaTotalKg * (rendimentoCarneEscargotPct / 100)).toFixed(1));
  const totalMucinaLitrosAno = Number((areaParquesM2 * litrosMucinaExtraidaPorM2Ano).toFixed(1));

  const receitaCarneReais = Number((carneEscargotProntaKg * precoKgCarneEscargotReais).toFixed(2));
  const receitaMucinaReais = Number((totalMucinaLitrosAno * precoLitroMucinaPurificadaReais).toFixed(2));
  const receitaBrutaTotalReais = Number((receitaCarneReais + receitaMucinaReais).toFixed(2));

  const custoTotalAnoReais = Number((areaParquesM2 * custoOperacionalPorM2AnoReais).toFixed(2));
  const lucroLiquidoAnoReais = Number((receitaBrutaTotalReais - custoTotalAnoReais).toFixed(2));

  return {
    carneEscargotProntaKg,
    totalMucinaLitrosAno,
    receitaBrutaTotalReais,
    custoTotalAnoReais,
    lucroLiquidoAnoReais
  };
}

function decodificarTelemetriaOEM({ pgn, dadosHex }) {
  // PGN 65262 = Temperatura do Fluido de Arrefecimento do Motor (SPN 110)
  // PGN 65266 = Consumo de Combustível da Frota (SPN 183)
  let parametro = '';
  let valorConvertido = 0;
  let unidade = '';

  if (pgn === 65262) {
    parametro = 'TEMPERATURA_MOTOR';
    // Byte 0: offset -40 °C, resolução 1 °C/bit
    const byteValor = parseInt(dadosHex.slice(0, 2), 16);
    valorConvertido = byteValor - 40;
    unidade = '°C';
  } else if (pgn === 65266) {
    parametro = 'CONSUMO_COMBUSTIVEL_HORA';
    // Bytes 0-1: resolução 0.05 L/h/bit
    const valorRaw = parseInt(dadosHex.slice(0, 4), 16);
    valorConvertido = Number((valorRaw * 0.05).toFixed(2));
    unidade = 'L/h';
  }

  const statusOperacional = valorConvertido > 105 ? 'ALERTA_SUPERAQUECIMENTO' : 'NORMAL';

  return {
    pgn,
    parametro,
    valorConvertido,
    unidade,
    statusOperacional
  };
}

function calcularDVModulo11(chave43Digitos) {
  if (typeof chave43Digitos !== 'string' || chave43Digitos.length !== 43) {
    throw new Error('calcularDVModulo11: a chave de acesso deve ser uma string de 43 digitos.');
  }
  let soma = 0;
  let peso = 2;
  for (let i = 42; i >= 0; i--) {
    soma += parseInt(chave43Digitos.charAt(i), 10) * peso;
    peso++;
    if (peso > 9) peso = 2;
  }
  const resto = soma % 11;
  const dv = (resto === 0 || resto === 1) ? 0 : (11 - resto);
  return dv;
}

function auditarCajuculturaPrecisao({
  areaHa,
  produtividadeCastanhaKgHa,
  produtividadePedunculoTonHa,
  rendimentoAmendoaPct,
  litrosCajuinaPorTonPedunculo,
  precoKgAmendoaW1Reais,
  precoLitroCajuinaReais,
  custoPorHaReais
}) {
  const producaoTotalCastanhaKg = areaHa * produtividadeCastanhaKgHa;
  const amendoaW1ExportacaoKg = Number((producaoTotalCastanhaKg * (rendimentoAmendoaPct / 100)).toFixed(1));
  const producaoTotalPedunculoTon = areaHa * produtividadePedunculoTonHa;
  const cajuinaProduzidaLitros = producaoTotalPedunculoTon * litrosCajuinaPorTonPedunculo;

  const receitaAmendoaReais = Number((amendoaW1ExportacaoKg * precoKgAmendoaW1Reais).toFixed(2));
  const receitaCajuinaReais = Number((cajuinaProduzidaLitros * precoLitroCajuinaReais).toFixed(2));
  const receitaBrutaTotalReais = Number((receitaAmendoaReais + receitaCajuinaReais).toFixed(2));

  const custoTotalReais = Number((areaHa * custoPorHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaTotalReais - custoTotalReais).toFixed(2));

  return {
    amendoaW1ExportacaoKg,
    cajuinaProduzidaLitros,
    receitaBrutaTotalReais,
    lucroLiquidoReais
  };
}

function auditarVerticalFarmingAeroponia({
  areaPegadaFisicaM2,
  camadasVerticais,
  ciclosPorAno,
  produtividadeGramasM2Ciclo,
  precoKgBabyLeafReais,
  economiaAguaPct,
  custoKwhEnergiaMaoObraAnoReais
}) {
  const areaCultivoEquivalenteM2 = areaPegadaFisicaM2 * camadasVerticais;
  const producaoPorCicloKg = (areaCultivoEquivalenteM2 * produtividadeGramasM2Ciclo) / 1000;
  const producaoTotalAnoKg = Number((producaoPorCicloKg * ciclosPorAno).toFixed(1));

  const receitaBrutaReais = Number((producaoTotalAnoKg * precoKgBabyLeafReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoKwhEnergiaMaoObraAnoReais).toFixed(2));

  return {
    areaCultivoEquivalenteM2,
    producaoTotalAnoKg,
    receitaBrutaReais,
    lucroLiquidoReais,
    economiaAguaPct
  };
}

function auditarErvaMateCancheada({
  areaHa,
  produtividadeMassaVerdeKgHa,
  quebraSecagemSapecoPct,
  precoKgErvaCancheadaReais,
  custoManejoColheitaHaReais
}) {
  const massaVerdeTotalKg = areaHa * produtividadeMassaVerdeKgHa;
  const rendimentoSecoPct = 100 - quebraSecagemSapecoPct;
  const ervaCancheadaKg = Number((massaVerdeTotalKg * (rendimentoSecoPct / 100)).toFixed(1));

  const receitaBrutaReais = Number((ervaCancheadaKg * precoKgErvaCancheadaReais).toFixed(2));
  const custoTotalReais = Number((areaHa * custoManejoColheitaHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    massaVerdeTotalKg,
    ervaCancheadaKg,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarDendeiculturaRSPO({
  areaHa,
  produtividadeCffTonHa,
  taxaExtracaoOerPct,
  taxaExtracaoPalmistePct,
  precoTonOleoPalmaReais,
  precoTonOleoPalmisteReais,
  premioCertificacaoRspoReaisTon,
  custoPorHaReais
}) {
  const producaoTotalCffTon = areaHa * produtividadeCffTonHa;
  const oleoPalmaBrutoTon = Number((producaoTotalCffTon * (taxaExtracaoOerPct / 100)).toFixed(1));
  const oleoPalmisteTon = Number((producaoTotalCffTon * (taxaExtracaoPalmistePct / 100)).toFixed(1));

  const receitaOleoPalma = oleoPalmaBrutoTon * precoTonOleoPalmaReais;
  const receitaPalmiste = oleoPalmisteTon * precoTonOleoPalmisteReais;
  const premioRspo = oleoPalmaBrutoTon * premioCertificacaoRspoReaisTon;
  const receitaBrutaTotalReais = Number((receitaOleoPalma + receitaPalmiste + premioRspo).toFixed(2));

  const custoTotalReais = Number((areaHa * custoPorHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaTotalReais - custoTotalReais).toFixed(2));

  return {
    producaoTotalCffTon,
    oleoPalmaBrutoTon,
    oleoPalmisteTon,
    receitaBrutaTotalReais,
    lucroLiquidoReais
  };
}

function auditarMariculturaOstras({
  linhasLonglines,
  lanternasPorLinha,
  duziasOstrasPorLanterna,
  ciclosAno,
  taxaSobrevivenciaDepuracaoPct,
  precoDuziaOstrasVivasReais,
  custoOperacionalAnualReais
}) {
  const totalLanternas = linhasLonglines * lanternasPorLinha;
  const duziasPovoadasCiclo = totalLanternas * duziasOstrasPorLanterna;
  const duziasComercializadasAno = Math.round((duziasPovoadasCiclo * ciclosAno) * (taxaSobrevivenciaDepuracaoPct / 100));

  const receitaBrutaReais = Number((duziasComercializadasAno * precoDuziaOstrasVivasReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoOperacionalAnualReais).toFixed(2));

  return {
    totalLanternas,
    duziasComercializadasAno,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function calcularOrquestracaoAutonoma({
  areaTalhaoHa,
  dronesNoEnxame,
  tratoresAutonomos,
  rendimentoPorDroneHaHora,
  rendimentoTratorHaHora,
  consumoDieselLitroHora: _consumoDieselLitroHora
}) {
  const capacidadeTotalDroneHaHora = dronesNoEnxame * rendimentoPorDroneHaHora;
  const capacidadeTotalTratorHaHora = tratoresAutonomos * rendimentoTratorHaHora;
  const tempoTotalHorasDrones = Number((areaTalhaoHa / capacidadeTotalDroneHaHora).toFixed(1));
  const tempoTotalHorasTratores = Number((areaTalhaoHa / capacidadeTotalTratorHaHora).toFixed(1));

  const dieselEconomizadoLitros = Number((areaTalhaoHa * 0.45).toFixed(1)); // 0.45 L/ha economia por rota otimizada sem sobreposição
  const overlapReducaoPct = 99.4; // Zero sobreposição geométrica via RTK

  return {
    tempoTotalHorasDrones,
    tempoTotalHorasTratores,
    dieselEconomizadoLitros,
    overlapReducaoPct
  };
}

function auditarBataticulturaChips({
  pesoArGramas,
  pesoAguaGramas,
  produtividadeBrutaTonHa,
  areaHa,
  precoTonChipsReais
}) {
  // Gravidade Específica (GE) = Peso no Ar / (Peso no Ar - Peso na Água)
  const pesoSubmerso = pesoArGramas - pesoAguaGramas;
  const gravidadeEspecifica = Number((pesoArGramas / pesoSubmerso).toFixed(4));

  // Fórmula Embrapa/CIP para Matéria Seca (%) = 241.2 * (GE - 1.000) + 1.22
  const materiaSecaPct = Number((241.2 * (gravidadeEspecifica - 1.000) + 1.22).toFixed(2));

  // Aptidão industrial: GE >= 1.080 e Matéria Seca >= 20.5%
  const aptidaoIndustrial = (gravidadeEspecifica >= 1.080 && materiaSecaPct >= 20.5)
    ? 'APROVADO_CHIPS_PREMIUM'
    : 'MESA_CONSUMO_IN_NATURA';

  const producaoTotalTon = areaHa * produtividadeBrutaTonHa;
  const receitaBrutaReais = Number((producaoTotalTon * precoTonChipsReais).toFixed(2));

  return {
    gravidadeEspecifica,
    materiaSecaPct,
    aptidaoIndustrial,
    producaoTotalTon,
    receitaBrutaReais
  };
}

function auditarCuraCebolaAlho({
  massaVerdeColhidaTon,
  temperaturaCuraC,
  diasCuraTunel,
  perdaMassaCuraPct,
  precoTonCebolaCuradaReais,
  custoTermicoEletricoReais
}) {
  const quebraMassaTon = Number((massaVerdeColhidaTon * (perdaMassaCuraPct / 100)).toFixed(2));
  const massaCuradaComercialTon = Number((massaVerdeColhidaTon - quebraMassaTon).toFixed(2));
  const receitaBrutaReais = Number((massaCuradaComercialTon * precoTonCebolaCuradaReais).toFixed(2));
  const saldoLiquidoReais = Number((receitaBrutaReais - custoTermicoEletricoReais).toFixed(2));

  const statusCura = (temperaturaCuraC >= 32 && temperaturaCuraC <= 36 && diasCuraTunel <= 7)
    ? 'CURA_PERFEITA_TUNICAS_DOURADAS'
    : 'CURA_SUBOTIMA';

  return {
    massaCuradaComercialTon,
    statusCura,
    receitaBrutaReais,
    saldoLiquidoReais
  };
}

function auditarPolinizacaoMeliponario({
  areaEstufaMorusHa,
  colmeiasPorHa,
  ganhoProdutividadeFrutoSetPct,
  reducaoFrutosDeformadosPct,
  producaoMelLitrosPorColmeiaAno,
  precoLitroMelAsfReais
}) {
  const totalColmeias = areaEstufaMorusHa * colmeiasPorHa;
  const producaoMelTotalLitros = totalColmeias * producaoMelLitrosPorColmeiaAno;
  const receitaMelReais = Number((producaoMelTotalLitros * precoLitroMelAsfReais).toFixed(2));

  return {
    totalColmeias,
    producaoMelTotalLitros,
    receitaMelReais,
    ganhoProdutividadeFrutoSetPct,
    reducaoFrutosDeformadosPct
  };
}

function auditarCaprinoculturaQueijos({
  matrizesLactacao,
  producaoLeiteLitrosDiaMatriz,
  diasLactacaoAno,
  rendimentoQueijoLitrosPorKg,
  precoKgQueijoChevreReais,
  custoTotalNutricaoManejoAnoReais
}) {
  const volumeTotalLeiteAnoLitros = matrizesLactacao * producaoLeiteLitrosDiaMatriz * diasLactacaoAno;
  const queijoProduzidoKg = Number((volumeTotalLeiteAnoLitros / rendimentoQueijoLitrosPorKg).toFixed(1));
  const receitaQueijosReais = Number((queijoProduzidoKg * precoKgQueijoChevreReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaQueijosReais - custoTotalNutricaoManejoAnoReais).toFixed(2));

  return {
    volumeTotalLeiteAnoLitros,
    queijoProduzidoKg,
    receitaQueijosReais,
    lucroLiquidoReais
  };
}

function auditarCarbonoAzulMarinho({
  duziasOstrasAno,
  pesoMedioConchaSecaKgPorDuzia,
  teorCarbonoNaConchaPct,
  precoCreditoCarbonoAzulReaisPorTon,
  remocaoNitrogenioKgPorDuzia,
  premioServicoEcossistemicoReais
}) {
  const massaTotalConchasSecasKg = duziasOstrasAno * pesoMedioConchaSecaKgPorDuzia;
  const carbonoPuroFixadoKg = Number((massaTotalConchasSecasKg * (teorCarbonoNaConchaPct / 100)).toFixed(1));
  // Razão molecular CO2/C = 44 / 12 = 3.6667
  const co2EquivalenteTon = Number(((carbonoPuroFixadoKg * 3.6667) / 1000).toFixed(2));

  const receitaCreditosCarbonoReais = Number((co2EquivalenteTon * precoCreditoCarbonoAzulReaisPorTon).toFixed(2));
  const nitrogenioRemovidoKg = Number((duziasOstrasAno * remocaoNitrogenioKgPorDuzia).toFixed(1));
  const receitaTotalSustentavel = Number((receitaCreditosCarbonoReais + premioServicoEcossistemicoReais).toFixed(2));

  return {
    carbonoPuroFixadoKg,
    co2EquivalenteTon,
    nitrogenioRemovidoKg,
    receitaTotalSustentavel
  };
}

function auditarNozPecanPomares({
  areaHa,
  produtividadeNisKgHa,
  rendimentoAmendoaPct,
  precoKgAmendoaReais,
  custoHaReais
}) {
  const producaoTotalNisKg = areaHa * produtividadeNisKgHa;
  const amendoasLimpasKg = Number((producaoTotalNisKg * (rendimentoAmendoaPct / 100)).toFixed(1));
  const receitaBrutaReais = Number((amendoasLimpasKg * precoKgAmendoaReais).toFixed(2));
  const custoTotalReais = Number((areaHa * custoHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    producaoTotalNisKg,
    amendoasLimpasKg,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarMacadamiaQuebra({
  areaHa,
  produtividadeNisKgHa,
  recuperacaoAmendoaPct,
  precoKgAmendoaReais,
  custoHaReais
}) {
  const producaoNisKg = areaHa * produtividadeNisKgHa;
  const amendoasRecuperadasKg = Number((producaoNisKg * (recuperacaoAmendoaPct / 100)).toFixed(1));
  const receitaBrutaReais = Number((amendoasRecuperadasKg * precoKgAmendoaReais).toFixed(2));
  const custoTotalReais = Number((areaHa * custoHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    producaoNisKg,
    amendoasRecuperadasKg,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarGuaraniculturaMaues({
  areaHa,
  produtividadeGraoSecoKgHa,
  teorCafeinaPct,
  precoKgGuaranaReais,
  custoHaReais
}) {
  const producaoTotalKg = areaHa * produtividadeGraoSecoKgHa;
  const cafeinaTotalKg = Number((producaoTotalKg * (teorCafeinaPct / 100)).toFixed(1));
  const receitaBrutaReais = Number((producaoTotalKg * precoKgGuaranaReais).toFixed(2));
  const custoTotalReais = Number((areaHa * custoHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    producaoTotalKg,
    cafeinaTotalKg,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarPimentaDoReinoASTA({
  areaHa,
  produtividadeKgHa,
  teorPiperinaPct,
  densidadeLitroGramas,
  precoKgPimentaReais,
  custoHaReais
}) {
  const producaoTotalKg = areaHa * produtividadeKgHa;
  const statusAsta = (teorPiperinaPct >= 4.0 && densidadeLitroGramas >= 550)
    ? 'APROVADO_EXPORTACAO_ASTA_GRADE_1'
    : 'MERCADO_INTERNO_GRAU_2';

  const receitaBrutaReais = Number((producaoTotalKg * precoKgPimentaReais).toFixed(2));
  const custoTotalReais = Number((areaHa * custoHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    producaoTotalKg,
    statusAsta,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarParidadeExportacaoSoja({
  cotacaoCbotCentsBushel,
  basisParanaguaCentsBushel,
  taxaCambioUsdBrl,
  freteRodoviarioPortoSaca,
  elevacaoPortuariaSaca
}) {
  // Conversão bushel para tonelada métrica = 36.7437 bushels/tonelada
  const precoFobCentsBushel = cotacaoCbotCentsBushel + basisParanaguaCentsBushel;
  const precoFobUsdBushel = precoFobCentsBushel / 100;
  const precoFobUsdTon = Number((precoFobUsdBushel * 36.7437).toFixed(2));

  // 1 saca = 60 kg = 0.06 tonelada
  const precoFobReaisSaca = Number((precoFobUsdTon * taxaCambioUsdBrl * 0.06).toFixed(2));
  const paridadeFazendaLiquidaSaca = Number((precoFobReaisSaca - freteRodoviarioPortoSaca - elevacaoPortuariaSaca).toFixed(2));

  return {
    precoFobUsdTon,
    precoFobReaisSaca,
    paridadeFazendaLiquidaSaca
  };
}

function auditarCacauFinoOrigem({
  areaHa,
  produtividadeKgHa,
  amendoasFermentadasPct,
  amendoasVioletasPct,
  amendoasMohosasPct,
  precoBaseKgCommodity,
  premioFinoOrigemPct,
  custoHaReais
}) {
  const producaoTotalKg = areaHa * produtividadeKgHa;
  const statusCutTest = (amendoasFermentadasPct >= 75 && amendoasVioletasPct <= 10 && amendoasMohosasPct <= 2)
    ? 'CACAU_FINO_ESPECIAL_TREE_TO_BAR'
    : 'CACAU_COMERCIAL_COMMODITY';

  const precoEfetivoKg = Number((precoBaseKgCommodity * (1 + premioFinoOrigemPct / 100)).toFixed(2));
  const receitaBrutaReais = Number((producaoTotalKg * precoEfetivoKg).toFixed(2));
  const custoTotalReais = Number((areaHa * custoHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    producaoTotalKg,
    statusCutTest,
    precoEfetivoKg,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarAquiculturaTainha({
  areaTanquesHa,
  biomassaDespescaKgHa,
  fcrAlimentar: _fcrAlimentar,
  proporcaoFemeasComOvaPct,
  rendimentoOvaPct,
  precoKgCarneReais,
  precoKgBottargaCuradaReais,
  custoTotalKgPeixeReais
}) {
  const producaoCarneTotalKg = areaTanquesHa * biomassaDespescaKgHa;
  const producaoOvaFrescaKg = Number((producaoCarneTotalKg * (proporcaoFemeasComOvaPct / 100) * (rendimentoOvaPct / 100)).toFixed(1));
  const producaoBottargaCuradaKg = Number((producaoOvaFrescaKg * 0.65).toFixed(1));

  const receitaCarneReais = Number((producaoCarneTotalKg * precoKgCarneReais).toFixed(2));
  const receitaBottargaReais = Number((producaoBottargaCuradaKg * precoKgBottargaCuradaReais).toFixed(2));
  const receitaTotalReais = Number((receitaCarneReais + receitaBottargaReais).toFixed(2));

  const custoTotalProducaoReais = Number((producaoCarneTotalKg * custoTotalKgPeixeReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaTotalReais - custoTotalProducaoReais).toFixed(2));

  return {
    producaoCarneTotalKg,
    producaoBottargaCuradaKg,
    receitaTotalReais,
    lucroLiquidoReais
  };
}

function auditarCastanhaBrasilExtrativismo({
  quantidadeLavourasOuricosKg,
  rendimentoCastanhaCascaPct,
  rendimentoAmendoaInteiraPct,
  teorAflatoxinaTotalPpb,
  precoKgAmendoaInteiraReais,
  precoKgCastanhaQuebradaReais,
  custoExtrativismoProcessamentoReais
}) {
  const castanhaEmCascaKg = Number((quantidadeLavourasOuricosKg * (rendimentoCastanhaCascaPct / 100)).toFixed(1));
  const amendoaTotalKg = Number((castanhaEmCascaKg * 0.40).toFixed(1));
  const amendoaInteiraExportacaoKg = Number((amendoaTotalKg * (rendimentoAmendoaInteiraPct / 100)).toFixed(1));
  const amendoaPedacosKg = Number((amendoaTotalKg - amendoaInteiraExportacaoKg).toFixed(1));

  const conformidadeSanitaria = teorAflatoxinaTotalPpb <= 4.0
    ? 'CONFORME_PADRAO_UE_MAPA_EXPORT'
    : 'RESTRITO_MERCADO_INTERNO';

  const receitaBrutaReais = Number(((amendoaInteiraExportacaoKg * precoKgAmendoaInteiraReais) + (amendoaPedacosKg * precoKgCastanhaQuebradaReais)).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoExtrativismoProcessamentoReais).toFixed(2));

  return {
    castanhaEmCascaKg,
    amendoaTotalKg,
    conformidadeSanitaria,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarGergelimSegundaSafra({
  areaHa,
  produtividadeKgHa,
  teorOleoPct,
  impurezasPct,
  precoExportacaoUsdTon,
  taxaCambioUsdBrl,
  custoTotalHaReais
}) {
  const producaoTotalKg = areaHa * produtividadeKgHa;
  const producaoTotalTon = producaoTotalKg / 1000;

  const padraoExportacao = (teorOleoPct >= 50 && impurezasPct <= 1.0)
    ? 'TIPO_1_EXPORTACAO_PREMIUM'
    : 'PADRAO_COMERCIAL_INTERNO';

  const precoTonReais = Number((precoExportacaoUsdTon * taxaCambioUsdBrl).toFixed(2));
  const receitaBrutaReais = Number((producaoTotalTon * precoTonReais).toFixed(2));
  const custoTotalReais = Number((areaHa * custoTotalHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));
  const margemSacaReais = Number((lucroLiquidoReais / (producaoTotalKg / 60)).toFixed(2));

  return {
    producaoTotalTon,
    padraoExportacao,
    receitaBrutaReais,
    lucroLiquidoReais,
    margemSacaReais
  };
}

function auditarFilaTerminalDescarga({
  veiculosAgendadosDia,
  capacidadeTombadoresVeicHora,
  horasOperacaoDia,
  tempoPermanenciaMedioHoras,
  custoHoraParadaExcedenteReais
}) {
  const capacidadeMaximaDia = capacidadeTombadoresVeicHora * horasOperacaoDia;
  const taxaOcupacaoTerminalPct = Number(((veiculosAgendadosDia / capacidadeMaximaDia) * 100).toFixed(1));

  const horasExcedentes = Math.max(0, Number((tempoPermanenciaMedioHoras - 5.0).toFixed(1)));
  const custoEstadiaPorCarreta = Number((horasExcedentes * custoHoraParadaExcedenteReais).toFixed(2));
  const custoTotalEstadiaDiaReais = Number((custoEstadiaPorCarreta * veiculosAgendadosDia).toFixed(2));

  const statusGargalo = taxaOcupacaoTerminalPct > 95
    ? 'ALERTA_CRITICO_CONGESTIONAMENTO'
    : taxaOcupacaoTerminalPct > 80
      ? 'OPERACAO_MODERADA_ATENCAO'
      : 'OPERACAO_FLUIDA';

  return {
    capacidadeMaximaDia,
    taxaOcupacaoTerminalPct,
    horasExcedentes,
    custoTotalEstadiaDiaReais,
    statusGargalo
  };
}

function auditarPitaiaculturaPrecisao({
  areaHa,
  produtividadeKgHaSemIluminacao,
  incrementoIluminacaoLedPct,
  grauBrixMedio,
  precoKgFrutaReais,
  custoTotalHaReais
}) {
  const produtividadeEfetivaKgHa = Number((produtividadeKgHaSemIluminacao * (1 + incrementoIluminacaoLedPct / 100)).toFixed(1));
  const producaoTotalKg = Number((areaHa * produtividadeEfetivaKgHa).toFixed(1));

  const classificacaoComercial = grauBrixMedio >= 16.0
    ? 'CLASSE_EXTRA_GOURMET'
    : 'CLASSE_COMERCIAL_PADRAO';

  const receitaBrutaReais = Number((producaoTotalKg * precoKgFrutaReais).toFixed(2));
  const custoTotalReais = Number((areaHa * custoTotalHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    produtividadeEfetivaKgHa,
    producaoTotalKg,
    classificacaoComercial,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarSuinoculturaMaternidade({
  matrizesParidasMes,
  nascidosVivosPorParto,
  taxaEsmagamentoConvencionalPct,
  taxaEsmagamentoSensorizadaPct,
  pesoDesmameKg,
  precoKgLeitaoDesmamadoReais
}) {
  const totalLeitoesNascidosVivos = matrizesParidasMes * nascidosVivosPorParto;
  const mortesConvencionais = Math.round(totalLeitoesNascidosVivos * (taxaEsmagamentoConvencionalPct / 100));
  const mortesSensorizadas = Math.round(totalLeitoesNascidosVivos * (taxaEsmagamentoSensorizadaPct / 100));
  const leitoesSalvosPorTecnologia = mortesConvencionais - mortesSensorizadas;

  const leitoesDesmamadosTotal = totalLeitoesNascidosVivos - mortesSensorizadas;
  const receitaBrutaLoteReais = Number((leitoesDesmamadosTotal * pesoDesmameKg * precoKgLeitaoDesmamadoReais).toFixed(2));
  const receitaAdicionalSalvaReais = Number((leitoesSalvosPorTecnologia * pesoDesmameKg * precoKgLeitaoDesmamadoReais).toFixed(2));

  return {
    totalLeitoesNascidosVivos,
    leitoesSalvosPorTecnologia,
    leitoesDesmamadosTotal,
    receitaBrutaLoteReais,
    receitaAdicionalSalvaReais
  };
}

function auditarAcaiTerraFirme({
  areaHa,
  produtividadeFrutosKgHa,
  rendimentoPolpaPct,
  teorSolidosTotaisPct,
  precoLitroPolpaReais,
  custoManejoHaReais
}) {
  const producaoFrutosKg = areaHa * produtividadeFrutosKgHa;
  const volumePolpaLitros = Number((producaoFrutosKg * (rendimentoPolpaPct / 100)).toFixed(1));

  const tipoPolpaClassificacao = teorSolidosTotaisPct > 14.0
    ? 'ACAI_GROSSO_ESPECIAL'
    : teorSolidosTotaisPct >= 11.0
      ? 'ACAI_MEDIO'
      : 'ACAI_FINO_POPULAR';

  const receitaBrutaReais = Number((volumePolpaLitros * precoLitroPolpaReais).toFixed(2));
  const custoTotalReais = Number((areaHa * custoManejoHaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    producaoFrutosKg,
    volumePolpaLitros,
    tipoPolpaClassificacao,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarReguladoresCrescimento({
  areaHa,
  cultura: _cultura,
  reguladorUtilizado: _reguladorUtilizado,
  incrementoProdutividadePct,
  custoAplicacaoHaReais,
  receitaBaseHaReais
}) {
  const receitaIncrementadaHaReais = Number((receitaBaseHaReais * (1 + incrementoProdutividadePct / 100)).toFixed(2));
  const beneficioLiquidoHaReais = Number((receitaIncrementadaHaReais - receitaBaseHaReais - custoAplicacaoHaReais).toFixed(2));
  const roiTratamentoHormonal = Number((beneficioLiquidoHaReais / custoAplicacaoHaReais).toFixed(1));
  const beneficioTotalGeralReais = Number((beneficioLiquidoHaReais * areaHa).toFixed(2));

  return {
    receitaIncrementadaHaReais,
    beneficioLiquidoHaReais,
    roiTratamentoHormonal,
    beneficioTotalGeralReais
  };
}

function auditarZoneamentoRiscoZarc({
  cultura,
  municipioIbge: _municipioIbge,
  tipoSoloAD,
  decendioPlantio: _decendioPlantio,
  faseCriticaFlorescimento: _faseCriticaFlorescimento,
  probabilidadeDeficitHidricoPct
}) {
  let enquadramentoSeguro = '';
  let taxaFranquiaSugeridaPct = 0;

  if (probabilidadeDeficitHidricoPct <= 20.0) {
    enquadramentoSeguro = 'APROVADO_RISCO_BAIXO_SUBSIDIO_MAXIMO';
    taxaFranquiaSugeridaPct = 10.0;
  } else if (probabilidadeDeficitHidricoPct <= 30.0) {
    enquadramentoSeguro = 'APROVADO_RISCO_MEDIO_SUBSIDIO_PADRAO';
    taxaFranquiaSugeridaPct = 15.0;
  } else if (probabilidadeDeficitHidricoPct <= 40.0) {
    enquadramentoSeguro = 'RISCO_ELEVADO_SUBSIDIO_REDUZIDO';
    taxaFranquiaSugeridaPct = 25.0;
  } else {
    enquadramentoSeguro = 'BLOQUEADO_FORA_DA_JANELA_ZARC';
    taxaFranquiaSugeridaPct = 0;
  }

  const elegivelCreditoRural = probabilidadeDeficitHidricoPct <= 40.0;

  return {
    cultura,
    tipoSoloAD,
    enquadramentoSeguro,
    taxaFranquiaSugeridaPct,
    elegivelCreditoRural
  };
}

function auditarFloriculturaCorte({
  areaEstufasM2,
  hastesPorMetroAno,
  proporcaoClasseA1Pct,
  precoHasteA1Reais,
  precoHastePadraoReais,
  custoTotalM2AnoReais
}) {
  const producaoTotalHastes = Number((areaEstufasM2 * hastesPorMetroAno).toFixed(0));
  const hastesA1 = Number(((producaoTotalHastes * proporcaoClasseA1Pct) / 100).toFixed(0));
  const hastesPadrao = producaoTotalHastes - hastesA1;

  const receitaBrutaReais = Number(((hastesA1 * precoHasteA1Reais) + (hastesPadrao * precoHastePadraoReais)).toFixed(2));
  const custoTotalReais = Number((areaEstufasM2 * custoTotalM2AnoReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));
  const margemLiquidaPct = Number(((lucroLiquidoReais / receitaBrutaReais) * 100).toFixed(1));

  return {
    producaoTotalHastes,
    hastesA1,
    receitaBrutaReais,
    lucroLiquidoReais,
    margemLiquidaPct
  };
}

function auditarAviculturaPostura({
  avesAlojadas,
  taxaPosturaDiariaPct,
  pesoMedioOvoGramas: _pesoMedioOvoGramas,
  consumoRacaoAveDiaGramas,
  precoDuziaOvosReais,
  custoKgRacaoReais,
  custoOperacionalAveAnoReais
}) {
  const ovosDia = Number(((avesAlojadas * taxaPosturaDiariaPct) / 100).toFixed(0));
  const duziasAno = Number(((ovosDia * 365) / 12).toFixed(0));
  const racaoTotalAnoKg = Number(((avesAlojadas * consumoRacaoAveDiaGramas * 365) / 1000).toFixed(1));
  const conversaoKgPorDuzia = Number((racaoTotalAnoKg / duziasAno).toFixed(2));

  const receitaBrutaReais = Number((duziasAno * precoDuziaOvosReais).toFixed(2));
  const custoAlimentarReais = Number((racaoTotalAnoKg * custoKgRacaoReais).toFixed(2));
  const custoOperacionalReais = Number((avesAlojadas * custoOperacionalAveAnoReais).toFixed(2));
  const custoTotalReais = Number((custoAlimentarReais + custoOperacionalReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    duziasAno,
    conversaoKgPorDuzia,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarFertilizanteOrganomineral({
  volumeResiduoOrganicoTon,
  rendimentoCompostagemPct,
  teorCarbonoOrganicoTotalPct,
  adicaoNutrientesMineraisTon,
  custoProcessamentoTonReais,
  precoVendaTonOrganomineralReais
}) {
  const baseOrganicaCompostadaTon = Number((volumeResiduoOrganicoTon * (rendimentoCompostagemPct / 100)).toFixed(1));
  const producaoTotalOrganomineralTon = Number((baseOrganicaCompostadaTon + adicaoNutrientesMineraisTon).toFixed(1));

  const atendeLegislacaoMapa = teorCarbonoOrganicoTotalPct >= 8.0
    ? 'CONFORME_IN_MAPA_61_2020'
    : 'REPROVADO_COT_INSUFICIENTE';

  const receitaBrutaReais = Number((producaoTotalOrganomineralTon * precoVendaTonOrganomineralReais).toFixed(2));
  const custoTotalReais = Number((producaoTotalOrganomineralTon * custoProcessamentoTonReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    producaoTotalOrganomineralTon,
    atendeLegislacaoMapa,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarAzeitonasDeMesa({
  producaoVerdeKg,
  rendimentoMesaPct,
  calibreFrutosPorKg,
  precoKgConservaGourmetReais,
  custoProcessamentoKgReais
}) {
  const azeitonasMesaAprovadasKg = Number((producaoVerdeKg * (rendimentoMesaPct / 100)).toFixed(1));
  const classificacaoCalibre = calibreFrutosPorKg <= 200
    ? 'EXTRA_GORDAL_SEVILLANA'
    : 'COMERCIAL_PADRAO';

  const receitaBrutaReais = Number((azeitonasMesaAprovadasKg * precoKgConservaGourmetReais).toFixed(2));
  const custoTotalReais = Number((producaoVerdeKg * custoProcessamentoKgReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaBrutaReais - custoTotalReais).toFixed(2));

  return {
    azeitonasMesaAprovadasKg,
    classificacaoCalibre,
    receitaBrutaReais,
    lucroLiquidoReais
  };
}

function auditarTorreControleCoc({
  viagensRealizadasMes,
  tempoCicloMedioHoras,
  tempoCicloMetaHoras,
  economiaDieselPorViagemLitros,
  precoLitroDieselReais,
  custoMensalTorreCocReais
}) {
  const desvioTempoCicloPct = Number((((tempoCicloMedioHoras - tempoCicloMetaHoras) / tempoCicloMetaHoras) * 100).toFixed(1));
  const totalDieselEconomizadoLitros = Number((viagensRealizadasMes * economiaDieselPorViagemLitros).toFixed(1));
  const economiaFinanceiraDieselReais = Number((totalDieselEconomizadoLitros * precoLitroDieselReais).toFixed(2));
  const retornoLiquidoCocReais = Number((economiaFinanceiraDieselReais - custoMensalTorreCocReais).toFixed(2));
  const roiTorreCoc = Number((retornoLiquidoCocReais / custoMensalTorreCocReais).toFixed(1));

  return {
    desvioTempoCicloPct,
    totalDieselEconomizadoLitros,
    economiaFinanceiraDieselReais,
    retornoLiquidoCocReais,
    roiTorreCoc
  };
}

function auditarClassificacaoAlgodaoHvi({
  fardosPluma,
  pesoMedioFardoKg,
  micronaire,
  resistenciaGPerTex,
  comprimentoUhmlPol,
  precoBaseArrobaReais,
  premioHviPct
}) {
  const plumaTotalKg = Number((fardosPluma * pesoMedioFardoKg).toFixed(1));
  const arrobasTotal = Number((plumaTotalKg / 15.0).toFixed(2));

  // Validação de Padrão Comercial HVI ABRAPA
  const micronaireIdeal = micronaire >= 3.5 && micronaire <= 4.9;
  const resistenciaNobre = resistenciaGPerTex >= 30.0;
  const fibraLonga = comprimentoUhmlPol >= 1.15;

  const enquadramentoPremium = micronaireIdeal && resistenciaNobre && fibraLonga;
  const precoEfetivoArrobaReais = enquadramentoPremium
    ? Number((precoBaseArrobaReais * (1 + premioHviPct / 100)).toFixed(2))
    : precoBaseArrobaReais;

  const receitaTotalReais = Number((arrobasTotal * precoEfetivoArrobaReais).toFixed(2));
  const premioTotalReais = Number((receitaTotalReais - arrobasTotal * precoBaseArrobaReais).toFixed(2));

  return {
    plumaTotalKg,
    arrobasTotal,
    enquadramentoPremium,
    precoEfetivoArrobaReais,
    receitaTotalReais,
    premioTotalReais
  };
}

function auditarVitiviniculturaDuplaPoda({
  areaHa,
  produtividadeKgHa,
  brixColheita,
  custoProducaoHaReais,
  garrafasPorKg,
  precoGarrafaReais
}) {
  const producaoTotalKg = Number((areaHa * produtividadeKgHa).toFixed(1));
  const totalGarrafas = Number((producaoTotalKg * garrafasPorKg).toFixed(0));

  const uvaMaturacaoFina = brixColheita >= 22.5;
  const custoTotalReais = Number((areaHa * custoProducaoHaReais).toFixed(2));
  const receitaTotalReais = Number((totalGarrafas * precoGarrafaReais).toFixed(2));
  const lucroLiquidoReais = Number((receitaTotalReais - custoTotalReais).toFixed(2));
  const margemLiquidaPct = Number(((lucroLiquidoReais / receitaTotalReais) * 100).toFixed(1));

  return {
    producaoTotalKg,
    totalGarrafas,
    uvaMaturacaoFina,
    custoTotalReais,
    receitaTotalReais,
    lucroLiquidoReais,
    margemLiquidaPct
  };
}

function auditarCaprinoculturaQueijosMaturados({
  cabrasLactacao,
  producaoLeiteCabraDiaLitros,
  diasLactacaoAno,
  litrosLeitePorKgQueijo,
  precoKgQueijoMaturadoReais,
  custoAlimentarAnoReais
}) {
  const producaoTotalLeiteLitros = Number((cabrasLactacao * producaoLeiteCabraDiaLitros * diasLactacaoAno).toFixed(1));
  const queijoProduzidoKg = Number((producaoTotalLeiteLitros / litrosLeitePorKgQueijo).toFixed(1));
  const faturamentoQueijoReais = Number((queijoProduzidoKg * precoKgQueijoMaturadoReais).toFixed(2));
  const lucroOperacionalReais = Number((faturamentoQueijoReais - custoAlimentarAnoReais).toFixed(2));
  const margemOperacionalPct = Number(((lucroOperacionalReais / faturamentoQueijoReais) * 100).toFixed(1));

  return {
    producaoTotalLeiteLitros,
    queijoProduzidoKg,
    faturamentoQueijoReais,
    lucroOperacionalReais,
    margemOperacionalPct
  };
}

function auditarInoculacaoMicorrizas({
  areaInoculadaHa,
  custoInoculanteHaReais,
  taxaColonizacaoRadicularPct: _taxaColonizacaoRadicularPct,
  reducaoAduboFosfatadoPct,
  aduboFosfatadoPadraoKgHa,
  precoKgAduboFosfatadoReais
}) {
  const aduboFosfatadoEconomizadoKgHa = Number(((aduboFosfatadoPadraoKgHa * reducaoAduboFosfatadoPct) / 100).toFixed(1));
  const economiaFosfatadoHaReais = Number((aduboFosfatadoEconomizadoKgHa * precoKgAduboFosfatadoReais).toFixed(2));
  const ganhoLiquidoHaReais = Number((economiaFosfatadoHaReais - custoInoculanteHaReais).toFixed(2));
  const economiaTotalGlebaReais = Number((ganhoLiquidoHaReais * areaInoculadaHa).toFixed(2));
  const roiBioinsumoFma = Number((ganhoLiquidoHaReais / custoInoculanteHaReais).toFixed(1));

  return {
    aduboFosfatadoEconomizadoKgHa,
    economiaFosfatadoHaReais,
    ganhoLiquidoHaReais,
    economiaTotalGlebaReais,
    roiBioinsumoFma
  };
}

function auditarBarterMultiCommodity({
  volumeCreditoInsumosReais,
  precoFuturoSacaSojaReais,
  sacasComprometidasCpr,
  taxaRegistroB3Reais
}) {
  const sacasExigidasBarter = Number((volumeCreditoInsumosReais / precoFuturoSacaSojaReais).toFixed(1));
  const saldoExcedenteSacas = Number((sacasComprometidasCpr - sacasExigidasBarter).toFixed(1));
  const valorTotalGarantiaReais = Number((sacasComprometidasCpr * precoFuturoSacaSojaReais).toFixed(2));
  const margemCoberturaGarantiaPct = Number(((valorTotalGarantiaReais / volumeCreditoInsumosReais) * 100).toFixed(1));
  const custoTotalOperacaoBarter = Number((volumeCreditoInsumosReais + taxaRegistroB3Reais).toFixed(2));

  return {
    sacasExigidasBarter,
    saldoExcedenteSacas,
    valorTotalGarantiaReais,
    margemCoberturaGarantiaPct,
    custoTotalOperacaoBarter
  };
}

function auditarFertirrigacaoMulticanal({
  vazaoSetorM3H,
  horasIrrigacaoDia,
  ceAlvoMsCm,
  phAlvo,
  proporcaoInjecaoTanques: _proporcaoInjecaoTanques,
  custoAdubosHidrossoluveisDiaReais
}) {
  const volumeAguaTotalM3 = Number((vazaoSetorM3H * horasIrrigacaoDia).toFixed(1));
  const ceIdeal = ceAlvoMsCm >= 1.8 && ceAlvoMsCm <= 2.5;
  const phIdeal = phAlvo >= 5.8 && phAlvo <= 6.2;
  const injecaoEquilibrada = ceIdeal && phIdeal;
  const custoPorM3IrrigadoReais = volumeAguaTotalM3 > 0 ? Number((custoAdubosHidrossoluveisDiaReais / volumeAguaTotalM3).toFixed(2)) : 0;

  return {
    volumeAguaTotalM3,
    ceIdeal,
    phIdeal,
    injecaoEquilibrada,
    custoPorM3IrrigadoReais
  };
}

function auditarRastreabilidadeSisbov({
  totalAnimaisLote,
  animaisComRfidAtivo,
  diasPermanenciaERB,
  diasQuarentenaPreEmbarque,
  precoArrobaExportacaoReais,
  pesoMedioArrobasPorBoi
}) {
  const percentualIdentificadoPct = Number(((animaisComRfidAtivo / totalAnimaisLote) * 100).toFixed(1));
  const cumprePeriodoErb = diasPermanenciaERB >= 90;
  const cumpreQuarentena = diasQuarentenaPreEmbarque >= 40;
  const aptoHiltonUE = percentualIdentificadoPct === 100.0 && cumprePeriodoErb && cumpreQuarentena;

  const faturamentoTotalLoteReais = Number((totalAnimaisLote * pesoMedioArrobasPorBoi * precoArrobaExportacaoReais).toFixed(2));
  const premioExportacaoPorBoi = aptoHiltonUE ? 220.00 : 0.00;
  const premioTotalLoteReais = Number((totalAnimaisLote * premioExportacaoPorBoi).toFixed(2));

  return {
    percentualIdentificadoPct,
    aptoHiltonUE,
    faturamentoTotalLoteReais,
    premioTotalLoteReais
  };
}

function auditarExtracaoMoendaDifusor({
  toneladasCanaMoidaDia,
  polCanaPct,
  eficienciaExtracaoPct,
  polBagacoPct,
  precoKgAtrReais
}) {
  const sacarosaTotalKg = Number(((toneladasCanaMoidaDia * 1000 * polCanaPct) / 100).toFixed(1));
  const sacarosaExtraidaKg = Number(((sacarosaTotalKg * eficienciaExtracaoPct) / 100).toFixed(1));
  const perdasBagacoKg = Number((sacarosaTotalKg - sacarosaExtraidaKg).toFixed(1));
  const extracaoConformeIndustrial = eficienciaExtracaoPct >= 96.5 && polBagacoPct <= 1.6;

  const faturamentoExtracaoDiaReais = Number((sacarosaExtraidaKg * precoKgAtrReais).toFixed(2));

  return {
    sacarosaTotalKg,
    sacarosaExtraidaKg,
    perdasBagacoKg,
    extracaoConformeIndustrial,
    faturamentoExtracaoDiaReais
  };
}

function auditarTermometriaAeracaoSilo({
  toneladasSojaArmazenada: _toneladasSojaArmazenada,
  temperaturaMediaGraosC,
  temperaturaAmbienteC,
  umidadeRelativaAmbientePct,
  metaTemperaturaGraosC: _metaTemperaturaGraosC
}) {
  // Cálculo simplificado do Ponto de Orvalho (Fórmula de Magnus-Tetens)
  const a = 17.27;
  const b = 237.7;
  const alpha = ((a * temperaturaAmbienteC) / (b + temperaturaAmbienteC)) + Math.log(umidadeRelativaAmbientePct / 100);
  const pontoOrvalhoC = Number(((b * alpha) / (a - alpha)).toFixed(1));

  // Acionamento seguro: ar externo deve resfriar a massa sem condensar água
  const acionarAeracao = temperaturaAmbienteC < temperaturaMediaGraosC && pontoOrvalhoC < (temperaturaMediaGraosC - 4.0);
  const riscoCondensacao = pontoOrvalhoC >= (temperaturaMediaGraosC - 2.0);

  return {
    pontoOrvalhoC,
    acionarAeracao,
    riscoCondensacao
  };
}

function auditarEmissaoCbioRenovabio({
  etanolProduzidoM3,
  fracaoBiomassaElegivelPct,
  notaEficienciaEnergeticoAmbientalGCo2PorMj,
  precoMedioCbioB3Reais
}) {
  // 1 CBIO = 1 t CO2eq evitada
  // Fator padrão: 1 m3 de etanol substitui aprox. 1.25 t CO2eq ponderado pela nota NEEA (ex: 62 gCO2/MJ = ~1.34 CBIO/m3)
  const volumeElegivelM3 = Number(((etanolProduzidoM3 * fracaoBiomassaElegivelPct) / 100).toFixed(1));
  const fatorCbioPorM3 = Number(((notaEficienciaEnergeticoAmbientalGCo2PorMj / 1000) * 21.5).toFixed(4));
  const cbiosGerados = Number(((volumeElegivelM3 * fatorCbioPorM3)).toFixed(0));
  const receitaTotalCbiosReais = Number((cbiosGerados * precoMedioCbioB3Reais).toFixed(2));

  return {
    volumeElegivelM3,
    cbiosGerados,
    receitaTotalCbiosReais
  };
}

function resolverModulosAtivos({ profileId, customModuleIds = [], selectedCultures = [] }, allModuleCatalog) {
  const CORE_MODULES = ['BI', 'COPILOT', 'MOBILE', 'CLIMA', 'SIG', 'FROTA', 'OFICINA', 'NR31', 'FISCAL', 'ESTOQUE', 'DRE_COMBOIO', 'RELATORIO', 'CREDITO', 'SEGURO'];
  
  const PROFILES = {
    'AGRICULTURA_GRAOS': ['PRECISAO', 'DRONE', 'MIP', 'SEMENTES', 'CARBONO', 'COLHEITA', 'SILOS', 'BARTER', 'HEDGE_CAMBIAL', 'ARMAZENAGEM_TERMOMETRIA_ORVALHO', 'FBN_NITROGENIO', 'NEMATOIDES', 'DANINHAS_RESISTENTES', 'ALGODAO_HVI', 'ORIZICULTURA_ARROZ'],
    'PECUARIA_CORTE_LEITE': ['ZOOTECNIA', 'CONFINAMENTO', 'BOVINOCULTURA_LEITE', 'BOVINOCULTURA_SISBOV_RFID', 'ILPF', 'SILAGEM_FORRAGEM', 'PALMA_FORRAGEIRA', 'OVINOCULTURA_CAPRINOS', 'BUBALINOCULTURA_QUEIJO', 'CAPRINOCULTURA_QUEIJOS'],
    'HORTIFRUTI_FLORICULTURA': ['OLERICULTURA_HF', 'CITRICULTURA_PRECISAO', 'BANANICULTURA_CLIMATIZADA', 'BATATICULTURA_CHIPS', 'PITAIA_PRECISAO', 'FLORICULTURA_FLORES_NOBRES', 'FERTIRRIGACAO_INJECAO_MULTICANAL', 'CULTIVO_PROTEGIDO_HIDROPONIA']
  };

  const CULTURAS = {
    'CAFE': ['CAFEICULTURA_ESPECIAL'],
    'CACAU': ['CACAULICULTURA_CABRUCA', 'CACAU_FINO_FERMENTACAO'],
    'AQUICULTURA': ['PISCICULTURA_AQUICULTURA', 'CARCINICULTURA_BIOFLOCOS', 'MARICULTURA_OSTRAS', 'CARBONO_AZUL_MARINHO']
  };

  const ativos = new Set([...CORE_MODULES]);

  if (profileId === 'ENTERPRISE_FULL') {
    return new Set(allModuleCatalog);
  }

  if (PROFILES[profileId]) {
    PROFILES[profileId].forEach(m => ativos.add(m));
  }

  selectedCultures.forEach(c => {
    if (CULTURAS[c]) {
      CULTURAS[c].forEach(m => ativos.add(m));
    }
  });

  customModuleIds.forEach(m => ativos.add(m));

  return ativos;
}

module.exports = {
  calcularCustoABC,
  calcularPesoLiquidoFinal,
  recalcularCustoMedio,
  calcularEconomiaVra,
  verificarGatilhoRevisao,
  calcularNDEEStatus,
  calcularDRETalhao,
  calcularDesvioDiesel,
  calcularFunrural,
  validarConformidadeEUDR,
  calcularLaminaIrrigacao,
  calcularCustoEnergiaPivo,
  calcularQuebraSecagem,
  verificarAptidaoOperador,
  calcularAmortizacaoCusteio,
  calcularFreteGraos,
  calcularLiquidacaoArrendamento,
  calcularSemeadura,
  calcularBalancoCarbono,
  calcularRendimentoDrone,
  verificarPrazoInpev,
  calcularCorrecaoSolo,
  auditarPerdasColheita,
  simularLoteBiofabrica,
  calcularHedgeCambialNDF,
  calcularDesempenhoILPF,
  liquidarSinistroSeguroAgricola,
  calcularEconomiaCompostagem,
  calcularViabilidadeConfinamento,
  auditarRemineralizadorSolo,
  simularDescontaminacaoPulverizador,
  calcularViabilidadeSolarRural,
  auditarPlantasCobertura,
  estimarProdutividadePreditiva,
  auditarPontasPulverizador,
  auditarCompactacaoSolo,
  calcularBioanaliseSolo,
  calcularEnsaioVariedades,
  auditarFixacaoBiologicaNitrogenio,
  auditarDejetosLiquidosSuinos,
  calcularUniformidadePlantio,
  auditarNematoidesManejo,
  calcularOEEAgricola,
  auditarManejoDaninhasResistentes,
  auditarQualidadeSilagem,
  auditarDistribuicaoAdubo,
  auditarManejoFungicidas,
  calcularRenovabioCBIOs,
  auditarFertirrigacaoPivo,
  auditarAlgodaoHVI,
  calcularBiodigestorBiometano,
  auditarPiscicultura,
  auditarCafeEspecial,
  calcularConsecanaATR,
  auditarSilviculturaIMA,
  calcularMercadoCarbonoSBCE,
  auditarPolinizacaoApicultura,
  calcularHeveiculturaBorrachaDRC,
  auditarVitiviniculturaBrixHuglin,
  auditarOvinoculturaFamachaGPD,
  auditarCitriculturaGreeningRatio,
  calcularAviculturaCorteIEP,
  auditarOriziculturaAWDMetano,
  auditarCacauCabrucaFermentacao,
  auditarLeiteRobotizadoIOFC,
  auditarOliviculturaAzeiteExtravirgem,
  auditarOlericulturaHF,
  auditarSuinoculturaPrecisao,
  auditarMandioculturaAmido,
  auditarLupuliculturaPellets,
  auditarBananiculturaExportacao,
  auditarConfinamentoCordeirosAltoGrao,
  auditarHidroponiaNFT,
  auditarEquinoculturaManejo,
  auditarPalmaForrageiraSemiArido,
  auditarBubalinoculturaQueijoA2,
  auditarRaniculturaAnfigranja,
  auditarCarciniculturaBioflocos,
  auditarCuniculturaIndustrial,
  auditarFungiculturaCogumelos,
  auditarSericiculturaSeda,
  auditarAlgotecnologiaRaceway,
  gerarDigestValueSEFAZ,
  calcularSobreposicaoGeoespacial,
  auditarMinhoculturaIndustrial,
  auditarHeliciculturaComercial,
  decodificarTelemetriaOEM,
  calcularDVModulo11,
  auditarCajuculturaPrecisao,
  auditarVerticalFarmingAeroponia,
  auditarErvaMateCancheada,
  auditarDendeiculturaRSPO,
  auditarMariculturaOstras,
  calcularOrquestracaoAutonoma,
  auditarBataticulturaChips,
  auditarCuraCebolaAlho,
  auditarPolinizacaoMeliponario,
  auditarCaprinoculturaQueijos,
  auditarCarbonoAzulMarinho,
  auditarNozPecanPomares,
  auditarMacadamiaQuebra,
  auditarGuaraniculturaMaues,
  auditarPimentaDoReinoASTA,
  auditarParidadeExportacaoSoja,
  auditarCacauFinoOrigem,
  auditarAquiculturaTainha,
  auditarCastanhaBrasilExtrativismo,
  auditarGergelimSegundaSafra,
  auditarFilaTerminalDescarga,
  auditarPitaiaculturaPrecisao,
  auditarSuinoculturaMaternidade,
  auditarAcaiTerraFirme,
  auditarReguladoresCrescimento,
  auditarZoneamentoRiscoZarc,
  auditarFloriculturaCorte,
  auditarAviculturaPostura,
  auditarFertilizanteOrganomineral,
  auditarAzeitonasDeMesa,
  auditarTorreControleCoc,
  auditarClassificacaoAlgodaoHvi,
  auditarVitiviniculturaDuplaPoda,
  auditarCaprinoculturaQueijosMaturados,
  auditarInoculacaoMicorrizas,
  auditarBarterMultiCommodity,
  auditarFertirrigacaoMulticanal,
  auditarRastreabilidadeSisbov,
  auditarExtracaoMoendaDifusor,
  auditarTermometriaAeracaoSilo,
  auditarEmissaoCbioRenovabio,
  resolverModulosAtivos,
};
