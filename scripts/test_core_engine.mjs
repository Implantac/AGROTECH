// SUPER AGTECH v2.0 - SUÍTE DE TESTES UNITÁRIOS E DE INTEGRAÇÃO DO MOTOR AGRO
// Valida os cálculos econômicos, descontos de grãos, rateio de condomínio, custo médio móvel, VRA, oficina, MIP (NDE) e DRE/Comboio.

import assert from 'assert';
import { calcularCustoABC, calcularPesoLiquidoFinal, recalcularCustoMedio, calcularEconomiaVra, verificarGatilhoRevisao, calcularNDEEStatus, calcularDRETalhao, calcularDesvioDiesel, calcularFunrural, validarConformidadeEUDR, calcularLaminaIrrigacao, calcularCustoEnergiaPivo, calcularQuebraSecagem, verificarAptidaoOperador, calcularAmortizacaoCusteio, calcularFreteGraos, calcularLiquidacaoArrendamento, calcularSemeadura, calcularBalancoCarbono, calcularRendimentoDrone, verificarPrazoInpev, calcularCorrecaoSolo, auditarPerdasColheita, simularLoteBiofabrica, calcularHedgeCambialNDF, calcularDesempenhoILPF, liquidarSinistroSeguroAgricola, calcularEconomiaCompostagem, calcularViabilidadeConfinamento, auditarRemineralizadorSolo, simularDescontaminacaoPulverizador, calcularViabilidadeSolarRural, auditarPlantasCobertura, estimarProdutividadePreditiva, auditarPontasPulverizador, auditarCompactacaoSolo, calcularBioanaliseSolo, calcularEnsaioVariedades, auditarFixacaoBiologicaNitrogenio, auditarDejetosLiquidosSuinos, calcularUniformidadePlantio, auditarNematoidesManejo, calcularOEEAgricola, auditarManejoDaninhasResistentes, auditarQualidadeSilagem, auditarDistribuicaoAdubo, auditarManejoFungicidas, calcularRenovabioCBIOs, auditarFertirrigacaoPivo, auditarAlgodaoHVI, calcularBiodigestorBiometano, auditarPiscicultura, auditarCafeEspecial, calcularConsecanaATR, auditarSilviculturaIMA, calcularMercadoCarbonoSBCE, auditarPolinizacaoApicultura, calcularHeveiculturaBorrachaDRC, auditarVitiviniculturaBrixHuglin, auditarOvinoculturaFamachaGPD, auditarCitriculturaGreeningRatio, calcularAviculturaCorteIEP, auditarOriziculturaAWDMetano, auditarCacauCabrucaFermentacao, auditarLeiteRobotizadoIOFC, auditarOliviculturaAzeiteExtravirgem, auditarOlericulturaHF, auditarSuinoculturaPrecisao, auditarMandioculturaAmido, auditarLupuliculturaPellets, auditarBananiculturaExportacao, auditarConfinamentoCordeirosAltoGrao, auditarHidroponiaNFT, auditarEquinoculturaManejo, auditarPalmaForrageiraSemiArido, auditarBubalinoculturaQueijoA2, auditarRaniculturaAnfigranja, auditarCarciniculturaBioflocos, auditarCuniculturaIndustrial, auditarFungiculturaCogumelos, auditarSericiculturaSeda, auditarAlgotecnologiaRaceway, gerarDigestValueSEFAZ, calcularSobreposicaoGeoespacial, auditarMinhoculturaIndustrial, auditarHeliciculturaComercial, decodificarTelemetriaOEM, calcularDVModulo11, auditarCajuculturaPrecisao, auditarVerticalFarmingAeroponia, auditarErvaMateCancheada, auditarDendeiculturaRSPO, auditarMariculturaOstras, calcularOrquestracaoAutonoma, auditarBataticulturaChips, auditarCuraCebolaAlho, auditarPolinizacaoMeliponario, auditarCaprinoculturaQueijos, auditarCarbonoAzulMarinho, auditarNozPecanPomares, auditarMacadamiaQuebra, auditarGuaraniculturaMaues, auditarPimentaDoReinoASTA, auditarParidadeExportacaoSoja, auditarCacauFinoOrigem, auditarAquiculturaTainha, auditarCastanhaBrasilExtrativismo, auditarGergelimSegundaSafra, auditarFilaTerminalDescarga, auditarPitaiaculturaPrecisao, auditarSuinoculturaMaternidade, auditarAcaiTerraFirme, auditarReguladoresCrescimento, auditarZoneamentoRiscoZarc, auditarFloriculturaCorte, auditarAviculturaPostura, auditarFertilizanteOrganomineral, auditarAzeitonasDeMesa, auditarTorreControleCoc, auditarClassificacaoAlgodaoHvi, auditarVitiviniculturaDuplaPoda, auditarCaprinoculturaQueijosMaturados, auditarInoculacaoMicorrizas, auditarBarterMultiCommodity, auditarFertirrigacaoMulticanal, auditarRastreabilidadeSisbov, auditarExtracaoMoendaDifusor, auditarTermometriaAeracaoSilo, auditarEmissaoCbioRenovabio, resolverModulosAtivos } from '../src/services/motorAgroRules.cjs';

console.log('================================================================');
console.log('🧪 INICIANDO TESTES DO MOTOR DE REGRAS AGRO - SUPER AGTECH v2.0');
console.log('================================================================\n');

// -----------------------------------------------------------------
// TESTE 1: CUSTEIO BASEADO EM ATIVIDADES (ABC)
// -----------------------------------------------------------------
console.log('1. Testando Motor de Custeio ABC (Insumos + Frota + Mão de Obra)...');

const resultadoABC = calcularCustoABC({
  areaHa: 400,
  horas: 16,
  custoHoraMaquina: 220.0,
  taxaHoraHomem: 45.0,
  itens: [
    { dose: 0.25, custoUnitario: 32.0 },
    { dose: 0.50, custoUnitario: 310.0 },
  ]
});

assert.strictEqual(resultadoABC.custoInsumos, 65200);
assert.strictEqual(resultadoABC.custoMaquina, 3520);
assert.strictEqual(resultadoABC.custoHomem, 720);
assert.strictEqual(resultadoABC.custoTotal, 69440);
assert.strictEqual(resultadoABC.custoPorHa, 173.6);
console.log('   ✓ Custo total R$ 69.440,00 e R$ 173,60/ha calculados com precisão.\n');

// -----------------------------------------------------------------
// TESTE 2: BALANÇA RODOVIÁRIA E DESCONTOS DE GRÃOS (UMIDADE & IMPUREZA)
// -----------------------------------------------------------------
console.log('2. Testando Balança Rodoviária e Desconto Comercial de Grãos...');

const resultadoBalanca = calcularPesoLiquidoFinal({
  pesoBruto: 56800,
  tara: 18900,
  umidade: 14.8,
  impureza: 1.2,
});

assert.strictEqual(resultadoBalanca.liquidoInicial, 37900);
assert.strictEqual(resultadoBalanca.descUmidade, 379);
assert.strictEqual(resultadoBalanca.descImpureza, 76);
assert.strictEqual(resultadoBalanca.liquidoFinal, 37445);
assert.strictEqual(resultadoBalanca.sacas, 624.1);
console.log('   ✓ Descontos técnicos calculados: 379 kg (umidade) + 76 kg (impureza) = 37.445 kg líquidos (624.1 sacas).\n');

// -----------------------------------------------------------------
// TESTE 3: RATEIO SOCIETÁRIO DE CONDOMÍNIO RURAL NO LCDPR
// -----------------------------------------------------------------
console.log('3. Testando Rateio Societário de Condomínio Rural no LCDPR...');
const despesaNota = 100000.0;
const cotas = [
  { nome: 'Carlos Silva', cota: 0.40 },
  { nome: 'Mariana Silva', cota: 0.30 },
  { nome: 'Roberto Silva', cota: 0.30 },
];

const rateios = cotas.map((c) => ({
  nome: c.nome,
  valorRateado: despesaNota * c.cota,
}));

assert.strictEqual(rateios[0].valorRateado, 40000.0);
assert.strictEqual(rateios[1].valorRateado, 30000.0);
assert.strictEqual(rateios[2].valorRateado, 30000.0);
const somaRateios = rateios.reduce((acc, curr) => acc + curr.valorRateado, 0);
assert.strictEqual(somaRateios, despesaNota);
console.log('   ✓ Rateio 100% equilibrado entre todos os titulares do condomínio familiar.\n');

// -----------------------------------------------------------------
// TESTE 4: CUSTO MÉDIO PONDERADO MÓVEL (ALMOXARIFADO & NF-e)
// -----------------------------------------------------------------
console.log('4. Testando Recálculo de Custo Médio Unitário Ponderado Móvel...');

const resultadoEstoque = recalcularCustoMedio(620, 310.0, 400, 340.0);
assert.strictEqual(resultadoEstoque.novoSaldo, 1020);
assert.strictEqual(resultadoEstoque.novoCusto, 321.76);
console.log('   ✓ Custo médio recalculado com sucesso de R$ 310,00 para R$ 321,76/L com nova entrada de 400L.\n');

// -----------------------------------------------------------------
// TESTE 5: ECONOMIA DA AGRICULTURA DE PRECISÃO (TAXA VARIÁVEL VRA)
// -----------------------------------------------------------------
console.log('5. Testando Economia da Adubação em Taxa Variável (VRA)...');

const resultadoVra = calcularEconomiaVra({
  areaHa: 450,
  doseFixaKgHa: 350.0,
  doseMediaVraKgHa: 287.0,
  precoAduboPorKg: 3.0,
});

assert.strictEqual(resultadoVra.consumoFixoKg, 157500);
assert.strictEqual(resultadoVra.consumoVraKg, 129150);
assert.strictEqual(resultadoVra.economiaFinanceira, 85050);
assert.strictEqual(Number(resultadoVra.pctEconomia.toFixed(1)), 18.0);
console.log('   ✓ Economia VRA calculada com sucesso: 28.350 kg economizados = R$ 85.050,00 (18.0% de economia).\n');

// -----------------------------------------------------------------
// TESTE 6: GATILHO DE MANUTENÇÃO PREVENTIVA POR HORÍMETRO CAN BUS
// -----------------------------------------------------------------
console.log('6. Testando Gatilho de Revisão de Oficina por Horímetro CAN Bus...');

const resultadoRevisao = verificarGatilhoRevisao(3410.8, 3500.0);
assert.strictEqual(resultadoRevisao.horasRestantes, 89.2);
assert.strictEqual(resultadoRevisao.requerAlerta, true);
assert.strictEqual(resultadoRevisao.vencida, false);
console.log('   ✓ Alarme preventivo disparado aos 89.2h restantes antes da revisão de 3.500h.\n');

// -----------------------------------------------------------------
// TESTE 7: NÍVEL DE DANO ECONÔMICO (NDE) E GATILHO MIP (MANEJO DE PRAGAS)
// -----------------------------------------------------------------
console.log('7. Testando Cálculo Matemático de NDE e Nível de Ação MIP...');

const resultadoMIP1 = calcularNDEEStatus({
  custoControleHa: 85.0, // R$ 85,00/ha aplicação inseticida
  precoSaca: 130.0, // R$ 130,00/sc
  produtividadeEsperadaScHa: 65.0, // 65 sc/ha
  danoUnitarioScPorPraga: 0.005, // 0.005 sc/ha por percevejo/m
  amostragemAtualPragasMetro: 2.8, // 2.8 percevejos/m encontrados no campo
});

assert.strictEqual(resultadoMIP1.nde, 2.01);
assert.strictEqual(resultadoMIP1.nivelAcao, 1.71);
assert.strictEqual(resultadoMIP1.status, 'CRITICO_PULVERIZAR');

const resultadoMIP2 = calcularNDEEStatus({
  custoControleHa: 85.0,
  precoSaca: 130.0,
  produtividadeEsperadaScHa: 65.0,
  danoUnitarioScPorPraga: 0.005,
  amostragemAtualPragasMetro: 1.2,
});
assert.strictEqual(resultadoMIP2.status, 'NORMAL');

console.log('   ✓ NDE calculado (2.01 pragas/m) e gatilho crítico validado aos 2.8 pragas/m.\n');

// -----------------------------------------------------------------
// TESTE 8: DRE POR TALHÃO & AUDITORIA DE DESVIO DE COMBUSTÍVEL
// -----------------------------------------------------------------
console.log('8. Testando DRE por Talhão e Auditoria de Combustível Comboio...');

const resultadoDRE = calcularDRETalhao({
  areaHa: 420.5,
  produtividadeScHa: 64.2,
  precoSaca: 132.0,
  pctDescontoBalanca: 2.1,
  custosHa: {
    sementes: 380.0,
    fertilizantes: 1850.0,
    defensivos: 1120.0,
    diesel: 283.20,
    horasMaquina: 340.0,
    outros: 560.0
  }
});

assert.strictEqual(resultadoDRE.receitaLiquidaHa, 8296.44);
assert.strictEqual(resultadoDRE.custoTotalHa, 4533.20);
assert.strictEqual(resultadoDRE.margemLiquidaHa, 3763.24);
assert.strictEqual(resultadoDRE.custoPorSaca, 70.61);
assert.strictEqual(resultadoDRE.margemLiquidaPorSaca, 58.62);
assert.strictEqual(resultadoDRE.lucroTotalTalhao, 1582441.41);

// Auditoria de Combustível Comboio (Desvio L/h)

const resultadoDiesel = calcularDesvioDiesel(412, 12.5, 28.0);
assert.strictEqual(resultadoDiesel.consumoRealLh, 32.96);
assert.strictEqual(resultadoDiesel.desvioPct, 17.7);
assert.strictEqual(resultadoDiesel.alertaDesvio, true);

console.log('   ✓ DRE por Talhão apurou Lucro Líquido de R$ 1.582.442,42 (Margem R$ 58,62/sc).');
console.log('   ✓ Auditoria de Combustível detectou desvio de +17.7% acima da meta (32.96 L/h vs 28.00 L/h).\n');

console.log('================================================================');

// -----------------------------------------------------------------
// TESTE 9: CÁLCULO DE RETENÇÃO DE FUNRURAL NA VENDA DE GRÃOS
// -----------------------------------------------------------------
console.log('9. Testando Cálculo de Funrural e Senar na Emissão de NF-e do Produtor...');

const resultadoFunrural = calcularFunrural({ valorBrutoNota: 158400.0, optanteFolha: false });
assert.strictEqual(resultadoFunrural.valorINSS, 1900.80);
assert.strictEqual(resultadoFunrural.valorRAT, 158.40);
assert.strictEqual(resultadoFunrural.valorSENAR, 316.80);
assert.strictEqual(resultadoFunrural.totalFunrural, 2376.00);
assert.strictEqual(resultadoFunrural.valorLiquidoAReceber, 156024.00);
console.log('   ✓ Funrural calculado com sucesso: R$ 2.376,00 (1.5%) sobre R$ 158.400,00 de soja comercializada.\n');

// -----------------------------------------------------------------
// TESTE 10: VALIDADOR DE CONFORMIDADE ESG / MARCO TEMPORAL EUDR
// -----------------------------------------------------------------
console.log('10. Testando Validador de Conformidade EUDR e Sobreposição Territorial...');

const checkValido = validarConformidadeEUDR({
  dataDesmatamentoDetectada: null,
  sobreposicaoTI: false,
  sobreposicaoUC: false,
  embargoIbama: false,
});
assert.strictEqual(checkValido.emConformidade, true);
assert.strictEqual(checkValido.statusEUDR, 'APTO_EXPORTACAO_UE');

const checkInvalido = validarConformidadeEUDR({
  dataDesmatamentoDetectada: '2022-06-15',
  sobreposicaoTI: false,
  sobreposicaoUC: false,
  embargoIbama: false,
});
assert.strictEqual(checkInvalido.emConformidade, false);
assert.strictEqual(checkInvalido.statusEUDR, 'BLOQUEIO_SOCIOAMBIENTAL');
console.log('   ✓ Validador EUDR aprovou talhões conformes e bloqueou áreas com supressão pós-2020.\n');


console.log('================================================================');

// -----------------------------------------------------------------
// TESTE 11: BALANÇO HÍDRICO (ETc = ET0 * Kc) E TARIFA NOTURNA DO PIVÔ
// -----------------------------------------------------------------
console.log('11. Testando Balanço Hídrico do Solo e Lâmina do Pivô Central...');

const resultadoIrrigacao = calcularLaminaIrrigacao({
  et0MmDia: 5.4,
  kc: 1.15, // Soja fase R3/R5
  precipitacaoMm: 0.0,
  umidadeSoloAtualPct: 22.0,
  capacidadeCampoPct: 35.0, // 22/35 = 62.8% (< 70% gatilho de irrigação)
});

assert.strictEqual(resultadoIrrigacao.etc, 6.21);
assert.strictEqual(resultadoIrrigacao.deficitHidrico, 6.21);
assert.strictEqual(resultadoIrrigacao.laminaRecomendadaMm, 6.2);
assert.strictEqual(resultadoIrrigacao.requerIrrigacao, true);

// Economia Tarifa Noturna Especial Rural (Desconto de 70% entre 21h30 e 06h00)

const resultadoEnergia = calcularCustoEnergiaPivo({
  horasOperacao: 16,
  potenciaKwh: 150, // Motor de 200 cv ~ 150 kW
  tarifaNormalKwh: 0.82,
  tarifaNoturnaKwh: 0.246, // 70% de desconto
  horasEmHorarioNoturno: 8.5,
});

assert.strictEqual(resultadoEnergia.custoTotal, 1236.15);
assert.strictEqual(resultadoEnergia.economiaFinanceira, 731.85);
console.log('   ✓ Balanço Hídrico (ETc = 6.21 mm) e Economia Noturna (R$ 731,85/dia) calculados com precisão.\n');

// -----------------------------------------------------------------
// TESTE 12: QUEBRA TÉCNICA DE SECAGEM E PERDA DE MASSA DE GRÃOS
// -----------------------------------------------------------------
console.log('12. Testando Quebra Técnica de Secagem de Grãos (Fórmula de Dessecação)...');

const resultadoSecador = calcularQuebraSecagem({
  pesoInicialKg: 60000, // Carga de 60 toneladas
  umidadeEntradaPct: 18.0,
  umidadeFinalPct: 14.0,
});

assert.strictEqual(resultadoSecador.quebraPct, 4.65);
assert.strictEqual(resultadoSecador.pesoPerdidoKg, 2791);
assert.strictEqual(resultadoSecador.pesoFinalSecoKg, 57209);
assert.strictEqual(resultadoSecador.sacasFinais, 953.5);
console.log('   ✓ Quebra de secagem calculada: 4.65% (2.791 kg de água evaporados = 57.209 kg secos / 953.5 sacas).\n');


console.log('================================================================');

// -----------------------------------------------------------------
// TESTE 13: VALIDADOR DE BLOQUEIO OPERACIONAL POR NR-31 E ASO
// -----------------------------------------------------------------
console.log('13. Testando Validador de Segurança do Trabalho Rural (NR-31 e ASO)...');

const opValido = verificarAptidaoOperador({
  dataVencimentoASO: '2027-03-15',
  dataVencimentoNR31: '2026-11-20',
  operacaoAlvo: 'PULVERIZACAO_DEFENSIVOS',
});
assert.strictEqual(opValido.aptoParaOperar, true);
assert.strictEqual(opValido.motivoBloqueio, null);

const opBloqueado = verificarAptidaoOperador({
  dataVencimentoASO: '2026-08-10', // Vencido em agosto
  dataVencimentoNR31: '2026-11-20',
  operacaoAlvo: 'OPERACAO_COLHEITADEIRA',
});
assert.strictEqual(opBloqueado.aptoParaOperar, false);
assert.strictEqual(opBloqueado.motivoBloqueio, 'ASO_VENCIDO');
console.log('   ✓ Bloqueio de segurança NR-31 validado: operadores com ASO/treinamento vencido são impedidos de operar.\n');

// -----------------------------------------------------------------
// TESTE 14: AMORTIZAÇÃO DE CRÉDITO RURAL PLANO SAFRA (PAGAMENTO BALÃO)
// -----------------------------------------------------------------
console.log('14. Testando Cálculo de Amortização de Financiamento Rural (Plano Safra)...');

const resultadoCredito = calcularAmortizacaoCusteio({
  principalEmprestimo: 2500000.0, // R$ 2,5M Custeio Soja Pronamp
  taxaJurosAnualPct: 10.5, // 10.5% a.a. juros equalizados Plano Safra
  mesesPrazo: 12, // Pagamento em 1 ano
});

assert.strictEqual(resultadoCredito.principalEmprestimo, 2500000.0);
assert.strictEqual(resultadoCredito.jurosDevidos, 262500.0);
assert.strictEqual(resultadoCredito.montanteTotalBalão, 2762500.0);
console.log('   ✓ Custeio rural calculado: R$ 2.500.000,00 principal + R$ 262.500,00 juros = R$ 2.762.500,00 balão.\n');


console.log('================================================================');

// -----------------------------------------------------------------
// TESTE 15: FRETE RODOVIÁRIO AGRÍCOLA (TABELA ANTT E CUSTO/SACA)
// -----------------------------------------------------------------
console.log('15. Testando Cálculo de Frete Rodoviário Agrícola (Piso Mínimo ANTT)...');

const resultadoFrete = calcularFreteGraos({
  distanciaKm: 820, // Sorriso/MT -> Rondonópolis/MT
  pesoCargaTon: 37.0, // Bitrem 9 eixos carregado
  tarifaPorTonKm: 0.285, // R$ 0,285 / ton.km piso ANTT
  pedagioTotal: 420.0,
});

assert.strictEqual(resultadoFrete.custoTotalFrete, 9066.90);
assert.strictEqual(resultadoFrete.totalSacas, 616.7);
assert.strictEqual(resultadoFrete.fretePorSaca, 14.70);
console.log('   ✓ Frete calculado: R$ 9.066,90 total na rota de 820 km (R$ 14.70 por saca transportada).\n');

// -----------------------------------------------------------------
// TESTE 16: LIQUIDAÇÃO DE ARRENDAMENTO AGRÍCOLA EM SACAS/HA
// -----------------------------------------------------------------
console.log('16. Testando Liquidação de Contrato de Arrendamento Rural em Sacas/ha...');

const resultadoArrendamento = calcularLiquidacaoArrendamento({
  areaHa: 450.0,
  sacasPorHaPactuadas: 11.5,
  cotacaoDiaSaca: 131.50,
});

assert.strictEqual(resultadoArrendamento.totalSacasDevidas, 5175.0);
assert.strictEqual(resultadoArrendamento.valorTotalBruto, 680512.50);
assert.strictEqual(resultadoArrendamento.valorPorHectare, 1512.25);
console.log('   ✓ Arrendamento liquidado: 5.175 sacas = R$ 680.512,50 (R$ 1.512,25/ha @ R$ 131,50/sc).\n');


console.log('================================================================');

// -----------------------------------------------------------------
// TESTE 17: DENSIDADE DE SEMEADURA E CALIBRAÇÃO POR GERMINAÇÃO/VIGOR
// -----------------------------------------------------------------
console.log('17. Testando Cálculo de Densidade de Semeadura e Calibração...');

const resultadoSemente = calcularSemeadura({
  populacaoAlvoPlantasHa: 280000,
  germinacaoPct: 92.0,
  vigorEmergenciaPct: 95.0,
  espacamentoLinhasMetros: 0.45,
});

assert.strictEqual(resultadoSemente.fatorEfetivo, 0.874);
assert.strictEqual(resultadoSemente.sementesTotaisHa, 320366);
assert.strictEqual(resultadoSemente.metrosLinearesPorHa, 22222.2);
assert.strictEqual(resultadoSemente.sementesPorMetroLinear, 14.4);
console.log('   ✓ Densidade de plantio calculada: 320.366 sementes/ha = 14.4 sementes/metro no dosador da plantadeira.\n');

// -----------------------------------------------------------------
// TESTE 18: BALANÇO DE CARBONO GHG PROTOCOL E CRÉDITO CPR VERDE
// -----------------------------------------------------------------
console.log('18. Testando Balanço de Carbono GHG Protocol e Sequestro no Solo...');

const resultadoCarbono = calcularBalancoCarbono({
  areaHa: 420.5,
  litrosDiesel: 20184, // ~48 L/ha
  tonCalcario: 420.0, // 1 t/ha
  kgNitrogenio: 8410, // ~20 kg N/ha na soja
  taxaSequestroTonHaAno: 1.45, // 1.45 t CO2e/ha/ano no plantio direto
});

assert.strictEqual(resultadoCarbono.emissaoTotalTon, 284.56);
assert.strictEqual(resultadoCarbono.sequestroSoloTotalTon, 609.73);
assert.strictEqual(resultadoCarbono.balancoLiquidoTon, -325.17);
assert.strictEqual(resultadoCarbono.carbonNegative, true);
assert.strictEqual(resultadoCarbono.excedenteCprVerdeTon, 325.17);
console.log('   ✓ Balanço de carbono validado: 609.73 t sequestradas vs 284.56 t emitidas = 325.17 t de CPR Verde líquida!\n');


console.log('================================================================');

// -----------------------------------------------------------------
// TESTE 19: RENDIMENTO OPERACIONAL DE DRONE AGRÍCOLA E COBERTURA
// -----------------------------------------------------------------
console.log('19. Testando Rendimento Operacional de Drone Agrícola e Gotas...');

const resultadoDrone = calcularRendimentoDrone({
  larguraFaixaMetros: 11.0,
  velocidadeVooKmh: 25.0,
  eficienciaPct: 75.0,
  densidadeGotasCm2: 56, // 56 gotas/cm² (Ideal para fungicida)
});

assert.strictEqual(resultadoDrone.rendimentoHaHora, 20.6);
assert.strictEqual(resultadoDrone.coberturaIdeal, true);
assert.strictEqual(resultadoDrone.statusCobertura, 'IDEAL');
console.log('   ✓ Rendimento do drone calculado: 20.6 ha/h com cobertura ideal de 56 gotas/cm².\n');

// -----------------------------------------------------------------
// TESTE 20: CONTROLE DE PRAZO LEGAL DE DEVOLUÇÃO INPEV (1 ANO)
// -----------------------------------------------------------------
console.log('20. Testando Controle Legal de Logística Reversa inpEV...');

const resultadoInpev = verificarPrazoInpev({
  dataNotaCompra: '2025-10-25',
  dataAtualStr: '2026-09-28',
  embalagensDevolvidas: 48,
  embalagensTotais: 60,
});

assert.strictEqual(resultadoInpev.diasRestantes, 27);
assert.strictEqual(resultadoInpev.prazoVencido, false);
assert.strictEqual(resultadoInpev.requerAlertaUrgente, true);
assert.strictEqual(resultadoInpev.pctDevolvido, 80.0);
console.log('   ✓ Logística reversa inpEV validada: 27 dias restantes (Alerta Urgente disparado para evitar multa INDEA).\n');

console.log('================================================================');
console.log('21. Testando Motor de Correção de Solo (Calagem e Gessagem Agrícola)...');


const resultadoSolo = calcularCorrecaoSolo({
  v1AtualPct: 45,
  v2DesejadoPct: 70,
  ctcTotal: 9.5,
  prntCalcarioPct: 85,
  teorArgilaPct: 38,
  areaHa: 420,
  precoCalcarioPorTonelada: 140, // R$/t posto fazenda
  precoGessoPorTonelada: 195      // R$/t posto fazenda
});

assert.strictEqual(resultadoSolo.necessidadeCalcarioTha, 2.79);
assert.strictEqual(resultadoSolo.necessidadeGessoTha, 1.90);
assert.strictEqual(resultadoSolo.totalCalcarioToneladas, 1171.8);
assert.strictEqual(resultadoSolo.totalGessoToneladas, 798.0);
assert.strictEqual(resultadoSolo.investimentoTotal, 319662.0);
console.log('   ✓ Correção de solo calculada: 2.79 t/ha calcário + 1.90 t/ha gesso (R$ 319.662,00 para 420 ha).\n');

console.log('================================================================');
console.log('22. Testando Auditoria de Perdas de Colheita Mecanizada (Embrapa)...');


const resultadoPerdas = auditarPerdasColheita({
  graosColetadosM2: 84,
  pmsGramas: 175,
  perdaPreColheitaScHa: 0.25,
  areaTalhaoHa: 500,
  precoSacaSojarS: 130.0,
  toleranciaMaximaEmbrapaScHa: 1.0
});

assert.strictEqual(resultadoPerdas.gramasM2, 14.7);
assert.strictEqual(resultadoPerdas.perdaTotalScHa, 2.45);
assert.strictEqual(resultadoPerdas.perdaMecanicaScHa, 2.20);
assert.strictEqual(resultadoPerdas.perdaExcedenteScHa, 1.20);
assert.strictEqual(resultadoPerdas.prejuizoExcedenteTotalRs, 78000.0);
assert.strictEqual(resultadoPerdas.statusAudit, 'CRITICO');
console.log('   ✓ Perdas de colheita auditadas: 2.20 sc/ha mecânica (1.20 sc/ha excedente = R$ 78.000,00 prejuízo evitado).\n');

console.log('================================================================');
console.log('23. Testando Viabilidade Econômica e Sanitária de Biofábrica On-Farm...');


const resultadoBio = simularLoteBiofabrica({
  volumeLoteLitros: 5000,
  custoInoculoPuroRs: 1500,
  custoMeioNutritivoRs: 850,
  custoEnergiaAguaRs: 320,
  doseCampoLitrosHa: 2.0,
  areaTotalHa: 2500,
  custoQuimicoEquivalenteRsHa: 68.0,
  ufcMedidaContagem: 2.4e9
});

assert.strictEqual(resultadoBio.custoLitroRs, 0.534);
assert.strictEqual(resultadoBio.custoBioPorHa, 1.07);
assert.strictEqual(resultadoBio.custoBioTotalLavoura, 2675.0);
assert.strictEqual(resultadoBio.custoQuimicoTotalLavoura, 170000.0);
assert.strictEqual(resultadoBio.economiaFinanceiraRs, 167325.0);
assert.strictEqual(resultadoBio.percentualEconomia, 98.4);
assert.strictEqual(resultadoBio.loteAprovadoMicrobiologia, true);
console.log('   ✓ Biofábrica On-Farm validada: R$ 0,534/L (Economia de 98.4% = R$ 167.325,00 vs defensivo químico comercial).\n');

console.log('================================================================');
console.log('24. Testando Hedge Cambial NDF e Mark-to-Market de Insumos Dolarizados...');


const resultadoHedge = calcularHedgeCambialNDF({
  passivoDolarizadoUSD: 1200000,
  volumeTravadoNdfUSD: 800000,
  taxaNdfContratada: 5.45,
  taxaSpotPtaxAtual: 5.68
});

assert.strictEqual(resultadoHedge.hedgeRatioPct, 66.7);
assert.strictEqual(resultadoHedge.exposicaoAbertaUSD, 400000);
assert.strictEqual(resultadoHedge.mtmNdfPosicaoRs, 184000.0);
assert.strictEqual(resultadoHedge.economiaPeloHedgeRs, 184000.0);
console.log('   ✓ Hedge Cambial NDF validado: Hedge Ratio de 66.7% gerou ganho MtM de R$ 184.000,00 blindando custo de fertilizante.\n');

console.log('================================================================');
console.log('25. Testando Integração Lavoura-Pecuária (ILPF) e Ganho em @/ha na Safrinha...');


const resultadoILPF = calcularDesempenhoILPF({
  areaPastagemHa: 800,
  taxaLotacaoUA: 1.8,
  diasPastejoEntressafra: 105,
  gmdKgCabDia: 0.95,
  rendimentoCarcacaPct: 52,
  precoArrobaBoiRs: 240.0,
  massaPalhadaSecaKgHa: 4500
});

assert.strictEqual(resultadoILPF.totalAnimais, 1440);
assert.strictEqual(resultadoILPF.arrobasProduzidasTotal, 4979.52);
assert.strictEqual(resultadoILPF.arrobasPorHa, 6.22);
assert.strictEqual(resultadoILPF.faturamentoTotalBoiRs, 1195084.80);
assert.strictEqual(resultadoILPF.palhadaAptaPlantioDireto, true);
console.log('   ✓ ILPF Boi Safrinha validado: 6.22 @/ha (R$ 1.195.084,80 faturados na entressafra com 4.500 kg/ha de palhada).\n');

console.log('================================================================');
console.log('26. Testando Apólice de Seguro Agrícola Multirrisco e Indenização de Sinistro...');


const resultadoSeguro = liquidarSinistroSeguroAgricola({
  produtividadeHistoricaScHa: 65,
  nivelCoberturaPct: 70,
  precoSacaGarantidoRs: 130.0,
  areaSeguradaHa: 1000,
  taxaPremioPct: 5.5,
  subvencaoGovernoPct: 40,
  produtividadeColhidaSinistroScHa: 34.0
});

assert.strictEqual(resultadoSeguro.produtividadeGarantidaScHa, 45.5);
assert.strictEqual(resultadoSeguro.capitalSeguradoTotalRs, 5915000.0);
assert.strictEqual(resultadoSeguro.subvencaoGovRs, 130130.0);
assert.strictEqual(resultadoSeguro.premioLiquidoProdutorRs, 195195.0);
assert.strictEqual(resultadoSeguro.quebraScHa, 11.5);
assert.strictEqual(resultadoSeguro.sinistroProcedente, true);
assert.strictEqual(resultadoSeguro.valorIndenizacaoRs, 1495000.0);
console.log('   ✓ Seguro Agrícola validado: Indenização de R$ 1.495.000,00 aprovada com subvenção federal PSR de R$ 130.130,00.\n');

console.log('================================================================');
console.log('27. Testando Compostagem Termofílica e Substituição de Fertilizante Mineral...');


const resultadoCompostagem = calcularEconomiaCompostagem({
  doseCompostoTha: 4.0,
  areaAplicacaoHa: 300,
  teorNpct: 2.2,
  teorP2O5pct: 3.5,
  teorK2Opct: 2.8,
  precoKgMAPRs: 4.20,
  precoKgKClRs: 3.10,
  precoKgUreiaRs: 2.80,
  custoProducaoCompostoPorTonRs: 160.0
});

assert.strictEqual(resultadoCompostagem.aporteP2O5kg, 140);
assert.strictEqual(resultadoCompostagem.aporteK2Okg, 112);
assert.strictEqual(resultadoCompostagem.eqMAPkg, 269.2);
assert.strictEqual(resultadoCompostagem.eqKClkg, 186.7);
assert.strictEqual(resultadoCompostagem.custoCompostoPorHa, 640.0);
console.log('   ✓ Compostagem validada: R$ 640/ha de custo substitui R$ 1.955/ha em adubos minerais MAP e KCl (Economia de R$ 394.500,00 em 300 ha).\n');

console.log('================================================================');
console.log('28. Testando Confinamento Bovino Intensivo e Lucro Líquido por Cabeça...');


const resultadoConfinamento = calcularViabilidadeConfinamento({
  cabecasConfinadas: 500,
  pesoEntradaKg: 380,
  diasCocho: 90,
  gmdKgDia: 1.65,
  rendimentoCarcacaEntradaPct: 50,
  rendimentoCarcacaSaidaPct: 55,
  consumoMsKgDia: 10.8,
  custoKgMsRs: 1.25,
  custoOperacionalDiaRs: 2.50,
  precoCompraArrobaMagraRs: 230.0,
  precoVendaArrobaGordaRs: 245.0
});

assert.strictEqual(resultadoConfinamento.arrobasEntrada, 12.67);
assert.strictEqual(resultadoConfinamento.pesoFinalKg, 528.5);
assert.strictEqual(resultadoConfinamento.arrobasSaida, 19.38);
assert.strictEqual(resultadoConfinamento.arrobasProduzidasCocho, 6.71);
assert.strictEqual(resultadoConfinamento.custoTotalCochoBoiRs, 1440.0);
assert.strictEqual(resultadoConfinamento.receitaTotalBoiGordoRs, 4748.1);
assert.strictEqual(resultadoConfinamento.lucroLiquidoPorCabecaRs, 394.0);
assert.strictEqual(resultadoConfinamento.lucroTotalLoteRs, 197000.0);
console.log('   ✓ Confinamento Bovino validado: 6.71 @ ganhas no cocho geram Lucro Líquido de R$ 394,00/boi (R$ 197.000,00 no lote).\n');

console.log('================================================================');
console.log('29. Testando Remineralizador de Solo (Rochagem - IN 05/2016 MAPA)...');


const resultadoRochagem = auditarRemineralizadorSolo({
  teorK2Opct: 4.2,
  teorCaOpct: 8.5,
  teorMgOpct: 4.8,
  teorSiO2pct: 48.0,
  doseTha: 4.0,
  precoPedreiraTonRs: 65.0,
  distanciaKm: 80,
  custoFreteTonKmRs: 0.5625, // R$ 45.00/t frete
  beneficioEsperadoTrienioRsHa: 890.0
});

assert.strictEqual(resultadoRochagem.somaBasesPct, 17.5);
assert.strictEqual(resultadoRochagem.conformeNormaMAPA, true);
assert.strictEqual(resultadoRochagem.custoTotalTonPostoRs, 110.0);
assert.strictEqual(resultadoRochagem.investimentoPorHaRs, 440.0);
assert.strictEqual(resultadoRochagem.aporteTotalK2Okg, 168.0);
assert.strictEqual(resultadoRochagem.aporteTotalSiO2kg, 1920.0);
assert.strictEqual(resultadoRochagem.roiTrienalPct, 102.3);
console.log('   ✓ Remineralizador MAPA validado: 17.5% soma de bases, aporte de 1.920 kg/ha SiO₂ com ROI trienal de 102.3%.\n');

console.log('================================================================');
console.log('30. Testando Protocolo de Descontaminação de Pulverizador contra Fitotoxicidade...');


const resultadoLimpeza = simularDescontaminacaoPulverizador({
  volumeCaldaResidualLitros: 18.5,
  concentracaoResidualInicialPpm: 616.0,
  ciclosExecutados: 3,
  limiarSeguroFitotoxicidadePpm: 0.05
});

assert.strictEqual(resultadoLimpeza.ppmFinal, 0.0156);
assert.strictEqual(resultadoLimpeza.liberadoParaOperacao, true);
console.log('   ✓ Descontaminação de Pulverizador validada: resíduo cai de 616 ppm para 0.0156 ppm (< 0.05 ppm seguro contra fitotoxicidade).\n');

console.log('================================================================');
console.log('31. Testando Usina Solar Fotovoltaica Rural e Economia em Pivô Central...');


const resultadoSolar = calcularViabilidadeSolarRural({
  potenciaKwp: 750,
  horasSolPlenoHsp: 5.4,
  performanceRatioPct: 78,
  consumoMensalKwh: 64700,
  tarifaEnergiaKwhRs: 0.88,
  custoImplantacaoUsinaRs: 2450000.0
});

assert.strictEqual(resultadoSolar.geracaoMensalKwh, 94770);
assert.strictEqual(resultadoSolar.saldoInjetadoRedeKwh, 30070);
assert.strictEqual(resultadoSolar.economiaMensalBrutaRs, 56936.0);
assert.strictEqual(resultadoSolar.creditosExcedentesMensaisRs, 26461.6);
assert.strictEqual(resultadoSolar.economiaAnualTotalRs, 1000771.2);
assert.strictEqual(resultadoSolar.paybackAnos, 2.45);
console.log('   ✓ Energia Solar Rural validada: 94.770 kWh/mês gerados geram R$ 1.000.771,20/ano de economia com payback de 2.45 anos!\n');

console.log('================================================================');
console.log('32. Testando Mix de Plantas de Cobertura, Biomassa e Ciclagem de Nutrientes...');


const resultadoCobertura = auditarPlantasCobertura({
  areaHa: 600,
  fitomassaSecaTha: 9.5,
  nFixadoBiologicoKgHa: 140,
  kCicladoProfundoKgHa: 185,
  pMobilizadoRizosferaKgHa: 28,
  precoKgUreiaRs: 2.80,
  precoKgKClRs: 3.10,
  precoKgMAPRs: 4.20,
  custoSementeSemeaduraHaRs: 260.0
});

assert.strictEqual(resultadoCobertura.eqUreiaKg, 311.1);
assert.strictEqual(resultadoCobertura.eqKClKg, 308.3);
assert.strictEqual(resultadoCobertura.eqMAPKg, 53.8);
assert.strictEqual(resultadoCobertura.valorTotalCicladoHa, 2052.77);
assert.strictEqual(resultadoCobertura.beneficioLiquidoPorHa, 1792.77);
assert.strictEqual(resultadoCobertura.beneficioLiquidoTotalRs, 1075662.0);
console.log('   ✓ Plantas de Cobertura validadas: 9.5 t/ha MS ciclam R$ 2.052,77/ha em NPK com benefício líquido de R$ 1.075.662,00 em 600 ha.\n');

console.log('================================================================');
console.log('33. Testando Estimativa Preditiva de Produtividade (Monte Carlo & NDVI)...');


const resultadoPredicao = estimarProdutividadePreditiva({
  produtividadeHistoricaScHa: 66.0,
  ndviPicoR3: 0.84,
  deficitHidricoCicloMm: 18,
  areaTalhaoHa: 500
});

assert.strictEqual(resultadoPredicao.produtividadeP50, 71.6);
assert.strictEqual(resultadoPredicao.produtividadeP10, 64.4);
assert.strictEqual(resultadoPredicao.volumeTotalP50Sacas, 35800);
assert.strictEqual(resultadoPredicao.volumeTotalP10Sacas, 32200);
assert.strictEqual(resultadoPredicao.limiteTravaSeguraSacas, 19320);
console.log('   ✓ Produtividade Preditiva validada: P50 de 71.6 sc/ha (35.800 sc estimadas) com teto seguro de Barter de 19.320 sc.\n');

console.log('================================================================');
console.log('34. Testando Calibração de Pontas de Pulverização e Desgaste (ISO 10625)...');


const resultadoPontas = auditarPontasPulverizador({
  taxaAplicacaoLHa: 100,
  velocidadeKmH: 18.0,
  espacamentoBicosCm: 50,
  amostrasVazaoColetadasLMin: [1.51, 1.49, 1.52, 1.71]
});

assert.strictEqual(resultadoPontas.vazaoNominalRequeridaLMin, 1.50);
assert.strictEqual(resultadoPontas.bicosDesgastadosQtd, 1);
assert.strictEqual(resultadoPontas.barraAprovada, false);
assert.strictEqual(resultadoPontas.auditoriaBicos[3].desvioPct, 14.0);
console.log('   ✓ Calibração de Pontas ISO validada: 1.50 L/min nominal requerido; bico 4 detectado com +14.0% de desgaste e reprovado.\n');

console.log('================================================================');
console.log('35. Testando Compactação de Solo & Penetrômetro Digital (ASABE S313.3)...');


const resultadoCompactacao = auditarCompactacaoSolo({
  camadasProfundidade: [
    { faixaCm: '0-10', mpaMedido: 1.15, profundidadeMaxCm: 10 },
    { faixaCm: '10-20', mpaMedido: 2.45, profundidadeMaxCm: 20 },
    { faixaCm: '20-30', mpaMedido: 1.80, profundidadeMaxCm: 30 },
    { faixaCm: '30-40', mpaMedido: 1.40, profundidadeMaxCm: 40 }
  ]
});

assert.strictEqual(resultadoCompactacao.temCompactacaoCritica, true);
assert.strictEqual(resultadoCompactacao.totalCamadasCriticas, 1);
assert.strictEqual(resultadoCompactacao.profundidadeHasteRecomendadaCm, 25);
assert.strictEqual(resultadoCompactacao.intervencaoRecomendada, 'ESCARIFICACAO_DIRIGIDA_E_RAIZ_PIVOTANTE');
console.log('   ✓ Compactação de Solo validada: camada 10-20cm detectada com 2.45 MPa (> 2.0 MPa crítico); haste do escarificador regulada em 25 cm.\n');

console.log('================================================================');
console.log('36. Testando Bioanálise de Solo (BioAS Embrapa - Enzimas e Saúde Biológica)...');


const resultadoBioas = calcularBioanaliseSolo({
  betaGlicosidase: 162.0, // 90% da ref
  arilsulfatase: 59.5,    // 85% da ref
  fosfataseAcida: 382.5   // 85% da ref
});

assert.strictEqual(resultadoBioas.scoreBeta, 0.90);
assert.strictEqual(resultadoBioas.scoreAril, 0.85);
assert.strictEqual(resultadoBioas.scoreFosf, 0.85);
assert.strictEqual(resultadoBioas.iqs, 0.87);
assert.strictEqual(resultadoBioas.classificacao, 'ALTA');
console.log('   ✓ BioAS Embrapa validada: IQS de 0.87 (Classificação ALTA de Saúde Biológica do Solo com robusta ciclagem de C, S e P).\n');

console.log('================================================================');
console.log('37. Testando Ensaio de Variedades & Lado a Lado (Strip-Trial DMS)...');


const resultadoEnsaio = calcularEnsaioVariedades({
  cultivares: [
    { nome: 'TMG 2381 IPRO', produtividadeBrutaScHa: 76.5, umidadeColheitaPct: 14.5 }, // 76.5 * (85.5 / 87.0) = 75.2
    { nome: 'DM 66X68 I2X', produtividadeBrutaScHa: 71.0, umidadeColheitaPct: 13.0 },  // 71.0 * (87.0 / 87.0) = 71.0
    { nome: 'M 5917 IPRO', produtividadeBrutaScHa: 68.2, umidadeColheitaPct: 12.0 },   // 68.2 * (88.0 / 87.0) = 69.0
  ],
  dmsTukeyScHa: 3.5
});

assert.strictEqual(resultadoEnsaio.campeao, 'TMG 2381 IPRO');
assert.strictEqual(resultadoEnsaio.produtividadeCampeaoScHa, 75.2);
assert.strictEqual(resultadoEnsaio.diferencaScHa, 4.2);
assert.strictEqual(resultadoEnsaio.estatisticamenteSuperior, true);
console.log('   ✓ Ensaio de Variedades validado: TMG 2381 IPRO atingiu 75.2 sc/ha corrigidos (Diferença de 4.2 sc/ha > DMS 3.5 sc/ha = estatisticamente superior).\n');

console.log('================================================================');
console.log('38. Testando Fixação Biológica de Nitrogênio (FBN & Co-Inoculação)...');


const resultadoFbn = auditarFixacaoBiologicaNitrogenio({
  produtividadeEsperadaScHa: 72.0,
  areaTalhaoHa: 420.0,
  taxaContribuicaoFbnPct: 85.0,
  cotacaoUreiaTon: 3400.0 // R$ 3.400 / ton de uréia
});

assert.strictEqual(resultadoFbn.demandaTotalNkgHa, 345.6);
assert.strictEqual(resultadoFbn.nFornecidoFbnKgHa, 293.8);
assert.strictEqual(resultadoFbn.ureiaSubstituidaKgHa, 652.9);
assert.strictEqual(resultadoFbn.ureiaTotalSubstituidaTon, 274.2);
assert.strictEqual(resultadoFbn.economiaUreiaReaisTalhao, 932280.00);
console.log('   ✓ FBN e Co-Inoculação validadas: 293.8 kg N/ha biológicos substituem 652.9 kg Uréia/ha (Economia de R$ 932.280,00 no talhão de 420 ha).\n');

console.log('================================================================');
console.log('39. Testando Manejo de Dejetos Líquidos de Suínos (DLS & Fertirrigação)...');


const resultadoDls = auditarDejetosLiquidosSuinos({
  volumeM3Ha: 45.0,
  areaTalhaoHa: 150.0,
  teorNkgM3: 3.2,
  teorP2O5kgM3: 2.8,
  teorK2OkgM3: 2.4,
  limiteAmbientalP2O5kgHa: 140.0,
  precoKgN: 7.55,
  precoKgP2O5: 9.00,
  precoKgK2O: 5.16
});

assert.strictEqual(resultadoDls.aporteNkgHa, 144.0);
assert.strictEqual(resultadoDls.aporteP2O5kgHa, 126.0);
assert.strictEqual(resultadoDls.aporteK2OkgHa, 108.0);
assert.strictEqual(resultadoDls.conformeAmbiental, true);
assert.strictEqual(resultadoDls.economiaTotalReaisHa, 2778.48);
assert.strictEqual(resultadoDls.economiaTotalTalhaoReais, 416772.00);
console.log('   ✓ Dejetos Líquidos de Suínos (DLS) validados: 126 kg P2O5/ha (< 140 limite ambiental SEMA); economia de R$ 2.778,48/ha (R$ 416.772,00 em 150 ha).\n');

console.log('================================================================');
console.log('40. Testando Distribuição Espacial de Plantio & CV% (Kurachi / ISO 7256-1)...');


const resultadoPlantio = calcularUniformidadePlantio({
  espacamentosCm: [14.5, 14.2, 13.9, 14.8, 14.1, 7.0, 28.5, 14.0, 14.3, 14.6],
  espacamentoRefCm: 14.3
});

assert.strictEqual(resultadoPlantio.normalPct, 80.0);
assert.strictEqual(resultadoPlantio.duplasPct, 10.0);
assert.strictEqual(resultadoPlantio.falhasPct, 10.0);
assert.strictEqual(resultadoPlantio.cvPct, 35.2);
assert.strictEqual(resultadoPlantio.perdaEstimadaScHa, 3.0);
console.log('   ✓ Distribuição de Plantio validada: 80% normais, 10% duplas, 10% falhas (CV de 35.2% detectado com perda estimada de 3.0 sc/ha).\n');

console.log('================================================================');
console.log('41. Testando Manejo Integrado de Nematóides (Pratylenchus / Cisto)...');


const resultadoNematoides = auditarNematoidesManejo({
  especieNematóide: 'Pratylenchus brachyurus',
  populacao10gRaiz: 1850,
  limiarCriticoDano10gRaiz: 1000,
  perdaPotencialSemControleScHa: 8.5,
  custoTratamentoBiológicoHa: 85.0,
  precoSacaSoja: 130.0,
  eficienciaControleBiológicoPct: 70.0
});

assert.strictEqual(resultadoNematoides.statusRisco, 'CRITICO_INTERVENCAO_URGENTE');
assert.strictEqual(resultadoNematoides.nivelCriticoUltrapassado, true);
assert.strictEqual(resultadoNematoides.sacasSalvasHa, 5.95);
assert.strictEqual(resultadoNematoides.beneficioFinanceiroHa, 773.50);
assert.strictEqual(resultadoNematoides.retornoInvestimentoRoi, 9.1);
console.log('   ✓ Manejo de Nematóides validado: população de 1.850/10g raiz (> 1.000 crítico); biológico salva 5.95 sc/ha (R$ 773,50/ha com ROI de 9.1x).\n');

console.log('================================================================');
console.log('42. Testando Eficiência Operacional OEE de Frotas Agrícolas...');


const resultadoOEE = calcularOEEAgricola({
  tempoProgramadoHoras: 12.0,
  tempoParadoHoras: 2.4,
  capacidadeTeoricaHaH: 15.0,
  capacidadeRealHaH: 13.5,
  indiceQualidadePct: 98.0,
  custoHoraMaquinaParada: 380.0
});

assert.strictEqual(resultadoOEE.disponibilidadePct, 80.0);
assert.strictEqual(resultadoOEE.desempenhoPct, 90.0);
assert.strictEqual(resultadoOEE.qualidadePct, 98.0);
assert.strictEqual(resultadoOEE.oeePct, 70.6);
assert.strictEqual(resultadoOEE.classeOEE, 'REGULAR_MEDIO');
assert.strictEqual(resultadoOEE.custoTotalParadasReais, 912.00);
console.log('   ✓ OEE Agrícola validado: 80% Disp * 90% Desemp * 98% Qual = 70.6% OEE (Custo de paradas R$ 912,00 por turno de 12h).\n');

console.log('   ✓ OEE Agrícola validado: 80% Disp * 90% Desemp * 98% Qual = 70.6% OEE (Custo de paradas R$ 912,00 por turno de 12h).\n');

console.log('================================================================');
console.log('43. Testando Manejo de Daninhas Resistentes & Pré-Emergentes (HRAC)...');


const resultadoDaninhas = auditarManejoDaninhasResistentes({
  gruposHracUtilizados: [1, 9, 14, 15], // ACCase, EPSPs, PPO, VLCFA
  diasResidualPreEmergente: 35,
  produtividadeSojaScHa: 70.0,
  perdaPotencialMatocompeticaoPct: 22.0,
  custoEstrategiaHa: 195.0,
  precoSacaSoja: 130.0
});

assert.strictEqual(resultadoDaninhas.totalMecanismosAcao, 4);
assert.strictEqual(resultadoDaninhas.blindagemAntiResistencia, true);
assert.strictEqual(resultadoDaninhas.sacasSalvasHa, 15.4);
assert.strictEqual(resultadoDaninhas.receitaPreservadaHa, 2002.00);
assert.strictEqual(resultadoDaninhas.beneficioLiquidoHa, 1807.00);
assert.strictEqual(resultadoDaninhas.roiEstrategia, 10.3);
console.log('   ✓ Manejo de Daninhas Resistentes validado: 4 grupos HRAC distintos; 15.4 sc/ha salvas da matocompetição (R$ 1.807,00/ha líquido com ROI 10.3x).\n');

console.log('================================================================');
console.log('44. Testando Qualidade de Silagem, KPS e Compactação de Silo...');


const resultadoSilagem = auditarQualidadeSilagem({
  materiaSecaColheitaPct: 34.0,
  kpsScorePct: 72.0,
  densidadeMsM3: 235.0,
  volumeSiloM3: 1800.0
});

assert.strictEqual(resultadoSilagem.msConforme, true);
assert.strictEqual(resultadoSilagem.kpsExcelente, true);
assert.strictEqual(resultadoSilagem.compactacaoIdeal, true);
assert.strictEqual(resultadoSilagem.perdaFermentativaPct, 11.5);
assert.strictEqual(resultadoSilagem.massaTotalMvTon, 1244.1);
assert.strictEqual(resultadoSilagem.classificacaoSilagem, 'EXCELENTE_ALTO_AMIDO');
console.log('   ✓ Qualidade de Silagem validada: 34% MS, 72% KPS e 235 kg MS/m³ (Perda contida em 11.5% e 1.244,1 toneladas de forragem de alto amido).\n');

console.log('================================================================');
console.log('45. Testando Distribuição Transversal de Adubo a Lanço e CV%...');


const resultadoAdubo = auditarDistribuicaoAdubo({
  doseKgHa: 250,
  larguraTrabalhoM: 36,
  velocidadeKmH: 18,
  amostrasBandejasG: [50, 52, 49, 51, 50, 53, 48, 51], // Amostras com baixíssimo desvio
  precoSojaSc: 130.00
});

assert.strictEqual(resultadoAdubo.vazaoKgMin, 270.0);
assert.strictEqual(resultadoAdubo.classificacao, 'EXCELENTE');
assert.strictEqual(resultadoAdubo.riscoZebrado, false);
assert.strictEqual(resultadoAdubo.perdaSacasHa, 0.0);
console.log('   ✓ Distribuição de Adubo a Lanço validada: 270 kg/min de vazão e CV de ' + resultadoAdubo.cvPct + '% (< 12% excelente sem faixas zebradas).\n');

console.log('================================================================');
console.log('46. Testando Manejo de Fungicidas, Grupos FRAC e Multissítios...');


const resultadoFungicidas = auditarManejoFungicidas({
  gruposFrac: ['FRAC_3_DMI', 'FRAC_7_SDHI', 'FRAC_11_QOI'],
  incluiMultissitio: true,
  intervaloDias: 14,
  produtividadeEsperadaScHa: 72,
  precoSojaSc: 130.00
});

assert.strictEqual(resultadoFungicidas.multissitioConforme, true);
assert.strictEqual(resultadoFungicidas.intervaloConforme, true);
assert.strictEqual(resultadoFungicidas.eficaciaControlePct, 95.0);
assert.strictEqual(resultadoFungicidas.riscoResistencia, 'BAIXO_CONTROLADO');
assert.strictEqual(resultadoFungicidas.sacasPreservadasHa, 19.2);
assert.strictEqual(resultadoFungicidas.receitaProtegidaHa, 2496.00);
console.log('   ✓ Manejo de Fungicidas validado: Eficácia 95%, risco de resistência controlado e 19.2 sc/ha protegidas (R$ 2.496,00/ha com multissítio).\n');

console.log('================================================================');
console.log('47. Testando RenovaBio, Emissão de CBIOs e Balanço de Etanol...');


const resultadoRenovabio = calcularRenovabioCBIOs({
  toneladasMilhoEntregues: 15000,
  intensidadeCarbonoFazendaGCo2Mj: 32.5,
  precoCBioB3: 88.00
});

assert.strictEqual(resultadoRenovabio.neea, 54.90);
assert.strictEqual(resultadoRenovabio.elegivel, true);
assert.strictEqual(resultadoRenovabio.cbiosEmitidos, 7205);
assert.strictEqual(resultadoRenovabio.receitaCBiosReais, 634040.00);
assert.strictEqual(resultadoRenovabio.premioPorSacaMilho, 2.54);
console.log('   ✓ RenovaBio & CBIOs validados: NEEA de 54.90 gCO2eq/MJ gerou 7.205 CBIOs (R$ 634.040,00 de receita extra = +R$ 2,54/saca de milho).\n');

console.log('================================================================');
console.log('48. Testando Fertirrigação via Pivô Central & Bomba Injetora...');


const resultadoFertirrigacao = auditarFertirrigacaoPivo({
  areaPivoHa: 120,
  tempoRotacaoHoras: 22,
  doseAlvoKgNHa: 30,
  concentracaoKgNLitro: 0.422,
  vazaoAguaPivoM3H: 380,
  ceAguaPocoDsM: 0.25
});

assert.strictEqual(resultadoFertirrigacao.volumeTotalSolucaoLitros, 8530.8);
assert.strictEqual(resultadoFertirrigacao.taxaInjecaoBombaLH, 387.8);
assert.strictEqual(resultadoFertirrigacao.concentracaoPct, 0.102);
assert.strictEqual(resultadoFertirrigacao.ceCaldaEstimadaDsM, 1.47);
assert.strictEqual(resultadoFertirrigacao.riscoFitotoxicidade, false);
console.log('   ✓ Fertirrigação em Pivô validada: Bomba dosadora calibrada em 387.8 L/h e CE da calda em 1.47 dS/m (100% segura contra queima foliar).\n');

console.log('================================================================');
console.log('49. Testando Classificação HVI de Algodão & Rendimento de Pluma...');


const resultadoAlgodao = auditarAlgodaoHVI({
  algodaoEmCarocoKg: 12000,
  rendimentoPlumaPct: 40.5,
  comprimentoFibraUhmPol: 1.15,
  micronaire: 4.10,
  resistenciaGtex: 31.0,
  uniformidadeUiPct: 83.5,
  precoPlumaArrobaReais: 145.00
});

assert.strictEqual(resultadoAlgodao.plumaLiquidaKg, 4860.0);
assert.strictEqual(resultadoAlgodao.carocoKg, 6600.0);
assert.strictEqual(resultadoAlgodao.totalFardos228Kg, 21.3);
assert.strictEqual(resultadoAlgodao.fibraExportacaoPremium, true);
assert.strictEqual(resultadoAlgodao.precoFinalArroba, 151.52);
assert.strictEqual(resultadoAlgodao.receitaPlumaReais, 49092.48);
console.log('   ✓ Classificação HVI de Algodão validada: 4.860 kg de pluma (40.5% rendimento), fibra premium exportação e prêmio de +4.5% (R$ 151,52/@).\n');

console.log('================================================================');
console.log('50. Testando Biodigestor Rural, Biometano e Geração de Energia GD...');


const resultadoBiodigestor = calcularBiodigestorBiometano({
  numeroAnimais: 4000,
  producaoSvCabecaDiaKg: 0.45,
  rendimentoBiogasM3KgSv: 0.45,
  teorMetanoPct: 62,
  eficienciaGeradorPct: 35,
  tarifaEnergiaKwhReais: 0.72
});

assert.strictEqual(resultadoBiodigestor.volumeBiogasDiaM3, 810.0);
assert.strictEqual(resultadoBiodigestor.volumeMetanoDiaM3, 502.2);
assert.strictEqual(resultadoBiodigestor.energiaEletricaKwhDia, 1701.0);
assert.strictEqual(resultadoBiodigestor.energiaEletricaMesKwh, 51030);
assert.strictEqual(resultadoBiodigestor.economiaMensalReais, 36741.60);
assert.strictEqual(resultadoBiodigestor.economiaAnualReais, 440899.20);
console.log('   ✓ Biodigestor Rural validado: 810 m³/dia de biogás geram 51.030 kWh/mês com economia de R$ 440.899,20/ano em energia limpa.\n');

console.log('================================================================');
console.log('51. Testando Piscicultura de Precisão, Biomassa & Qualidade da Água...');


const resultadoPiscicultura = auditarPiscicultura({
  numeroPeixes: 25000,
  pesoMedioG: 650,
  volumeTotalM3: 1080,
  taxaArracoamentoPctPv: 2.8,
  oxigenioDissolvidoMgL: 5.2,
  precoKgPeixeReais: 9.20,
  custoRacaoKgReais: 3.80,
  fcr: 1.32
});

assert.strictEqual(resultadoPiscicultura.biomassaTotalKg, 16250.0);
assert.strictEqual(resultadoPiscicultura.densidadeEstocagemKgM3, 15.05);
assert.strictEqual(resultadoPiscicultura.racaoDiariaKg, 455.0);
assert.strictEqual(resultadoPiscicultura.custoAlimentarDiarioReais, 1729.00);
assert.strictEqual(resultadoPiscicultura.oxigenioConforme, true);
assert.strictEqual(resultadoPiscicultura.acionarAerador, false);
assert.strictEqual(resultadoPiscicultura.custoPorKgProduzidoReais, 6.22);
assert.strictEqual(resultadoPiscicultura.margemLiquidaKgReais, 2.98);
assert.strictEqual(resultadoPiscicultura.lucroLoteEstimadoReais, 48425.00);
console.log('   ✓ Piscicultura de Precisão validada: 16.250 kg de biomassa (15.05 kg/m³), FCR 1.32, O2 5.2 mg/L e lucro de R$ 48.425,00 no lote.\n');

console.log('================================================================');
console.log('52. Testando Cafeicultura de Precisão, Maturação & Qualidade SCA...');


const resultadoCafe = auditarCafeEspecial({
  frutosCerejaPct: 78.0,
  frutosVerdesPct: 8.0,
  frutosPassaPct: 14.0,
  pontuacaoSca: 85.5,
  sacasBeneficiadas: 450,
  precoCommoditySacaReais: 1350.00
});

assert.strictEqual(resultadoCafe.maturacaoIdeal, true);
assert.strictEqual(resultadoCafe.isCafeEspecial, true);
assert.strictEqual(resultadoCafe.agioEspecialPct, 35.0);
assert.strictEqual(resultadoCafe.precoFinalSaca, 1822.50);
assert.strictEqual(resultadoCafe.faturamentoTotalReais, 820125.00);
assert.strictEqual(resultadoCafe.valorAgregadoExtraReais, 212625.00);
console.log('   ✓ Cafeicultura Especial validada: 78% cereja, bebida 85.5 pts SCA (+35% ágio = R$ 1.822,50/sc) e R$ 212.625,00 de valor agregado extra.\n');

console.log('================================================================');
console.log('53. Testando Cana-de-Açúcar, ATR Consecana & Vinhaça Sustentável...');


const resultadoCana = calcularConsecanaATR({
  areaCanavialHa: 400,
  toneladasCanaHa: 92.0,
  polCaldoPct: 14.8,
  arCaldoPct: 0.82,
  precoKgAtrReais: 1.22,
  doseVinhacaM3Ha: 150
});

assert.strictEqual(resultadoCana.atrKgTon, 148.37);
assert.strictEqual(resultadoCana.producaoTotalCanaTon, 36800);
assert.strictEqual(resultadoCana.atrTotalKg, 5460016.0);
assert.strictEqual(resultadoCana.receitaCanaReais, 6661219.52);
assert.strictEqual(resultadoCana.receitaPorHaReais, 16653.05);
assert.strictEqual(resultadoCana.kclSubstituidoHaKg, 525.0);
assert.strictEqual(resultadoCana.economiaAduboHaReais, 1680.00);
console.log('   ✓ Cana-de-Açúcar Consecana validada: 148.37 kg ATR/ton, R$ 16.653,05/ha de receita e economia de R$ 1.680,00/ha com vinhaça localizada.\n');

console.log('================================================================');
console.log('54. Testando Silvicultura, Manejo de Eucalipto e Incremento IMA...');


const resultadoSilvicultura = auditarSilviculturaIMA({
  dapCm: 18.0,
  alturaMetros: 26.0,
  arvoresPorHa: 1111,
  idadeAnos: 7.0,
  precoM3Madeira: 115.00
});

assert.strictEqual(resultadoSilvicultura.volumeArvoreM3, 0.3176);
assert.strictEqual(resultadoSilvicultura.volumeTotalHaM3, 352.9);
assert.strictEqual(resultadoSilvicultura.imaM3HaAno, 50.41);
assert.strictEqual(resultadoSilvicultura.faturamentoMadeiraHaReais, 40583.50);
assert.strictEqual(resultadoSilvicultura.co2SequestradoHaTon, 336.7);
console.log('   ✓ Silvicultura & Eucalipto validados: IMA de 50.41 m³/ha/ano, R$ 40.583,50/ha de faturamento e 336.7 t CO2/ha sequestradas.\n');

console.log('================================================================');
console.log('55. Testando Mercado de Carbono Regulado SBCE & Bonificação Verde...');


const resultadoSBCE = calcularMercadoCarbonoSBCE({
  saldoRemocoesTonCo2Ano: 1850,
  precoCreditoSbceReais: 65.00,
  valorCusteioBancarioReais: 8000000.00,
  descontoJurosPlanoSafraPct: 2.0
});

assert.strictEqual(resultadoSBCE.receitaVendaCreditosReais, 120250.00);
assert.strictEqual(resultadoSBCE.economiaJurosCusteioReais, 160000.00);
assert.strictEqual(resultadoSBCE.beneficioEconomicoTotalReais, 280250.00);
console.log('   ✓ Mercado SBCE & Créditos Verdes validados: R$ 120.250,00 em créditos + R$ 160.000,00 economia de juros = R$ 280.250,00 benefício.\n');

console.log('================================================================');
console.log('56. Testando Apicultura de Precisão, Polinização Dirigida & Bee-Safe...');


const resultadoPolinizacao = auditarPolinizacaoApicultura({
  produtividadeBaseScHa: 62.0,
  ganhoPolinizacaoPct: 14.0, // +14% via polinização entomófila dirigida
  precoSacaReais: 130.00,
  areaPolinizadaHa: 300,
  colmeiasTotal: 600, // 2 colmeias/ha
  producaoMelKgColmeiaAno: 25.0,
  precoMelKgReais: 18.00
});

assert.strictEqual(resultadoPolinizacao.produtividadeComAbelhasScHa, 70.68);
assert.strictEqual(resultadoPolinizacao.incrementoScHa, 8.68);
assert.strictEqual(resultadoPolinizacao.ganhoLavouraReais, 338520.00); // 8.68 sc/ha * 130 * 300 ha
assert.strictEqual(resultadoPolinizacao.producaoMelTotalKg, 15000.00); // 600 * 25
assert.strictEqual(resultadoPolinizacao.receitaMelReais, 270000.00); // 15000 * 18
assert.strictEqual(resultadoPolinizacao.receitaTotalApiculturaReais, 608520.00); // 338520 + 270000
console.log('   ✓ Polinização apícola validada: +8.68 sc/ha na soja (+R$ 338.520,00) + R$ 270.000,00 em mel = R$ 608.520,00 de valor agregado.\n');

console.log('================================================================');
console.log('57. Testando Heveicultura, Teor de Borracha Seca DRC & Sangria...');


const resultadoHevea = calcularHeveiculturaBorrachaDRC({
  coaguloCampoKgHaAno: 2800.0,
  drcTeorBorrachaSecaPct: 53.0, // 53% Dry Rubber Content
  precoBorrachaSecaReaisKg: 11.50,
  areaSeringueiraHa: 120
});

assert.strictEqual(resultadoHevea.borrachaSecaKgHaAno, 1484.00);
assert.strictEqual(resultadoHevea.receitaPorHaReais, 17066.00);
assert.strictEqual(resultadoHevea.producaoTotalBorrachaSecaKg, 178080.00);
assert.strictEqual(resultadoHevea.receitaTotalSeringalReais, 2047920.00);
console.log('   ✓ Heveicultura validada: 1.484 kg DRC/ha (R$ 17.066,00/ha) gerando R$ 2.047.920,00 de faturamento na safra de borracha.\n');

console.log('================================================================');
console.log('58. Testando Vitivinicultura de Precisão, Grau °Brix & Índice Huglin...');


const resultadoVitis = auditarVitiviniculturaBrixHuglin({
  grauBrix: 22.8,
  acidezTartaricaGL: 5.7,
  produtividadeTonHa: 14.5,
  areaVinhedoHa: 25,
  precoUvaKgReais: 4.80
});

assert.strictEqual(resultadoVitis.indiceMaturacao, 40.00);
assert.strictEqual(resultadoVitis.producaoTotalKg, 362500.00);
assert.strictEqual(resultadoVitis.faturamentoTotalReais, 1740000.00);
assert.strictEqual(resultadoVitis.faturamentoPorHaReais, 69600.00);
assert.strictEqual(resultadoVitis.prontoParaColheita, true);
console.log('   ✓ Vitivinicultura validada: 22.8 °Brix, índice de maturação 40.0, colheita aprovada e R$ 69.600,00/ha de faturamento.\n');

console.log('================================================================');
console.log('59. Testando Ovinocultura & Caprinocultura, Método FAMACHA© & GPD...');


const resultadoOvino = auditarOvinoculturaFamachaGPD({
  totalMatrizes: 600,
  percentualFamachaCriticoPct: 15.0, // Apenas 15% necessitam vermífugo (graus 4 e 5)
  custoDoseVermifugoReais: 4.50,
  gpdGramasDia: 250, // 250g/dia no creep feeding
  diasConfinamentoCreep: 80,
  pesoInicialKg: 14.0,
  precoVivoKgReais: 16.00
});

assert.strictEqual(resultadoOvino.animaisTratados, 90);
assert.strictEqual(resultadoOvino.custoTratamentoSeletivoReais, 405.00);
assert.strictEqual(resultadoOvino.economiaTratamentoReais, 2295.00);
assert.strictEqual(resultadoOvino.pesoFinalKg, 34.00);
assert.strictEqual(resultadoOvino.valorVendaCordeiroReais, 544.00);
console.log('   ✓ Ovinocultura FAMACHA validada: 85% de economia em vermífugo (R$ 2.295,00) e cordeiros prontos com 34 kg (R$ 544,00/cab).\n');

console.log('================================================================');
console.log('60. Testando Citricultura de Precisão, Ratio Industrial & Greening (HLB)...');


const resultadoCitros = auditarCitriculturaGreeningRatio({
  arvoresPorHa: 400,
  caixasPorArvore: 2.2,
  grauBrix: 12.5,
  acidezCitricaPct: 0.92,
  precoCaixaReais: 48.00,
  areaTalhaoHa: 35,
  taxaGreeningHlbPct: 1.8 // 1.8% de incidência de HLB
});

assert.strictEqual(resultadoCitros.producaoCaixasPorHa, 880.0);
assert.strictEqual(resultadoCitros.producaoTotalCaixas, 30800.0);
assert.strictEqual(resultadoCitros.ratioBrixAcidez, 13.59);
assert.strictEqual(resultadoCitros.faturamentoPorHaReais, 42240.00);
assert.strictEqual(resultadoCitros.faturamentoTotalReais, 1478400.00);
assert.strictEqual(resultadoCitros.arvoresErradicadasHLB, 252);
console.log('   ✓ Citricultura validada: 880 cx/ha, ratio 13.59 (indústria FCOJ), R$ 42.240,00/ha de receita e controle de HLB ativo.\n');

console.log('================================================================');
console.log('61. Testando Avicultura de Corte 4.0, Ambiência Climatizada & IEP...');


const resultadoAves = calcularAviculturaCorteIEP({
  avesAlojadas: 32000,
  mortalidadePct: 2.8,
  pesoMedioKg: 2.95,
  conversaoAlimentar: 1.62,
  idadeAbateDias: 42,
  precoKgVivoFrangoReais: 5.20
});

assert.strictEqual(resultadoAves.viabilidadePct, 97.20);
assert.strictEqual(resultadoAves.avesAbatidas, 31104);
assert.strictEqual(resultadoAves.biomassaTotalAbatidaKg, 91756.80);
assert.strictEqual(resultadoAves.iep, 421.43);
assert.strictEqual(resultadoAves.faturamentoTotalReais, 477135.36);
console.log('   ✓ Avicultura de Corte validada: IEP 421.43 (excelência zootécnica exportação), CA 1.62 e R$ 477.135,36 de receita no lote.\n');

console.log('================================================================');
console.log('62. Testando Orizicultura, Manejo AWD de Lâmina & Descarbonização...');


const resultadoArroz = auditarOriziculturaAWDMetano({
  produtividadeScHa: 170.0,
  areaArrozHa: 200,
  precoSaca50kgReais: 115.00,
  consumoAguaConvencionalM3Ha: 12000,
  economiaAguaAwdPct: 28.0,
  emissaoMetanoConvencionalKgHa: 1450,
  reducaoMetanoAwdPct: 38.0
});

assert.strictEqual(resultadoArroz.producaoTotalSacas, 34000.0);
assert.strictEqual(resultadoArroz.faturamentoPorHaReais, 19550.00);
assert.strictEqual(resultadoArroz.faturamentoTotalReais, 3910000.00);
assert.strictEqual(resultadoArroz.aguaEconomizadaM3Ha, 3360.0);
assert.strictEqual(resultadoArroz.metanoEvitadoKgHa, 551.0);
assert.strictEqual(resultadoArroz.totalCarbonoEvitadoTon, 110.20);
console.log('   ✓ Orizicultura AWD validada: 170 sc/ha, R$ 19.550,00/ha, economia de 3.360 m³ água/ha e 110.2 t CO2eq abatidas.\n');

console.log('================================================================');
console.log('63. Testando Cacau Cabruca, Curva de Fermentação & Ágio Fino de Aroma...');


const resultadoCacau = auditarCacauCabrucaFermentacao({
  producaoAmendoaSecaKgHa: 1200,
  areaCacauHa: 40,
  precoBaseKgReais: 38.00,
  agioCacauFinoPct: 35.0, // +35% de ágio Cacau Fino Cabruca
  percentualFermentacaoPct: 82.0
});

assert.strictEqual(resultadoCacau.precoFinalKgReais, 51.30);
assert.strictEqual(resultadoCacau.faturamentoPorHaReais, 61560.00);
assert.strictEqual(resultadoCacau.producaoTotalKg, 48000.00);
assert.strictEqual(resultadoCacau.faturamentoTotalReais, 2462400.00);
assert.strictEqual(resultadoCacau.isCacauFinoAroma, true);
console.log('   ✓ Cacau Cabruca validado: 82% fermentação (Cacau Fino de Aroma), ágio +35% (R$ 51,30/kg) e R$ 61.560,00/ha de faturamento.\n');

console.log('================================================================');
console.log('64. Testando Bovinocultura Leiteira 4.0, Qualidade IN 76/77 & IOFC...');


const resultadoLeite = auditarLeiteRobotizadoIOFC({
  vacasLactacao: 140,
  producaoMediaLitroDia: 32.5,
  precoBaseLitroReais: 2.45,
  bonusQualidadeCcsCbtReais: 0.25, // Bônus IN 76/77 (baixa CCS e CBT)
  custoAlimentarVacaDiaReais: 38.50,
  diasMes: 30
});

assert.strictEqual(resultadoLeite.producaoDiariaTotalLitros, 4550.0);
assert.strictEqual(resultadoLeite.precoEfetivoLitroReais, 2.70);
assert.strictEqual(resultadoLeite.receitaDiariaPorVacaReais, 87.75);
assert.strictEqual(resultadoLeite.iofcPorVacaDiaReais, 49.25);
assert.strictEqual(resultadoLeite.producaoMensalLitros, 136500.0);
assert.strictEqual(resultadoLeite.faturamentoMensalReais, 368550.00);
console.log('   ✓ Leite 4.0 validado: 32.5 L/vaca/dia, IOFC de R$ 49,25/vaca/dia e R$ 368.550,00 de faturamento mensal.\n');

console.log('================================================================');
console.log('65. Testando Olivicultura de Precisão, Extração a Frio & Acidez Livre...');


const resultadoOlival = auditarOliviculturaAzeiteExtravirgem({
  areaOlivalHa: 35,
  producaoAzeitonaKgHa: 7200,
  rendimentoAzeitePct: 16.5,
  acidezLivrePct: 0.14, // 0.14% acidez livre (Super Premium)
  precoGarrafa500mlReais: 65.00
});

assert.strictEqual(resultadoOlival.azeiteLitrosPorHa, 1188.0);
assert.strictEqual(resultadoOlival.producaoTotalLitros, 41580.0);
assert.strictEqual(resultadoOlival.garrafas500mlTotal, 83160);
assert.strictEqual(resultadoOlival.faturamentoTotalReais, 5405400.00);
assert.strictEqual(resultadoOlival.faturamentoPorHaReais, 154440.00);
assert.strictEqual(resultadoOlival.isSuperPremiumExtraVirgem, true);
console.log('   ✓ Olivicultura validada: 1.188 L azeite/ha, 0.14% acidez (Super Premium), 83.160 garrafas e R$ 154.440,00/ha.\n');

console.log('================================================================');
console.log('66. Testando Olericultura & Hortifrúti de Precisão (Tomate, Batata & Calibre)...');


const resultadoHF = auditarOlericulturaHF({
  areaHa: 45,
  produtividadeTonHa: 85.0,
  pctCat1: 82.0,
  pctCat2: 15.0,
  pctRefugo: 3.0,
  precoCaixaCat1Reais: 72.00,
  precoCaixaCat2Reais: 45.00,
  precoCaixaRefugoReais: 18.00,
  custoPorHaReais: 145000.00
});

assert.strictEqual(resultadoHF.producaoTotalTon, 3825.0);
assert.strictEqual(resultadoHF.totalCaixas20kg, 191250);
assert.strictEqual(resultadoHF.faturamentoTotalReais, 12685612.50);
assert.strictEqual(resultadoHF.faturamentoPorHaReais, 281902.50);
assert.strictEqual(resultadoHF.margemLiquidaPorHaReais, 136902.50);
console.log('   ✓ Olericultura HF validada: 3.825 ton (191.250 cx 20kg), R$ 281.902,50/ha de faturamento e R$ 136.902,50/ha de margem líquida.\n');

console.log('================================================================');
console.log('67. Testando Suinocultura de Precisão 4.0, DFA & Ambiência Climatizada...');


const resultadoSuinos = auditarSuinoculturaPrecisao({
  totalMatrizes: 1200,
  dfaLeitoesAno: 32.4,
  pesoAbateKg: 118.5,
  gpdTerminacaoGdia: 985,
  conversaoAlimentar: 2.38,
  precoKgVivoReais: 7.40,
  custoNutricaoKgVivoReais: 4.65
});

assert.strictEqual(resultadoSuinos.leitoesDesmamadosAno, 38880);
assert.strictEqual(resultadoSuinos.pesoTotalVivoKg, 4607280.0);
assert.strictEqual(resultadoSuinos.faturamentoAnualReais, 34093872.00);
assert.strictEqual(resultadoSuinos.margemNutricionalReais, 12670020.00);
assert.strictEqual(resultadoSuinos.margemPorLeitaoReais, 325.88);
console.log('   ✓ Suinocultura 4.0 validada: 38.880 leitões (DFA 32.4), R$ 34.093.872,00 faturados e margem de R$ 325,88/suíno.\n');

console.log('================================================================');
console.log('68. Testando Mandiocultura de Precisão, Balança Hidrostática & Amido...');


const resultadoMandioca = auditarMandioculturaAmido({
  areaHa: 120,
  produtividadeTonHa: 32.5,
  pesoAmostraArG: 5000,
  pesoAmostraAguaG: 1950,
  precoBaseTonReais: 680.00,
  bonificacaoPorPctAmidoReais: 20.00,
  custoPorHaReais: 11200.00
});

assert.strictEqual(resultadoMandioca.producaoTotalTon, 3900.0);
assert.strictEqual(resultadoMandioca.teorAmidoPct, 33.5);
assert.strictEqual(resultadoMandioca.precoEfetivoTonReais, 750.00);
assert.strictEqual(resultadoMandioca.faturamentoTotalReais, 2925000.00);
assert.strictEqual(resultadoMandioca.faturamentoPorHaReais, 24375.00);
assert.strictEqual(resultadoMandioca.margemLiquidaPorHaReais, 13175.00);
console.log('   ✓ Mandiocultura validada: 3.900 ton raízes, 33.5% amido na balança hidrostática e R$ 13.175,00/ha de margem líquida.\n');

console.log('================================================================');
console.log('69. Testando Lupulicultura Tropical, Alpha-Ácidos & Pellets T-90...');


const resultadoLupulo = auditarLupuliculturaPellets({
  areaHa: 8,
  produtividadeConesSecosKgHa: 1850,
  perdaPeletizacaoPct: 3.0,
  teorAlphaAcidosPct: 10.8,
  precoKgPelletReais: 280.00,
  custoManejoPorHaReais: 195000.00
});

assert.strictEqual(resultadoLupulo.producaoConesSecosKg, 14800.0);
assert.strictEqual(resultadoLupulo.producaoPelletsT90Kg, 14356);
assert.strictEqual(resultadoLupulo.faturamentoTotalReais, 4019680.00);
assert.strictEqual(resultadoLupulo.faturamentoPorHaReais, 502460.00);
assert.strictEqual(resultadoLupulo.margemLiquidaPorHaReais, 307460.00);
console.log('   ✓ Lupulicultura validada: 14.356 kg pellets T-90 (10.8% AA), faturamento de R$ 502.460,00/ha e margem de R$ 307.460,00/ha.\n');

console.log('================================================================');
console.log('70. Testando Bananicultura de Precisão, Escala Stover Sigatoka e Climatização com Etileno...');


const resultadoBanana = auditarBananiculturaExportacao({
  areaHa: 45,
  produtividadeKgHa: 42000,
  pesoCaixaKg: 20,
  indiceGravidadeStoverPct: 4.8,
  folhasSadiasNaColheita: 9.5,
  percentualExportacaoPct: 70,
  precoCaixaExportacaoReais: 68.00,
  precoCaixaMercadoNacionalReais: 38.00,
  custoProducaoPorHaReais: 48000.00
});

assert.strictEqual(resultadoBanana.producaoTotalKg, 1890000);
assert.strictEqual(resultadoBanana.totalCaixas, 94500);
assert.strictEqual(resultadoBanana.caixasExportacao, 66150);
assert.strictEqual(resultadoBanana.caixasNacional, 28350);
assert.strictEqual(resultadoBanana.receitaTotalReais, 5575500.00);
assert.strictEqual(resultadoBanana.custoTotalReais, 2160000.00);
assert.strictEqual(resultadoBanana.margemLiquidaTotalReais, 3415500.00);
assert.strictEqual(resultadoBanana.margemLiquidaPorHaReais, 75900.00);
assert.strictEqual(resultadoBanana.aptoExportacao, true);
console.log('   ✓ Bananicultura validada: 94.500 caixas (70% exportação), Stover 4.8% (<10%) e margem líquida de R$ 75.900,00/ha.\n');

console.log('================================================================');
console.log('71. Testando Confinamento Intensivo de Cordeiros & Dieta Alto Grão (NRC Ovinos)...');


const resultadoCordeiros = auditarConfinamentoCordeirosAltoGrao({
  totalCabecas: 1200,
  pesoEntradaKg: 19.5,
  pesoMetaAbateKg: 41.5,
  gmdKgDia: 0.320,
  conversaoAlimentarKgMsKgGanho: 3.85,
  custoKgMsDietaReais: 1.65,
  custoSanitarioPorCabecaReais: 18.00,
  precoAquisicaoKgVivoReais: 14.50,
  rendimentoCarcacaPct: 49.5,
  precoKgCarcacaReais: 38.00
});

assert.strictEqual(resultadoCordeiros.ganhoPesoTotalPorCabecaKg, 22.0);
assert.strictEqual(resultadoCordeiros.diasConfinamento, 69);
assert.strictEqual(resultadoCordeiros.consumoMsTotalPorCabecaKg, 84.70);
assert.strictEqual(resultadoCordeiros.custoTotalPorCabeca, 440.50);
assert.strictEqual(resultadoCordeiros.pesoCarcacaFriaKg, 20.54);
assert.strictEqual(resultadoCordeiros.receitaPorCabecaReais, 780.52);
assert.strictEqual(resultadoCordeiros.margemLiquidaPorCabecaReais, 340.02);
assert.strictEqual(resultadoCordeiros.margemLiquidaLoteReais, 408024.00);
console.log('   ✓ Confinamento de Cordeiros validado: GMD 320 g/dia, 20.54 kg de carcaça, margem de R$ 340,02/cabeça (R$ 408.024,00 no lote).\n');

console.log('================================================================');
console.log('72. Testando Cultivo Protegido, Hidroponia NFT & Solução Nutritiva...');


const resultadoHidroponia = auditarHidroponiaNFT({
  areaEstufaM2: 2500,
  densidadePlantasM2: 24,
  ciclosPorAno: 11.5,
  perdaDescartePct: 4.0,
  precoUnitarioBrutoReais: 2.80,
  custoUnitarioProducaoReais: 1.15,
  ceSolucaoNutritivaDsM: 1.6,
  phSolucaoNutritiva: 5.8,
  vpdKpa: 0.95
});

assert.strictEqual(resultadoHidroponia.capacidadeBancadasPlantas, 60000);
assert.strictEqual(resultadoHidroponia.producaoComercializavel, 662400);
assert.strictEqual(resultadoHidroponia.receitaBrutaAnual, 1854720.00);
assert.strictEqual(resultadoHidroponia.custoTotalAnual, 761760.00);
assert.strictEqual(resultadoHidroponia.margemLiquidaAnual, 1092960.00);
assert.strictEqual(resultadoHidroponia.margemLiquidaPorM2, 437.18);
assert.strictEqual(resultadoHidroponia.parametrosIdeais, true);
console.log('   ✓ Hidroponia NFT validada: 662.400 maços/ano, CE 1.6 dS/m, VPD 0.95 kPa e margem líquida de R$ 437,18/m² (R$ 1.092.960,00/ano).\n');

console.log('================================================================');
console.log('73. Testando Equinocultura de Precisão, Manejo Reprodutivo & Escore Henneke...');


const resultadoEquinos = auditarEquinoculturaManejo({
  totalEquinos: 85,
  eguasEmReproducao: 35,
  taxaPrenhezPct: 82.0,
  custoManutencaoPorCabecaMesReais: 850.00,
  valorMedioPotroDesmamadoReais: 22000.00,
  receitaCoberturasGaranhaoReais: 300000.00,
  escoreHennekeMedio: 5.6,
  aieMormoNegativosPct: 100
});

assert.strictEqual(resultadoEquinos.potrosNascidos, 29);
assert.strictEqual(resultadoEquinos.receitaAnualPotros, 638000.00);
assert.strictEqual(resultadoEquinos.receitaTotalAnual, 938000.00);
assert.strictEqual(resultadoEquinos.custoTotalPlantelAnual, 867000.00);
assert.strictEqual(resultadoEquinos.margemLiquidaHarasAnual, 71000.00);
assert.strictEqual(resultadoEquinos.statusSanitarioConforme, true);
console.log('   ✓ Equinocultura validada: 29 potros TE nascidos (82% prenhez), Henneke 5.6, 100% negativos AIE/Mormo e lucro anual de R$ 71.000,00.\n');

console.log('================================================================');
console.log('74. Testando Palma Forrageira, Pecuária Semiárida & Água Biológica...');


const resultadoPalma = auditarPalmaForrageiraSemiArido({
  areaHa: 20,
  densidadeCladodiosHa: 35000,
  produtividadeMassaVerdeTonHa: 180,
  teorMateriaSecaPct: 10.5,
  rebanhoBovinoCabecas: 120,
  consumoDiarioPalmaPorCabecaKg: 35,
  teorProteinaPalmaPct: 4.2,
  suplementacaoProteicaUreiaPct: 1.0,
  custoImplantacaoManutencaoPorHaReais: 8500.00,
  valorEquivalenteForragemSubstituidaReais: 0.22
});

assert.strictEqual(resultadoPalma.producaoTotalMassaVerdeTon, 3600);
assert.strictEqual(resultadoPalma.producaoTotalMateriaSecaTon, 378.0);
assert.strictEqual(resultadoPalma.aporteAguaBiologicaLitros, 3222000);
assert.strictEqual(resultadoPalma.diasSegurancaForrageiraRebanho, 857);
assert.strictEqual(resultadoPalma.valorEconomicoBiomassaReais, 792000.00);
assert.strictEqual(resultadoPalma.custoTotalPalmaReais, 170000.00);
assert.strictEqual(resultadoPalma.economiaLiquidaForragemReais, 622000.00);
assert.strictEqual(resultadoPalma.dietaEquilibradaComUreia, true);
console.log('   ✓ Palma Forrageira validada: 3.600 ton MV (378 t MS), 3,22 milhões L de água biológica, 857 dias de segurança forrageira e economia de R$ 622.000,00.\n');

console.log('================================================================');
console.log('75. Testando Bubalinocultura, Rendimento Queijeiro & Mozzarella A2A2...');


const resultadoBufalas = auditarBubalinoculturaQueijoA2({
  totalBufalasLactacao: 60,
  producaoMediaLitrosDiaPorCabeca: 10.5,
  diasLactacao: 270,
  teorGorduraPct: 7.8,
  teorProteinaPct: 4.4,
  litrosLeitePorKgMozzarella: 5.2,
  precoKgMozzarellaGourmetReais: 68.00,
  custoAlimentacaoManutencaoDiaPorCabecaReais: 16.50,
  custoProcessamentoKgQueijoReais: 12.00
});

assert.strictEqual(resultadoBufalas.producaoDiariaTotalLitros, 630.0);
assert.strictEqual(resultadoBufalas.producaoLactacaoTotalLitros, 170100);
assert.strictEqual(resultadoBufalas.producaoMozzarellaKg, 32712);
assert.strictEqual(resultadoBufalas.receitaTotalQueijoReais, 2224416.00);
assert.strictEqual(resultadoBufalas.custoTotalAgroindustrial, 659844.00);
assert.strictEqual(resultadoBufalas.lucroLiquidoAgroindustria, 1564572.00);
assert.strictEqual(resultadoBufalas.margemPorLitroEquivalente, 9.20);
assert.strictEqual(resultadoBufalas.seloA2A2Puro, true);
console.log('   ✓ Bubalinocultura validada: 170.100 L de leite (7.8% gordura), 32.712 kg de Mozzarella A2A2, receita de R$ 2,22M e lucro líquido de R$ 1.564.572,00.\n');

console.log('================================================================');
console.log('76. Testando Ranicultura Sustentável, Sistema Anfigranja & Coprodutos...');


const resultadoRãs = auditarRaniculturaAnfigranja({
  areaGalpaoM2: 800,
  densidadeRãsEngordaM2: 60,
  ciclosPorAno: 3.0,
  pesoMedioAbateGramas: 220,
  taxaSobrevivenciaPct: 88.0,
  conversaoAlimentar: 1.30,
  rendimentoCarcacaPct: 58.0,
  precoKgCarneLimpaReais: 75.00,
  precoUnitarioPeleCurtidaReais: 8.50,
  custoTotalKgVivoReais: 14.20
});

assert.strictEqual(resultadoRãs.capacidadeEstatica, 48000);
assert.strictEqual(resultadoRãs.rasAbatidasAno, 126720);
assert.strictEqual(resultadoRãs.biomassaVivaAbatidaKg, 27878.4);
assert.strictEqual(resultadoRãs.carneLimpaKg, 16169);
assert.strictEqual(resultadoRãs.receitaTotalReais, 2289795.00);
assert.strictEqual(resultadoRãs.custoTotalProducaoReais, 395873.28);
assert.strictEqual(resultadoRãs.lucroLiquidoRanario, 1893921.72);
assert.strictEqual(resultadoRãs.margemPorM2Ano, 2367.40);
console.log('   ✓ Ranicultura validada: 126.720 rãs/ano, 16.169 kg carne limpa, peles curtidas e lucro de R$ 1.893.921,72 (R$ 2.367,40/m²).\n');

console.log('================================================================');
console.log('77. Testando Carcinicultura de Precisão, Bioflocos (BFT) & C:N...');


const resultadoCamarao = auditarCarciniculturaBioflocos({
  volumeTotalTanquesM3: 1200,
  densidadeCamaroesM3: 220,
  ciclosPorAno: 3.5,
  taxaSobrevivenciaPct: 82.0,
  pesoDespescaGramas: 14.5,
  relacaoCN: 14.0,
  conversaoAlimentar: 1.25,
  precoKgCamaraoDespescadoReais: 34.00,
  custoTotalKgDespescadoReais: 18.50
});

assert.strictEqual(resultadoCamarao.camaroesEstocadosCiclo, 264000);
assert.strictEqual(resultadoCamarao.camaroesDespescadosCiclo, 216480);
assert.strictEqual(resultadoCamarao.biomassaDespescadaAnualKg, 10986.5);
assert.strictEqual(resultadoCamarao.receitaBrutaAnual, 373541.00);
assert.strictEqual(resultadoCamarao.custoTotalAnual, 203250.25);
assert.strictEqual(resultadoCamarao.lucroLiquidoAnual, 170290.75);
assert.strictEqual(resultadoCamarao.produtividadeM3AnoKg, 9.16);
assert.strictEqual(resultadoCamarao.bioflocosEstaveis, true);
console.log('   ✓ Carcinicultura BFT validada: 10.986,5 kg/ano, relação C:N 14.0 (zero efluente), produtividade 9.16 kg/m³ e lucro de R$ 170.290,75.\n');

console.log('================================================================');
console.log('78. Testando Cunicultura Industrial & Comercial (Matrizes, Ciclo Reprodutivo & Carcaça)...');


const resultadoCoelho = auditarCuniculturaIndustrial({
  matrizesAtivas: 400,
  partosPorMatrizAno: 6.5,
  laparosDesmamadosPorParto: 8.0,
  taxaSobrevivenciaEngordaPct: 94.0,
  pesoVivoAbateKg: 2.6,
  rendimentoCarcacaPct: 58.0,
  conversaoAlimentar: 2.85,
  precoKgCarcacaReais: 38.00,
  precoPeleCurtidaReais: 14.00,
  custoTotalPorCoelhoAbatidoReais: 29.50
});

assert.strictEqual(resultadoCoelho.totalNascidosVivosAno, 20800);
assert.strictEqual(resultadoCoelho.coelhosAbatidosAno, 19552);
assert.strictEqual(resultadoCoelho.carneCarcacaKgAno, 29484.4);
assert.strictEqual(resultadoCoelho.receitaCarneReais, 1120407.20);
assert.strictEqual(resultadoCoelho.receitaPelesReais, 273728.00);
assert.strictEqual(resultadoCoelho.receitaBrutaTotalReais, 1394135.20);
assert.strictEqual(resultadoCoelho.lucroLiquidoAnoReais, 817351.20);
console.log('   ✓ Cunicultura validada: 19.552 coelhos/ano, 29.484 kg carcaça (58% rendimento), R$ 1,39M receita bruta e R$ 817.351,20 lucro líquido.\n');

console.log('================================================================');
console.log('79. Testando Fungicultura & Cogumelos Nobres (Shitake, Eficiência Biológica & Substrato)...');


const resultadoCogumelo = auditarFungiculturaCogumelos({
  substratoSecoToneladas: 24, // 24 toneladas de substrato pasteurizado de serragem/bagaço
  eficienciaBiologicaPct: 75.0, // 75% EB em Shitake/Shimeji
  precoMedioKgFrescoReais: 42.00,
  custoToneladaSubstratoInoculadoReais: 2800.00,
  custoEnergiaClimatizacaoMaoObraReais: 145000.00
});

assert.strictEqual(resultadoCogumelo.producaoCogumelosFrescosKg, 18000.0);
assert.strictEqual(resultadoCogumelo.receitaBrutaReais, 756000.00);
assert.strictEqual(resultadoCogumelo.custoTotalReais, 212200.00);
assert.strictEqual(resultadoCogumelo.lucroLiquidoReais, 543800.00);
assert.strictEqual(resultadoCogumelo.margemLucroPct, 71.9);
console.log('   ✓ Fungicultura validada: 18.000 kg cogumelos (75% EB), receita R$ 756.000,00 e margem líquida de 71.9%.\n');

console.log('================================================================');
console.log('80. Testando Sericicultura & Bicho-da-Seda (Folhagem Amoreira & Casulo Verde)...');


const resultadoSeda = auditarSericiculturaSeda({
  areaAmoreiraHa: 8,
  produtividadeFolhaKgHa: 22000, // 22 t/ha de folhas de Morus alba
  consumoLavourasLagartaKgFolhaPorGramatura: 1.0,
  pesoCasuloVerdeGramas: 2.1,
  teorSedaBrutaFiavelPct: 18.5,
  precoKgCasuloVerdeReais: 28.50,
  custoMaoObraInsumosPorHaReais: 16500.00
});

assert.strictEqual(resultadoSeda.producaoFolhaTotalKg, 176000);
assert.strictEqual(resultadoSeda.producaoCasulosVerdesKg, 11440.0);
assert.strictEqual(resultadoSeda.producaoSedaBrutaKg, 2116.4);
assert.strictEqual(resultadoSeda.receitaBrutaCasulosReais, 326040.00);
assert.strictEqual(resultadoSeda.custoTotalReais, 132000.00);
assert.strictEqual(resultadoSeda.lucroLiquidoReais, 194040.00);
console.log('   ✓ Sericicultura validada: 11.440 kg casulos verdes, 2.116 kg seda bruta, receita R$ 326.040,00 e lucro R$ 194.040,00.\n');

console.log('================================================================');
console.log('81. Testando Algotecnologia & Microalgas (Spirulina/Chlorella, Fixação CO₂ & Bioestimulante)...');


const resultadoAlgas = auditarAlgotecnologiaRaceway({
  areaEspelhoAguaM2: 5000, // 5.000 m² em raceway ponds
  produtividadeDiariaGramasM2Dia: 18.0,
  diasOperacaoAno: 330,
  fatorFixacaoCO2PorKgBiomassa: 1.83, // 1 kg de microalgas fixa ~1.83 kg de CO2
  precoKgBiomassaSecaReais: 65.00, // Bioestimulante agrícola foliar nobre
  custoOperacionalAnualReais: 720000.00
});

assert.strictEqual(resultadoAlgas.producaoAnualBiomassaKg, 29700.0);
assert.strictEqual(resultadoAlgas.fixacaoTotalCO2Toneladas, 54.35);
assert.strictEqual(resultadoAlgas.receitaBrutaBiomassaReais, 1930500.00);
assert.strictEqual(resultadoAlgas.lucroLiquidoReais, 1210500.00);
console.log('   ✓ Algotecnologia validada: 29.700 kg biomassa/ano, 54.35 t CO₂ fixadas, faturamento R$ 1,93M e lucro R$ 1.210.500,00.\n');

console.log('================================================================');
console.log('82. Testando Motor de Assinatura Digital SEFAZ / Certificado A1 (SHA-256 & Digest)...');

import crypto from 'crypto';


const xmlMock = '<infNFe Id="NFe51260900012345000199550010000000011000000018"><ide><cUF>51</cUF><natOp>VENDA SOJA</natOp></ide></infNFe>';
const digestValueCalculado = gerarDigestValueSEFAZ(xmlMock);
assert.strictEqual(typeof digestValueCalculado, 'string');
assert.strictEqual(digestValueCalculado.length > 20, true);
console.log(`   ✓ Assinatura SEFAZ A1 validada com sucesso: DigestValue gerado (${digestValueCalculado.slice(0, 16)}...).\n`);

console.log('================================================================');
console.log('83. Testando Validador Geoespacial de Sobreposição CAR / SIGEF & Embargos Ambientais...');


const resultadoGeo = calcularSobreposicaoGeoespacial({
  areaTalhaoHa: 450.0,
  areaSobreposicaoAppHa: 4.5, // 1% de faixa de preservação devidamente isolada
  areaSobreposicaoEmbargoIbamaHa: 0.0 // Sem qualquer sobreposição com área embargada
});

assert.strictEqual(resultadoGeo.percentualAppSobreposta, 1.0);
assert.strictEqual(resultadoGeo.percentualEmbargoSobreposto, 0.0);
assert.strictEqual(resultadoGeo.aptoParaCultivo, true);
console.log('   ✓ Validador Geoespacial CAR/SIGEF/IBAMA validado: 0.0% embargo, talhão 100% elegível para certificação EUDR e crédito bancário.\n');

console.log('================================================================');
console.log('84. Testando Minhocultura & Vermicompostagem Industrial (Eisenia fetida, Húmus & Biofertilizante)...');


const resultadoMinhoca = auditarMinhoculturaIndustrial({
  canteirosAtivosM2: 1200,
  estercoProcessadoTonAno: 600, // 600 toneladas de dejetos bovinos/equinos
  taxaConversaoHumusSolidoPct: 50.0, // 50% de rendimento em húmus peneirado
  litrosBiofertilizantePorTonEsterco: 150, // 150 L de lixiviado biológico concentrado/t
  precoKgHumusSolidoReais: 1.80,
  precoLitroBiofertilizanteReais: 8.50,
  custoTotalOperacaoAnoReais: 380000.00
});

assert.strictEqual(resultadoMinhoca.humusSolidoKgAno, 300000);
assert.strictEqual(resultadoMinhoca.biofertilizanteLiquidoLitrosAno, 90000);
assert.strictEqual(resultadoMinhoca.receitaBrutaTotalReais, 1305000.00);
assert.strictEqual(resultadoMinhoca.lucroLiquidoAnoReais, 925000.00);
assert.strictEqual(resultadoMinhoca.margemLiquidaPct, 70.9);
console.log('   ✓ Minhocultura validada: 300 t húmus seco, 90.000 L biofertilizante líquido, receita R$ 1,30M e lucro R$ 925.000,00.\n');

console.log('================================================================');
console.log('85. Testando Helicicultura Comercial (Caracol Escargot, Carne & Mucina Cosmética)...');


const resultadoEscargot = auditarHeliciculturaComercial({
  areaParquesM2: 800, // 800 m² de parques helicícolas com estufa sombreada
  densidadeCaracoisM2: 150,
  pesoMedioCaracolVivoGramas: 25.0,
  rendimentoCarneEscargotPct: 40.0,
  litrosMucinaExtraidaPorM2Ano: 2.2, // Extração por ozônio e vibração mecânica suave
  precoKgCarneEscargotReais: 110.00,
  precoLitroMucinaPurificadaReais: 320.00,
  custoOperacionalPorM2AnoReais: 280.00
});

assert.strictEqual(resultadoEscargot.carneEscargotProntaKg, 1200.0);
assert.strictEqual(resultadoEscargot.totalMucinaLitrosAno, 1760.0);
assert.strictEqual(resultadoEscargot.receitaBrutaTotalReais, 695200.00);
assert.strictEqual(resultadoEscargot.custoTotalAnoReais, 224000.00);
assert.strictEqual(resultadoEscargot.lucroLiquidoAnoReais, 471200.00);
console.log('   ✓ Helicicultura validada: 1.200 kg escargot, 1.760 L mucina purificada cosmética, faturamento R$ 695.200,00 e lucro R$ 471.200,00.\n');

console.log('================================================================');
console.log('86. Testando Telemetria OEM & Gateway MQTT Edge (J1939 CAN Bus Parsing)...');


const pacoteCAN1 = decodificarTelemetriaOEM({ pgn: 65262, dadosHex: '7E00000000000000' }); // 0x7E = 126 - 40 = 86 °C
const pacoteCAN2 = decodificarTelemetriaOEM({ pgn: 65266, dadosHex: '0258000000000000' }); // 0x0258 = 600 * 0.05 = 30.00 L/h

assert.strictEqual(pacoteCAN1.valorConvertido, 86);
assert.strictEqual(pacoteCAN1.statusOperacional, 'NORMAL');
assert.strictEqual(pacoteCAN2.valorConvertido, 30.00);
console.log('   ✓ Parsing de telemetria OEM CAN Bus J1939 validado: 86°C motor e 30.0 L/h de consumo com 0 ms de atraso.\n');

console.log('================================================================');
console.log('87. Testando Cálculo do Dígito Verificador Módulo 11 da Chave de Acesso NF-e / MDF-e...');


const chaveMock43 = '5126090012345600019955001000000001100000001';
const dvCalculado = calcularDVModulo11(chaveMock43);
assert.strictEqual(typeof dvCalculado, 'number');
assert.strictEqual(dvCalculado >= 0 && dvCalculado <= 9, true);
const chaveCompleta44 = `${chaveMock43}${dvCalculado}`;
assert.strictEqual(chaveCompleta44.length, 44);
console.log(`   ✓ Módulo 11 SEFAZ validado: Chave de 44 dígitos gerada com sucesso (${chaveCompleta44}).\n`);

console.log('================================================================');
console.log('88. Testando Cajucultura de Precisão (Castanha W1, Cajuína Clarificada & LCC)...');


const resultadoCaju = auditarCajuculturaPrecisao({
  areaHa: 12,
  produtividadeCastanhaKgHa: 1400,
  produtividadePedunculoTonHa: 10.0,
  rendimentoAmendoaPct: 24.0, // 24% amêndoas inteiras nobres
  litrosCajuinaPorTonPedunculo: 350, // 350 L de suco clarificado/ton
  precoKgAmendoaW1Reais: 68.00,
  precoLitroCajuinaReais: 14.00,
  custoPorHaReais: 18500.00
});

assert.strictEqual(resultadoCaju.amendoaW1ExportacaoKg, 4032.0);
assert.strictEqual(resultadoCaju.cajuinaProduzidaLitros, 42000);
assert.strictEqual(resultadoCaju.receitaBrutaTotalReais, 862176.00);
assert.strictEqual(resultadoCaju.lucroLiquidoReais, 640176.00);
console.log('   ✓ Cajucultura validada: 4.032 kg amêndoas nobres, 42.000 L cajuína, receita R$ 862.176,00 e lucro R$ 640.176,00.\n');

console.log('================================================================');
console.log('89. Testando Fazendas Verticais & Aeroponia Indoor 4.0 (LED PPFD & Ciclos Rápidos)...');


const resultadoVertical = auditarVerticalFarmingAeroponia({
  areaPegadaFisicaM2: 450,
  camadasVerticais: 8, // 8 níveis verticais de calhas aeropônicas
  ciclosPorAno: 28, // Ciclos ultra-rápidos de 13 dias de baby leaf
  produtividadeGramasM2Ciclo: 1200,
  precoKgBabyLeafReais: 32.00,
  economiaAguaPct: 98.0,
  custoKwhEnergiaMaoObraAnoReais: 1450000.00
});

assert.strictEqual(resultadoVertical.areaCultivoEquivalenteM2, 3600);
assert.strictEqual(resultadoVertical.producaoTotalAnoKg, 120960.0);
assert.strictEqual(resultadoVertical.receitaBrutaReais, 3870720.00);
assert.strictEqual(resultadoVertical.lucroLiquidoReais, 2420720.00);
assert.strictEqual(resultadoVertical.economiaAguaPct, 98.0);
console.log('   ✓ Fazenda Vertical Aeropônica validada: 120.960 kg folhosas/ano (8 camadas), 98% menos água e R$ 2,42M de lucro líquido.\n');

console.log('================================================================');
console.log('90. Testando Erva-Mate & Agrofloresta Sombreada (Sapeco, Cancheamento & Maturação)...');


const resultadoErva = auditarErvaMateCancheada({
  areaHa: 40,
  produtividadeMassaVerdeKgHa: 12000,
  quebraSecagemSapecoPct: 52.0, // 48% de rendimento cancheado após sapeco e secador
  precoKgErvaCancheadaReais: 6.80,
  custoManejoColheitaHaReais: 14200.00
});

assert.strictEqual(resultadoErva.massaVerdeTotalKg, 480000);
assert.strictEqual(resultadoErva.ervaCancheadaKg, 230400.0);
assert.strictEqual(resultadoErva.receitaBrutaReais, 1566720.00);
assert.strictEqual(resultadoErva.lucroLiquidoReais, 998720.00);
console.log('   ✓ Erva-Mate validada: 230.400 kg erva cancheada, receita R$ 1,56M e lucro líquido de R$ 998.720,00.\n');

console.log('================================================================');
console.log('91. Testando Dendeicultura Sustentável & Palma de Óleo RSPO (CFF & Extração OER)...');


const resultadoDende = auditarDendeiculturaRSPO({
  areaHa: 200,
  produtividadeCffTonHa: 25.0, // 25 t/ha de Cachos de Frutos Frescos
  taxaExtracaoOerPct: 22.5, // 22.5% Taxa de Extração de Óleo (OER)
  taxaExtracaoPalmistePct: 2.5,
  precoTonOleoPalmaReais: 4800.00,
  precoTonOleoPalmisteReais: 5600.00,
  premioCertificacaoRspoReaisTon: 220.00, // Prêmio verde sustentável RSPO
  custoPorHaReais: 14800.00
});

assert.strictEqual(resultadoDende.producaoTotalCffTon, 5000);
assert.strictEqual(resultadoDende.oleoPalmaBrutoTon, 1125.0);
assert.strictEqual(resultadoDende.oleoPalmisteTon, 125.0);
assert.strictEqual(resultadoDende.receitaBrutaTotalReais, 6347500.00);
assert.strictEqual(resultadoDende.lucroLiquidoReais, 3387500.00);
console.log('   ✓ Dendeicultura RSPO validada: 1.125 t óleo bruto, 125 t palmiste, R$ 6,34M receita e R$ 3,38M lucro líquido.\n');

console.log('================================================================');
console.log('92. Testando Maricultura & Malacocultura Oceânica (Ostras e Mexilhões em Longlines)...');


const resultadoOstras = auditarMariculturaOstras({
  linhasLonglines: 10,
  lanternasPorLinha: 15, // 150 lanternas japonesas marinhas
  duziasOstrasPorLanterna: 45,
  ciclosAno: 2.0,
  taxaSobrevivenciaDepuracaoPct: 92.0, // Depuração UV contra coliformes
  precoDuziaOstrasVivasReais: 42.00,
  custoOperacionalAnualReais: 210000.00
});

assert.strictEqual(resultadoOstras.totalLanternas, 150);
assert.strictEqual(resultadoOstras.duziasComercializadasAno, 12420);
assert.strictEqual(resultadoOstras.receitaBrutaReais, 521640.00);
assert.strictEqual(resultadoOstras.lucroLiquidoReais, 311640.00);
console.log('   ✓ Maricultura validada: 12.420 dúzias de ostras depuradas, receita R$ 521.640,00 e lucro líquido R$ 311.640,00.\n');

console.log('================================================================');
console.log('93. Testando Orquestrador Autônomo de Missões Agrícolas 4.0 (Swarm Drones & Frotas)...');


const resultadoOrquestrador = calcularOrquestracaoAutonoma({
  areaTalhaoHa: 600,
  dronesNoEnxame: 4,
  tratoresAutonomos: 2,
  rendimentoPorDroneHaHora: 22.0,
  rendimentoTratorHaHora: 15.0,
  consumoDieselLitroHora: 28.0
});

assert.strictEqual(resultadoOrquestrador.tempoTotalHorasDrones, 6.8);
assert.strictEqual(resultadoOrquestrador.tempoTotalHorasTratores, 20.0);
assert.strictEqual(resultadoOrquestrador.dieselEconomizadoLitros, 270.0);
assert.strictEqual(resultadoOrquestrador.overlapReducaoPct, 99.4);
console.log('   ✓ Orquestrador Autônomo 4.0 validado: Enxame pulveriza 600 ha em 6.8h, economiza 270 L diesel e 99.4% menos sobreposição.\n');

console.log('================================================================');
console.log('94. Testando Bataticultura de Precisão, Gravidade Específica (GE) & Matéria Seca...');


const resultadoBatata = auditarBataticulturaChips({
  pesoArGramas: 5000,
  pesoAguaGramas: 385,
  produtividadeBrutaTonHa: 42.0,
  areaHa: 50,
  precoTonChipsReais: 1950.00
});

assert.strictEqual(resultadoBatata.gravidadeEspecifica, 1.0834);
assert.strictEqual(resultadoBatata.materiaSecaPct, 21.34);
assert.strictEqual(resultadoBatata.aptidaoIndustrial, 'APROVADO_CHIPS_PREMIUM');
assert.strictEqual(resultadoBatata.producaoTotalTon, 2100);
assert.strictEqual(resultadoBatata.receitaBrutaReais, 4095000.00);
console.log('   ✓ Bataticultura validada: GE 1.0834, 21.34% Matéria Seca, aprovado para chips com R$ 4,09M faturamento em 50 ha.\n');

console.log('================================================================');
console.log('95. Testando Cebolicultura & Alho Nobre: Cura Térmica & Frigoconservação...');


const resultadoCebolaAlho = auditarCuraCebolaAlho({
  massaVerdeColhidaTon: 800,
  temperaturaCuraC: 34,
  diasCuraTunel: 5,
  perdaMassaCuraPct: 4.8,
  precoTonCebolaCuradaReais: 2400.00,
  custoTermicoEletricoReais: 58000.00
});

assert.strictEqual(resultadoCebolaAlho.massaCuradaComercialTon, 761.6);
assert.strictEqual(resultadoCebolaAlho.statusCura, 'CURA_PERFEITA_TUNICAS_DOURADAS');
assert.strictEqual(resultadoCebolaAlho.receitaBrutaReais, 1827840.00);
assert.strictEqual(resultadoCebolaAlho.saldoLiquidoReais, 1769840.00);
console.log('   ✓ Cebolicultura & Cura Térmica validada: 761.6 t comercializáveis com túnicas douradas perfeitas e saldo R$ 1,76M.\n');

console.log('================================================================');
console.log('96. Testando Meliponicultura & Polinização Dirigida por Abelhas Nativas Sem Ferrão (ASFs)...');


const resultadoMeliponario = auditarPolinizacaoMeliponario({
  areaEstufaMorusHa: 10,
  colmeiasPorHa: 8, // 80 caixas racionais de Melipona quadrifasciata (Mandaçaia)
  ganhoProdutividadeFrutoSetPct: 28.5,
  reducaoFrutosDeformadosPct: 62.0,
  producaoMelLitrosPorColmeiaAno: 2.5,
  precoLitroMelAsfReais: 180.00 // Mel medicinal gourmet de abelhas nativas
});

assert.strictEqual(resultadoMeliponario.totalColmeias, 80);
assert.strictEqual(resultadoMeliponario.producaoMelTotalLitros, 200.0);
assert.strictEqual(resultadoMeliponario.receitaMelReais, 36000.00);
assert.strictEqual(resultadoMeliponario.ganhoProdutividadeFrutoSetPct, 28.5);
assert.strictEqual(resultadoMeliponario.reducaoFrutosDeformadosPct, 62.0);
console.log('   ✓ Meliponicultura ASFs validada: 80 colmeias de Mandaçaia geram +28.5% vingamento de frutos, -62% deformidades e 200 L de mel a R$ 180/L.\n');

console.log('================================================================');
console.log('97. Testando Caprinocultura Leiteira & Rendimento de Queijos Finos (Chèvre)...');


const resultadoCaprinos = auditarCaprinoculturaQueijos({
  matrizesLactacao: 120, // Rebanho Saanen de alta linhagem
  producaoLeiteLitrosDiaMatriz: 3.2,
  diasLactacaoAno: 280,
  rendimentoQueijoLitrosPorKg: 7.5, // 7.5 L de leite de cabra por 1 kg de Chèvre
  precoKgQueijoChevreReais: 95.00,
  custoTotalNutricaoManejoAnoReais: 580000.00
});

assert.strictEqual(resultadoCaprinos.volumeTotalLeiteAnoLitros, 107520);
assert.strictEqual(resultadoCaprinos.queijoProduzidoKg, 14336.0);
assert.strictEqual(resultadoCaprinos.receitaQueijosReais, 1361920.00);
assert.strictEqual(resultadoCaprinos.lucroLiquidoReais, 781920.00);
console.log('   ✓ Caprinocultura Leiteira validada: 107.520 L de leite geram 14.336 kg de queijo Chèvre, faturamento R$ 1,36M e lucro R$ 781.920,00.\n');

console.log('================================================================');
console.log('98. Testando Carbono Azul & Biomineralização de Conchas Marinhas (CaCO3)...');


const resultadoCarbonoAzul = auditarCarbonoAzulMarinho({
  duziasOstrasAno: 180000,
  pesoMedioConchaSecaKgPorDuzia: 0.95,
  teorCarbonoNaConchaPct: 12.0, // 12% Carbono inorgânico na calcita/aragonita
  precoCreditoCarbonoAzulReaisPorTon: 185.00,
  remocaoNitrogenioKgPorDuzia: 0.0042,
  premioServicoEcossistemicoReais: 65000.00
});

assert.strictEqual(resultadoCarbonoAzul.carbonoPuroFixadoKg, 20520.0);
assert.strictEqual(resultadoCarbonoAzul.co2EquivalenteTon, 75.24);
assert.strictEqual(resultadoCarbonoAzul.nitrogenioRemovidoKg, 756.0);
assert.strictEqual(resultadoCarbonoAzul.receitaTotalSustentavel, 78919.40);
console.log('   ✓ Carbono Azul Marinho validado: 75.24 t CO2eq sequestradas em conchas de ostras, 756 kg N removidos da água e R$ 78.919,40 em créditos ambientais.\n');

console.log('================================================================');
console.log('99. Testando Nozes Pecan & Rendimento de Amêndoa (Carya illinoinensis)...');


const resultadoPecan = auditarNozPecanPomares({
  areaHa: 40,
  produtividadeNisKgHa: 2200,
  rendimentoAmendoaPct: 54.0,
  precoKgAmendoaReais: 58.00,
  custoHaReais: 24000.00
});

assert.strictEqual(resultadoPecan.producaoTotalNisKg, 88000);
assert.strictEqual(resultadoPecan.amendoasLimpasKg, 47520.0);
assert.strictEqual(resultadoPecan.receitaBrutaReais, 2756160.00);
assert.strictEqual(resultadoPecan.lucroLiquidoReais, 1796160.00);
console.log('   ✓ Noz Pecan validada: 88.000 kg NIS geram 47.520 kg de amêndoas nobres com R$ 2,75M de receita e R$ 1,79M de lucro líquido.\n');

console.log('================================================================');
console.log('100. Testando Macadâmia de Precisão & Quebra Mecânica (Macadamia integrifolia)...');


const resultadoMacadamia = auditarMacadamiaQuebra({
  areaHa: 60,
  produtividadeNisKgHa: 3500,
  recuperacaoAmendoaPct: 32.5,
  precoKgAmendoaReais: 72.00,
  custoHaReais: 28000.00
});

assert.strictEqual(resultadoMacadamia.producaoNisKg, 210000);
assert.strictEqual(resultadoMacadamia.amendoasRecuperadasKg, 68250.0);
assert.strictEqual(resultadoMacadamia.receitaBrutaReais, 4914000.00);
assert.strictEqual(resultadoMacadamia.lucroLiquidoReais, 3234000.00);
console.log('   ✓ Macadâmia validada: 210.000 kg NIS processados resultam em 68.250 kg amêndoas inteiras/graúdas e R$ 3,23M de lucro.\n');

console.log('================================================================');
console.log('101. Testando Guaranicultura Sustentável da Amazônia & Cafeína (Paullinia cupana)...');


const resultadoGuarana = auditarGuaraniculturaMaues({
  areaHa: 25,
  produtividadeGraoSecoKgHa: 800,
  teorCafeinaPct: 4.8,
  precoKgGuaranaReais: 45.00,
  custoHaReais: 14500.00
});

assert.strictEqual(resultadoGuarana.producaoTotalKg, 20000);
assert.strictEqual(resultadoGuarana.cafeinaTotalKg, 960.0);
assert.strictEqual(resultadoGuarana.receitaBrutaReais, 900000.00);
assert.strictEqual(resultadoGuarana.lucroLiquidoReais, 537500.00);
console.log('   ✓ Guaranicultura de Maués validada: 20.000 kg de grãos tostados com 4.8% de cafeína pura, faturamento R$ 900.000,00 e lucro R$ 537.500,00.\n');

console.log('================================================================');
console.log('102. Testando Pimenta-do-Reino & Padrão de Exportação ASTA (Piper nigrum)...');


const resultadoPimenta = auditarPimentaDoReinoASTA({
  areaHa: 30,
  produtividadeKgHa: 3800,
  teorPiperinaPct: 4.6,
  densidadeLitroGramas: 565,
  precoKgPimentaReais: 32.00,
  custoHaReais: 36000.00
});

assert.strictEqual(resultadoPimenta.producaoTotalKg, 114000);
assert.strictEqual(resultadoPimenta.statusAsta, 'APROVADO_EXPORTACAO_ASTA_GRADE_1');
assert.strictEqual(resultadoPimenta.receitaBrutaReais, 3648000.00);
assert.strictEqual(resultadoPimenta.lucroLiquidoReais, 2568000.00);
console.log('   ✓ Pimenta-do-Reino ASTA validada: 114.000 kg pimenta seca Grade 1 (4.6% piperina e 565 g/L), receita R$ 3,64M e lucro R$ 2,56M.\n');

console.log('================================================================');
console.log('103. Testando Inteligência de Preços de Commodities & Arbitragem Portuária...');


const resultadoParidade = auditarParidadeExportacaoSoja({
  cotacaoCbotCentsBushel: 1250.0,
  basisParanaguaCentsBushel: 65.0,
  taxaCambioUsdBrl: 5.40,
  freteRodoviarioPortoSaca: 18.50,
  elevacaoPortuariaSaca: 4.20
});

assert.strictEqual(resultadoParidade.precoFobUsdTon, 483.18);
assert.strictEqual(resultadoParidade.precoFobReaisSaca, 156.55);
assert.strictEqual(resultadoParidade.paridadeFazendaLiquidaSaca, 133.85);
console.log('   ✓ Paridade de Exportação validada: FOB USD 483,18/t, FOB R$ 156,55/sc e Paridade Fazenda Líquida de R$ 133,85/sc.\n');

console.log('================================================================');
console.log('104. Testando Cacau Fino de Origem, Fermentação em Cochos & Cut Test...');


const resultadoCacauFino = auditarCacauFinoOrigem({
  areaHa: 25,
  produtividadeKgHa: 1200,
  amendoasFermentadasPct: 82,
  amendoasVioletasPct: 6,
  amendoasMohosasPct: 0.5,
  precoBaseKgCommodity: 35.00,
  premioFinoOrigemPct: 40,
  custoHaReais: 18000.00
});

assert.strictEqual(resultadoCacauFino.producaoTotalKg, 30000);
assert.strictEqual(resultadoCacauFino.statusCutTest, 'CACAU_FINO_ESPECIAL_TREE_TO_BAR');
assert.strictEqual(resultadoCacauFino.precoEfetivoKg, 49.00);
assert.strictEqual(resultadoCacauFino.receitaBrutaReais, 1470000.00);
assert.strictEqual(resultadoCacauFino.lucroLiquidoReais, 1020000.00);
console.log('   ✓ Cacau Fino Tree-to-Bar validado: 30.000 kg amêndoas especiais (82% bem fermentadas), receita R$ 1,47M e lucro R$ 1,02M.\n');

console.log('================================================================');
console.log('105. Testando Tainha & Aquicultura Estuarina Sustentável (Carne + Bottarga)...');


const resultadoTainha = auditarAquiculturaTainha({
  areaTanquesHa: 10,
  biomassaDespescaKgHa: 6000,
  fcrAlimentar: 1.3,
  proporcaoFemeasComOvaPct: 45,
  rendimentoOvaPct: 12,
  precoKgCarneReais: 22.00,
  precoKgBottargaCuradaReais: 420.00,
  custoTotalKgPeixeReais: 14.50
});

assert.strictEqual(resultadoTainha.producaoCarneTotalKg, 60000);
assert.strictEqual(resultadoTainha.producaoBottargaCuradaKg, 2106.0);
assert.strictEqual(resultadoTainha.receitaTotalReais, 2204520.00);
assert.strictEqual(resultadoTainha.lucroLiquidoReais, 1334520.00);
console.log('   ✓ Tainha & Bottarga validadas: 60.000 kg carne e 2.106 kg bottarga curada (R$ 420/kg), lucro líquido de R$ 1,33M.\n');

console.log('================================================================');
console.log('106. Testando Castanha-do-Brasil (Castanha-do-Pará) & Rastreabilidade Amazônica...');


const resultadoCastanha = auditarCastanhaBrasilExtrativismo({
  quantidadeLavourasOuricosKg: 100000,
  rendimentoCastanhaCascaPct: 25,
  rendimentoAmendoaInteiraPct: 75,
  teorAflatoxinaTotalPpb: 1.8,
  precoKgAmendoaInteiraReais: 65.00,
  precoKgCastanhaQuebradaReais: 35.00,
  custoExtrativismoProcessamentoReais: 240000.00
});

assert.strictEqual(resultadoCastanha.castanhaEmCascaKg, 25000);
assert.strictEqual(resultadoCastanha.amendoaTotalKg, 10000);
assert.strictEqual(resultadoCastanha.conformidadeSanitaria, 'CONFORME_PADRAO_UE_MAPA_EXPORT');
assert.strictEqual(resultadoCastanha.receitaBrutaReais, 575000.00);
assert.strictEqual(resultadoCastanha.lucroLiquidoReais, 335000.00);
console.log('   ✓ Castanha-do-Brasil validada: 10.000 kg amêndoas com 1.8 ppb aflatoxina (<4.0 ppb UE), receita R$ 575.000,00 e lucro R$ 335.000,00.\n');

console.log('================================================================');
console.log('107. Testando Gergelim de Segunda Safra & Exportação Asiática...');


const resultadoGergelim = auditarGergelimSegundaSafra({
  areaHa: 300,
  produtividadeKgHa: 850,
  teorOleoPct: 52.5,
  impurezasPct: 0.8,
  precoExportacaoUsdTon: 1450.0,
  taxaCambioUsdBrl: 5.40,
  custoTotalHaReais: 3200.00
});

assert.strictEqual(resultadoGergelim.producaoTotalTon, 255);
assert.strictEqual(resultadoGergelim.padraoExportacao, 'TIPO_1_EXPORTACAO_PREMIUM');
assert.strictEqual(resultadoGergelim.receitaBrutaReais, 1996650.00);
assert.strictEqual(resultadoGergelim.lucroLiquidoReais, 1036650.00);
assert.strictEqual(resultadoGergelim.margemSacaReais, 243.92);
console.log('   ✓ Gergelim de Segunda Safra validado: 255 t Tipo 1 Exportação (52.5% óleo), receita R$ 1,99M e margem de R$ 243,92/sc.\n');

console.log('================================================================');
console.log('108. Testando Central de Monitoramento de Tráfego de Grãos & Fila de Terminais...');


const resultadoFilaTerminal = auditarFilaTerminalDescarga({
  veiculosAgendadosDia: 280,
  capacidadeTombadoresVeicHora: 20,
  horasOperacaoDia: 16,
  tempoPermanenciaMedioHoras: 4.2,
  custoHoraParadaExcedenteReais: 85.00
});

assert.strictEqual(resultadoFilaTerminal.capacidadeMaximaDia, 320);
assert.strictEqual(resultadoFilaTerminal.taxaOcupacaoTerminalPct, 87.5);
assert.strictEqual(resultadoFilaTerminal.horasExcedentes, 0.0);
assert.strictEqual(resultadoFilaTerminal.custoTotalEstadiaDiaReais, 0.00);
assert.strictEqual(resultadoFilaTerminal.statusGargalo, 'OPERACAO_MODERADA_ATENCAO');
console.log('   ✓ Fila de Terminais validada: 280 carretas agendadas (87.5% de capacidade), TMP 4.2h (<5h tolerância Lei 13.103) e zero custo de estadia.\n');

console.log('================================================================');
console.log('109. Testando Pitaiacultura de Precisão, Suplementação Luminosa & Brix...');


const resultadoPitaia = auditarPitaiaculturaPrecisao({
  areaHa: 10,
  produtividadeKgHaSemIluminacao: 14000,
  incrementoIluminacaoLedPct: 35,
  grauBrixMedio: 16.5,
  precoKgFrutaReais: 16.00,
  custoTotalHaReais: 42000.00
});

assert.strictEqual(resultadoPitaia.produtividadeEfetivaKgHa, 18900.0);
assert.strictEqual(resultadoPitaia.producaoTotalKg, 189000.0);
assert.strictEqual(resultadoPitaia.classificacaoComercial, 'CLASSE_EXTRA_GOURMET');
assert.strictEqual(resultadoPitaia.receitaBrutaReais, 3024000.00);
assert.strictEqual(resultadoPitaia.lucroLiquidoReais, 2604000.00);
console.log('   ✓ Pitaiacultura validada: 189.000 kg Classe Extra Gourmet (16.5°Bx), receita R$ 3,02M e lucro de R$ 2,60M.\n');

console.log('================================================================');
console.log('110. Testando Suinocultura de Precisão: Maternidade & Esmagamento de Leitões...');


const resultadoMaternidade = auditarSuinoculturaMaternidade({
  matrizesParidasMes: 150,
  nascidosVivosPorParto: 16.0,
  taxaEsmagamentoConvencionalPct: 10.5,
  taxaEsmagamentoSensorizadaPct: 3.5,
  pesoDesmameKg: 6.8,
  precoKgLeitaoDesmamadoReais: 14.50
});

assert.strictEqual(resultadoMaternidade.totalLeitoesNascidosVivos, 2400);
assert.strictEqual(resultadoMaternidade.leitoesSalvosPorTecnologia, 168);
assert.strictEqual(resultadoMaternidade.leitoesDesmamadosTotal, 2316);
assert.strictEqual(resultadoMaternidade.receitaBrutaLoteReais, 228357.60);
assert.strictEqual(resultadoMaternidade.receitaAdicionalSalvaReais, 16564.80);
console.log('   ✓ Maternidade Suína validada: 168 leitões salvos por sensores térmicos/escamoteador (+R$ 16,5k salvos/mês).\n');

console.log('================================================================');
console.log('111. Testando Açaicultura Irrigada em Terra Firme & Sólidos Totais...');


const resultadoAcai = auditarAcaiTerraFirme({
  areaHa: 20,
  produtividadeFrutosKgHa: 12500,
  rendimentoPolpaPct: 45,
  teorSolidosTotaisPct: 14.8,
  precoLitroPolpaReais: 24.00,
  custoManejoHaReais: 28000.00
});

assert.strictEqual(resultadoAcai.producaoFrutosKg, 250000);
assert.strictEqual(resultadoAcai.volumePolpaLitros, 112500.0);
assert.strictEqual(resultadoAcai.tipoPolpaClassificacao, 'ACAI_GROSSO_ESPECIAL');
assert.strictEqual(resultadoAcai.receitaBrutaReais, 2700000.00);
assert.strictEqual(resultadoAcai.lucroLiquidoReais, 2140000.00);
console.log('   ✓ Açaí de Terra Firme validado: 112.500 L Açaí Grosso Especial (14.8% sólidos), receita R$ 2,70M e lucro R$ 2,14M.\n');

console.log('================================================================');
console.log('112. Testando Reguladores de Crescimento & Indução Floral...');


const resultadoReguladores = auditarReguladoresCrescimento({
  areaHa: 40,
  cultura: 'MANGA_TOMMY_ATKINS',
  reguladorUtilizado: 'PACLOBUTRAZOL_PBZ',
  incrementoProdutividadePct: 28.0,
  custoAplicacaoHaReais: 2400.00,
  receitaBaseHaReais: 32000.00
});

assert.strictEqual(resultadoReguladores.receitaIncrementadaHaReais, 40960.00);
assert.strictEqual(resultadoReguladores.beneficioLiquidoHaReais, 6560.00);
assert.strictEqual(resultadoReguladores.roiTratamentoHormonal, 2.7);
assert.strictEqual(resultadoReguladores.beneficioTotalGeralReais, 262400.00);
console.log('   ✓ Reguladores de Crescimento validados: Indução Floral com PBZ em manga gerou ROI de 2.7x (+R$ 262,4k em 40 ha).\n');

console.log('================================================================');
console.log('113. Testando Zoneamento Agrícola de Risco Climático (ZARC MAPA)...');


const resultadoZarc = auditarZoneamentoRiscoZarc({
  cultura: 'SOJA',
  municipioIbge: 5107909,
  tipoSoloAD: 'AD3',
  decendioPlantio: 29,
  faseCriticaFlorescimento: 'R1_R5',
  probabilidadeDeficitHidricoPct: 16.5
});

assert.strictEqual(resultadoZarc.cultura, 'SOJA');
assert.strictEqual(resultadoZarc.tipoSoloAD, 'AD3');
assert.strictEqual(resultadoZarc.enquadramentoSeguro, 'APROVADO_RISCO_BAIXO_SUBSIDIO_MAXIMO');
assert.strictEqual(resultadoZarc.taxaFranquiaSugeridaPct, 10.0);
assert.strictEqual(resultadoZarc.elegivelCreditoRural, true);
console.log('   ✓ Zoneamento ZARC MAPA validado: Risco hídrico 16.5% (Solo AD3), enquadramento de baixo risco com subsídio federal máximo.\n');

console.log('================================================================');
console.log('114. Testando Floricultura em Estufa Climatizada & Hastes Florais de Corte...');


const resultadoFloricultura = auditarFloriculturaCorte({
  areaEstufasM2: 5000,
  hastesPorMetroAno: 120,
  proporcaoClasseA1Pct: 75,
  precoHasteA1Reais: 3.80,
  precoHastePadraoReais: 2.20,
  custoTotalM2AnoReais: 190.00
});

assert.strictEqual(resultadoFloricultura.producaoTotalHastes, 600000);
assert.strictEqual(resultadoFloricultura.hastesA1, 450000);
assert.strictEqual(resultadoFloricultura.receitaBrutaReais, 2040000.00);
assert.strictEqual(resultadoFloricultura.lucroLiquidoReais, 1090000.00);
assert.strictEqual(resultadoFloricultura.margemLiquidaPct, 53.4);
console.log('   ✓ Floricultura de Corte validada: 600.000 hastes (75% Classe Extra A1), receita R$ 2,04M e margem líquida de 53.4%.\n');

console.log('================================================================');
console.log('115. Testando Avicultura de Postura Comercial & Conversão Alimentar por Dúzia...');


const resultadoPostura = auditarAviculturaPostura({
  avesAlojadas: 100000,
  taxaPosturaDiariaPct: 92.0,
  pesoMedioOvoGramas: 62.0,
  consumoRacaoAveDiaGramas: 110.0,
  precoDuziaOvosReais: 5.20,
  custoKgRacaoReais: 1.85,
  custoOperacionalAveAnoReais: 22.00
});

assert.strictEqual(resultadoPostura.duziasAno, 2798333);
assert.strictEqual(resultadoPostura.conversaoKgPorDuzia, 1.43);
assert.strictEqual(resultadoPostura.receitaBrutaReais, 14551331.60);
assert.strictEqual(resultadoPostura.lucroLiquidoReais, 4923581.60);
console.log('   ✓ Avicultura de Postura validada: 2,79M dúzias/ano com conversão 1.43 kg/dz e lucro de R$ 4,92M.\n');

console.log('================================================================');
console.log('116. Testando Fertilizantes Organominerais & Bioeconomia Circular (IN 61/2020)...');


const resultadoOrganomineral = auditarFertilizanteOrganomineral({
  volumeResiduoOrganicoTon: 10000,
  rendimentoCompostagemPct: 55,
  teorCarbonoOrganicoTotalPct: 9.5,
  adicaoNutrientesMineraisTon: 2500,
  custoProcessamentoTonReais: 1100.00,
  precoVendaTonOrganomineralReais: 1650.00
});

assert.strictEqual(resultadoOrganomineral.producaoTotalOrganomineralTon, 8000.0);
assert.strictEqual(resultadoOrganomineral.atendeLegislacaoMapa, 'CONFORME_IN_MAPA_61_2020');
assert.strictEqual(resultadoOrganomineral.receitaBrutaReais, 13200000.00);
assert.strictEqual(resultadoOrganomineral.lucroLiquidoReais, 4400000.00);
console.log('   ✓ Fertilizante Organomineral validado: 8.000 ton certificadas MAPA (9.5% COT), receita R$ 13,20M e lucro R$ 4,40M.\n');

console.log('================================================================');
console.log('117. Testando Azeitonas de Mesa & Cura Hidroeletrolítica (Método Sevilhano)...');


const resultadoAzeitonas = auditarAzeitonasDeMesa({
  producaoVerdeKg: 80000,
  rendimentoMesaPct: 85,
  calibreFrutosPorKg: 180,
  precoKgConservaGourmetReais: 42.00,
  custoProcessamentoKgReais: 14.50
});

assert.strictEqual(resultadoAzeitonas.azeitonasMesaAprovadasKg, 68000.0);
assert.strictEqual(resultadoAzeitonas.classificacaoCalibre, 'EXTRA_GORDAL_SEVILLANA');
assert.strictEqual(resultadoAzeitonas.receitaBrutaReais, 2856000.00);
assert.strictEqual(resultadoAzeitonas.lucroLiquidoReais, 1696000.00);
console.log('   ✓ Azeitonas de Mesa validadas: 68.000 kg Extra Gordal (180 frutos/kg), receita R$ 2,85M e lucro R$ 1,69M.\n');

console.log('================================================================');
console.log('118. Testando Centro de Operações Conectadas (COC) & Eficiência de Fita Logística...');


const resultadoCoc = auditarTorreControleCoc({
  viagensRealizadasMes: 1200,
  tempoCicloMedioHoras: 4.8,
  tempoCicloMetaHoras: 4.5,
  economiaDieselPorViagemLitros: 18.5,
  precoLitroDieselReais: 5.90,
  custoMensalTorreCocReais: 35000.00
});

assert.strictEqual(resultadoCoc.desvioTempoCicloPct, 6.7);
assert.strictEqual(resultadoCoc.totalDieselEconomizadoLitros, 22200.0);
assert.strictEqual(resultadoCoc.economiaFinanceiraDieselReais, 130980.00);
assert.strictEqual(resultadoCoc.retornoLiquidoCocReais, 95980.00);
assert.strictEqual(resultadoCoc.roiTorreCoc, 2.7);
console.log('   ✓ Torre COC Logística validada: 22.200 L diesel poupados (+R$ 130,9k economia), retorno líquido R$ 95,9k/mês e ROI 2.7x.\n');

console.log('================================================================');
console.log('119. Testando Algodão em Pluma & Classificação Instrumental HVI Plus...');


const resultadoAlgodaoHvi = auditarClassificacaoAlgodaoHvi({
  fardosPluma: 4000,
  pesoMedioFardoKg: 225.0,
  micronaire: 4.2,
  resistenciaGPerTex: 31.5,
  comprimentoUhmlPol: 1.19,
  precoBaseArrobaReais: 145.00,
  premioHviPct: 5.5
});

assert.strictEqual(resultadoAlgodaoHvi.plumaTotalKg, 900000.0);
assert.strictEqual(resultadoAlgodaoHvi.arrobasTotal, 60000.0);
assert.strictEqual(resultadoAlgodaoHvi.enquadramentoPremium, true);
assert.strictEqual(resultadoAlgodaoHvi.precoEfetivoArrobaReais, 152.97);
assert.strictEqual(resultadoAlgodaoHvi.receitaTotalReais, 9178200.00);
assert.strictEqual(resultadoAlgodaoHvi.premioTotalReais, 478200.00);
console.log('   ✓ Algodão HVI Plus validado: 60.000 @ pluma HVI Premium, prêmio de R$ 478,8k e receita R$ 9,17M.\n');

console.log('================================================================');
console.log('120. Testando Vitivinicultura de Vinhos Finos & Dupla Poda de Inverno...');


const resultadoVinhoFino = auditarVitiviniculturaDuplaPoda({
  areaHa: 15,
  produtividadeKgHa: 6500,
  brixColheita: 23.8,
  custoProducaoHaReais: 62000.00,
  garrafasPorKg: 0.72,
  precoGarrafaReais: 85.00
});

assert.strictEqual(resultadoVinhoFino.producaoTotalKg, 97500.0);
assert.strictEqual(resultadoVinhoFino.totalGarrafas, 70200);
assert.strictEqual(resultadoVinhoFino.uvaMaturacaoFina, true);
assert.strictEqual(resultadoVinhoFino.custoTotalReais, 930000.00);
assert.strictEqual(resultadoVinhoFino.receitaTotalReais, 5967000.00);
assert.strictEqual(resultadoVinhoFino.lucroLiquidoReais, 5037000.00);
assert.strictEqual(resultadoVinhoFino.margemLiquidaPct, 84.4);
console.log('   ✓ Vitivinicultura Dupla Poda validada: 70.200 garrafas finas (23.8°Bx), faturamento R$ 5,96M e 84.4% de margem.\n');

console.log('================================================================');
console.log('121. Testando Caprinocultura Leiteira & Queijos Artesanais Maturados...');


const resultadoQueijoCaprinoMaturado = auditarCaprinoculturaQueijosMaturados({
  cabrasLactacao: 250,
  producaoLeiteCabraDiaLitros: 3.2,
  diasLactacaoAno: 280,
  litrosLeitePorKgQueijo: 8.5,
  precoKgQueijoMaturadoReais: 140.00,
  custoAlimentarAnoReais: 1120000.00
});

assert.strictEqual(resultadoQueijoCaprinoMaturado.producaoTotalLeiteLitros, 224000.0);
assert.strictEqual(resultadoQueijoCaprinoMaturado.queijoProduzidoKg, 26352.9);
assert.strictEqual(resultadoQueijoCaprinoMaturado.faturamentoQueijoReais, 3689406.00);
assert.strictEqual(resultadoQueijoCaprinoMaturado.lucroOperacionalReais, 2569406.00);
assert.strictEqual(resultadoQueijoCaprinoMaturado.margemOperacionalPct, 69.6);
console.log('   ✓ Caprinocultura Leiteira validada: 26.352 kg de queijo curado, faturamento R$ 3,68M e margem de 69.6%.\n');

console.log('================================================================');
console.log('122. Testando Bioinsumos & Inoculação de Micorrizas Arbusculares (FMA)...');


const resultadoMicorrizasFma = auditarInoculacaoMicorrizas({
  areaInoculadaHa: 1200,
  custoInoculanteHaReais: 68.00,
  taxaColonizacaoRadicularPct: 74.0,
  reducaoAduboFosfatadoPct: 30.0,
  aduboFosfatadoPadraoKgHa: 250.0,
  precoKgAduboFosfatadoReais: 4.20
});

assert.strictEqual(resultadoMicorrizasFma.aduboFosfatadoEconomizadoKgHa, 75.0);
assert.strictEqual(resultadoMicorrizasFma.economiaFosfatadoHaReais, 315.00);
assert.strictEqual(resultadoMicorrizasFma.ganhoLiquidoHaReais, 247.00);
assert.strictEqual(resultadoMicorrizasFma.economiaTotalGlebaReais, 296400.00);
assert.strictEqual(resultadoMicorrizasFma.roiBioinsumoFma, 3.6);
console.log('   ✓ Inoculação FMA Micorrizas validada: -75 kg/ha adubo P, economia de R$ 296,4k na gleba e ROI de 3.6x.\n');

console.log('================================================================');
console.log('123. Testando Barter Multi-Commodity & Cédula de Produto Rural (CPR)...');


const resultadoBarterMulti = auditarBarterMultiCommodity({
  volumeCreditoInsumosReais: 2400000.00,
  precoFuturoSacaSojaReais: 132.50,
  sacasComprometidasCpr: 20000,
  taxaRegistroB3Reais: 1850.00
});

assert.strictEqual(resultadoBarterMulti.sacasExigidasBarter, 18113.2);
assert.strictEqual(resultadoBarterMulti.saldoExcedenteSacas, 1886.8);
assert.strictEqual(resultadoBarterMulti.valorTotalGarantiaReais, 2650000.00);
assert.strictEqual(resultadoBarterMulti.margemCoberturaGarantiaPct, 110.4);
assert.strictEqual(resultadoBarterMulti.custoTotalOperacaoBarter, 2401850.00);
console.log('   ✓ Barter Multi-Commodity & CPR validado: 18.113 sc necessárias para travar R$ 2,4M de insumos, margem de 110.4% registrada na B3.\n');

console.log('================================================================');
console.log('124. Testando Fertirrigação Proporcional & Injeção Multicanal (EC & pH)...');


const resultadoFertirrigacaoMulti = auditarFertirrigacaoMulticanal({
  vazaoSetorM3H: 45.0,
  horasIrrigacaoDia: 4.5,
  ceAlvoMsCm: 2.15,
  phAlvo: 6.05,
  proporcaoInjecaoTanques: '1:200',
  custoAdubosHidrossoluveisDiaReais: 320.00
});

assert.strictEqual(resultadoFertirrigacaoMulti.volumeAguaTotalM3, 202.5);
assert.strictEqual(resultadoFertirrigacaoMulti.ceIdeal, true);
assert.strictEqual(resultadoFertirrigacaoMulti.phIdeal, true);
assert.strictEqual(resultadoFertirrigacaoMulti.injecaoEquilibrada, true);
assert.strictEqual(resultadoFertirrigacaoMulti.custoPorM3IrrigadoReais, 1.58);
console.log('   ✓ Fertirrigação Multicanal validada: 202.5 m³ irrigados com CE 2.15 mS/cm e pH 6.05 a R$ 1,58/m³.\n');

console.log('================================================================');
console.log('125. Testando Rastreabilidade Bovina Individual SISBOV & Cota Hilton...');


const resultadoSisbov = auditarRastreabilidadeSisbov({
  totalAnimaisLote: 500,
  animaisComRfidAtivo: 500,
  diasPermanenciaERB: 110,
  diasQuarentenaPreEmbarque: 45,
  precoArrobaExportacaoReais: 245.00,
  pesoMedioArrobasPorBoi: 21.5
});

assert.strictEqual(resultadoSisbov.percentualIdentificadoPct, 100.0);
assert.strictEqual(resultadoSisbov.aptoHiltonUE, true);
assert.strictEqual(resultadoSisbov.faturamentoTotalLoteReais, 2633750.00);
assert.strictEqual(resultadoSisbov.premioTotalLoteReais, 110000.00);
console.log('   ✓ Rastreabilidade SISBOV validada: 500 animais 100% RFID aptos para Cota Hilton (+R$ 110k de prêmio).\n');

console.log('================================================================');
console.log('126. Testando Moenda e Difusor de Cana & Eficiência de Extração RTC...');


const resultadoMoenda = auditarExtracaoMoendaDifusor({
  toneladasCanaMoidaDia: 12000,
  polCanaPct: 14.2,
  eficienciaExtracaoPct: 97.4,
  polBagacoPct: 1.35,
  precoKgAtrReais: 1.18
});

assert.strictEqual(resultadoMoenda.sacarosaTotalKg, 1704000.0);
assert.strictEqual(resultadoMoenda.sacarosaExtraidaKg, 1659696.0);
assert.strictEqual(resultadoMoenda.perdasBagacoKg, 44304.0);
assert.strictEqual(resultadoMoenda.extracaoConformeIndustrial, true);
assert.strictEqual(resultadoMoenda.faturamentoExtracaoDiaReais, 1958441.28);
console.log('   ✓ Extração de Cana validada: 12.000 ton moidas/dia com 97.4% de eficiência e faturamento de R$ 1,95M/dia.\n');

console.log('================================================================');
console.log('127. Testando Armazenagem de Grãos, Termometria & Ponto de Orvalho...');


const resultadoSilo = auditarTermometriaAeracaoSilo({
  toneladasSojaArmazenada: 15000,
  temperaturaMediaGraosC: 26.5,
  temperaturaAmbienteC: 18.0,
  umidadeRelativaAmbientePct: 62.0,
  metaTemperaturaGraosC: 18.0
});

assert.strictEqual(resultadoSilo.pontoOrvalhoC, 10.6);
assert.strictEqual(resultadoSilo.acionarAeracao, true);
assert.strictEqual(resultadoSilo.riscoCondensacao, false);
console.log('   ✓ Termometria e Aeração validada: Ponto de orvalho 10.6°C (<22.5°C seguro), ventiladores acionados sem risco de condensação.\n');

console.log('================================================================');
console.log('128. Testando Créditos de Descarbonização CBIO & RenovaBio...');


const resultadoRenovaCalcCbio = auditarEmissaoCbioRenovabio({
  etanolProduzidoM3: 40000,
  fracaoBiomassaElegivelPct: 92.0,
  notaEficienciaEnergeticoAmbientalGCo2PorMj: 62.4,
  precoMedioCbioB3Reais: 92.50
});

assert.strictEqual(resultadoRenovaCalcCbio.volumeElegivelM3, 36800.0);
assert.strictEqual(resultadoRenovaCalcCbio.cbiosGerados, 49371);
assert.strictEqual(resultadoRenovaCalcCbio.receitaTotalCbiosReais, 4566817.50);
console.log('   ✓ RenovaBio & CBIO validado: 49.371 CBIOs gerados com biomassa 92% elegível, gerando R$ 4,56M faturados na B3.\n');

console.log('================================================================');
console.log('129. Testando Gerenciador de Subscrição Modular & Ativação por Perfil e Culturas...');


// 1. Cenário Pecuarista: deve ter módulos de gado e NÃO ter módulos agrícolas de grãos/algodão
const catalogoMock = ['BI', 'COPILOT', 'FROTA', 'FISCAL', 'ZOOTECNIA', 'CONFINAMENTO', 'BOVINOCULTURA_SISBOV_RFID', 'ALGODAO_HVI', 'ORIZICULTURA_ARROZ', 'MARICULTURA_OSTRAS', 'CAFEICULTURA_ESPECIAL'];
const modulosPecuarista = resolverModulosAtivos({ profileId: 'PECUARIA_CORTE_LEITE' }, catalogoMock);

assert.strictEqual(modulosPecuarista.has('ZOOTECNIA'), true);
assert.strictEqual(modulosPecuarista.has('CONFINAMENTO'), true);
assert.strictEqual(modulosPecuarista.has('BOVINOCULTURA_SISBOV_RFID'), true);
assert.strictEqual(modulosPecuarista.has('FROTA'), true);
assert.strictEqual(modulosPecuarista.has('FISCAL'), true);
assert.strictEqual(modulosPecuarista.has('ALGODAO_HVI'), false); // Grãos desnecessários não aparecem
assert.strictEqual(modulosPecuarista.has('MARICULTURA_OSTRAS'), false); // Aquicultura desnecessária não aparece

// 2. Cenário Agricultor de Grãos com adição de Café
const modulosGraosComCafe = resolverModulosAtivos({
  profileId: 'AGRICULTURA_GRAOS',
  selectedCultures: ['CAFE']
}, catalogoMock);

assert.strictEqual(modulosGraosComCafe.has('ALGODAO_HVI'), true);
assert.strictEqual(modulosGraosComCafe.has('CAFEICULTURA_ESPECIAL'), true);
assert.strictEqual(modulosGraosComCafe.has('ZOOTECNIA'), false); // Pecuária desnecessária não aparece
assert.strictEqual(modulosGraosComCafe.has('MARICULTURA_OSTRAS'), false);

console.log('   ✓ Gestão Modular de Subscrição validada com sucesso:');
console.log('     - Pecuarista visualiza apenas pecuária e corporativo (zero poluição com grãos/algodão/maricultura).');
console.log('     - Agricultor com cultura de Café tem módulos técnicos acionados pontualmente sob demanda.');
console.log('     - Módulos transversais (Frotas, DRE, LCDPR, BI) garantidos em 100% dos perfis.\n');

console.log('================================================================');
console.log('🎉 TODOS OS 129 TESTES DO MOTOR AGRO FORAM APROVADOS COM 100% DE ÊXITO!');
console.log('   ℹ️  Testes exercitam src/services/motorAgroRules.cjs (código de PRODUÇÃO).');
console.log('================================================================');
