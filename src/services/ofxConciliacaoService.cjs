/**
 * @file ofxConciliacaoService.cjs
 * @description Módulo de Conciliação Bancária OFX & Integração Automática com LCDPR SPED
 * Padrão Bancário: Open Financial Exchange (OFX 1.02 / 2.0 / 2.2)
 * Compatibilidade: Banco do Brasil (001), Sicredi (748), Sicoob (756), Bradesco (237), Santander (033), Itaú (341)
 */

// Mapeamento semântico de palavras-chave do agronegócio para o Plano de Contas Oficial do LCDPR (Receita Federal)
const REGRAS_CATEGORIZACAO_AGRO = [
  {
    categoria: 'RECEITA_VENDA_COMMODITIES',
    contaLcdpr: '1.01.01',
    tipoOperacaoLcdpr: 1, // 1 - Receita da Atividade Rural
    palavrasChave: ['SOJA', 'MILHO', 'ALGODAO', 'BOVINOS', 'CARGILL', 'BUNGE', 'AMAGGI', 'COAMO', 'LDC', 'COFCO', 'VENDA GRAOS', 'CRA', 'CPR FINANCEIRA']
  },
  {
    categoria: 'FERTILIZANTES_E_CORRETIVOS',
    contaLcdpr: '3.01.02',
    tipoOperacaoLcdpr: 2, // 2 - Despesa da Atividade Rural
    palavrasChave: ['FERTILIZANTE', 'ADUBO', 'YARA', 'MOSAIC', 'CALCARIO', 'GESSO', 'UREIA', 'MAP', 'KCL', 'NUTRICAO FOLIAR']
  },
  {
    categoria: 'DEFENSIVOS_AGRICOLAS',
    contaLcdpr: '3.01.03',
    tipoOperacaoLcdpr: 2,
    palavrasChave: ['DEFENSIVO', 'HERBICIDA', 'FUNGICIDA', 'INSETICIDA', 'SYNGENTA', 'BAYER', 'BASF', 'CORTEVA', 'IHARA', 'GLIFOSATO', 'PULVERIZACAO']
  },
  {
    categoria: 'SEMENTES_E_MUDAS',
    contaLcdpr: '3.01.04',
    tipoOperacaoLcdpr: 2,
    palavrasChave: ['SEMENTE', 'MONSANTO', 'PIONEER', 'DONMARIO', 'BRASMAX', 'TSI', 'MUDAS', 'EMBRAPA']
  },
  {
    categoria: 'COMBUSTIVEL_E_LUBRIFICANTES',
    contaLcdpr: '3.01.01',
    tipoOperacaoLcdpr: 2,
    palavrasChave: ['DIESEL', 'COMBUSTIVEL', 'PETROBRAS', 'IPIRANGA', 'RAIZEN', 'VIBRA', 'LUBRIFICANTE', 'ARLA 32', 'COMBOIO', 'POSTO']
  },
  {
    categoria: 'PECAS_E_MANUTENCAO_MAQUINARIO',
    contaLcdpr: '3.01.06',
    tipoOperacaoLcdpr: 2,
    palavrasChave: ['JOHN DEERE', 'CASE IH', 'NEW HOLLAND', 'AGCO', 'VALTRA', 'JACTO', 'PECAS', 'RETIFICA', 'OFICINA', 'MANGUEIRA', 'PNEU', 'FILTRO']
  },
  {
    categoria: 'FOLHA_PAGAMENTO_E_ENCARGOS',
    contaLcdpr: '3.01.05',
    tipoOperacaoLcdpr: 2,
    palavrasChave: ['SALARIO', 'FOLHA', 'GPS', 'FGTS', 'PAGTO FUNC', 'PRO-LABORE', 'RESCISAO', 'DIARIA', 'SENAR', 'FUNRURAL']
  },
  {
    categoria: 'SERVICOS_TERCEIROS_FRETE',
    contaLcdpr: '3.01.07',
    tipoOperacaoLcdpr: 2,
    palavrasChave: ['FRETE', 'TRANSPORTADORA', 'TRANS', 'COLHEITA TERCEIROS', 'PULVERIZACAO AEREA', 'DRONE', 'LOCACAO']
  },
  {
    categoria: 'AMORTIZACAO_FINANCIAMENTO_PLANO_SAFRA',
    contaLcdpr: '3.02.01',
    tipoOperacaoLcdpr: 2,
    palavrasChave: ['PARCELA', 'FINAME', 'PRONAMP', 'MODERFROTA', 'PROIRRIGA', 'CUSTEIO', 'JUROS BANCARIOS', 'IOF', 'TARIFA']
  }
];

/**
 * Faz o parsing inteligente de string OFX (tanto SGML quanto XML tag-based)
 */
function parseOfxContent(ofxString) {
  if (!ofxString || typeof ofxString !== 'string') {
    throw new Error('Conteúdo OFX inválido ou vazio');
  }

  if (Buffer.byteLength(ofxString, 'utf8') > 256 * 1024) throw new Error('Conteúdo OFX excede o limite de 256 KiB.');

  // Identificação do banco
  let bancoCodigo = '';
  let bancoNome = 'Banco não identificado';
  const bankIdMatch = ofxString.match(/<BANKID>([^<\r\n]+)/i);
  if (bankIdMatch) {
    bancoCodigo = bankIdMatch[1].trim();
    if (bancoCodigo === '001') bancoNome = 'Banco do Brasil S.A.';
    else if (bancoCodigo === '748') bancoNome = 'Banco Cooperativo Sicredi S.A.';
    else if (bancoCodigo === '756') bancoNome = 'Banco Cooperativo Sicoob S.A.';
    else if (bancoCodigo === '237') bancoNome = 'Banco Bradesco S.A.';
    else if (bancoCodigo === '033') bancoNome = 'Banco Santander Brasil S.A.';
    else if (bancoCodigo === '341') bancoNome = 'Itaú Unibanco S.A.';
  }

  // Identificação da conta
  let contaCorrente = 'Não informada';
  const acctIdMatch = ofxString.match(/<ACCTID>([^<\r\n]+)/i);
  if (acctIdMatch) contaCorrente = acctIdMatch[1].trim();

  // Extração das transações <STMTTRN>
  const transacoes = [];
  const idsEncontrados = new Set();
  const aberturas = (ofxString.match(/<STMTTRN>/gi) || []).length;
  const fechamentos = (ofxString.match(/<\/STMTTRN>/gi) || []).length;
  if (aberturas > 1000) throw new Error('Extrato excede o limite de 1000 transações.');
  if (aberturas !== fechamentos) throw new Error('Bloco de transação OFX incompleto.');
  const stmtTrnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
  let match;

  while ((match = stmtTrnRegex.exec(ofxString)) !== null) {
    const bloco = match[1];
    if (/<STMTTRN>/i.test(bloco)) throw new Error('Bloco de transação OFX aninhado ou incompleto.');

    const trnType = (bloco.match(/<TRNTYPE>([^<\r\n]+)/i) || [])[1] || 'OTHER';
    const dtPostedRaw = ((bloco.match(/<DTPOSTED>([^<\r\n]+)/i) || [])[1] || '').trim();
    const trnAmtRaw = ((bloco.match(/<TRNAMT>([^<\r\n]+)/i) || [])[1] || '').trim();
    const fitId = ((bloco.match(/<FITID>([^<\r\n]+)/i) || [])[1] || '').trim();
    const memo = ((bloco.match(/<MEMO>([^<\r\n]+)/i) || (bloco.match(/<NAME>([^<\r\n]+)/i)) || [])[1] || 'TRANSACAO BANCARIA').trim();
    const indice = transacoes.length + 1;
    if (!fitId || idsEncontrados.has(fitId)) throw new Error(`Transação ${indice}: FITID ausente ou duplicado.`);
    idsEncontrados.add(fitId);
    // A data OFX começa por AAAAMMDD, com horário e fuso opcionais.
    if (!/^\d{8}(?:\d{2}(?:\d{2}(?:\d{2})?)?)?(?:\.\d{1,3})?(?:\[[^\]\r\n]+\])?$/.test(dtPostedRaw)) {
      throw new Error(`Transação ${indice}: data OFX inválida.`);
    }
    const dataFormatada = `${dtPostedRaw.slice(0, 4)}-${dtPostedRaw.slice(4, 6)}-${dtPostedRaw.slice(6, 8)}`;
    const data = new Date(`${dataFormatada}T00:00:00.000Z`);
    if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== dataFormatada) {
      throw new Error(`Transação ${indice}: data OFX inválida.`);
    }
    // Exige valor decimal completo com no máximo centavos; não aceita parse parcial.
    if (!/^[+-]?\d+(?:[.,]\d{1,2})?$/.test(trnAmtRaw)) throw new Error(`Transação ${indice}: valor OFX inválido.`);
    const valor = Number(trnAmtRaw.replace(',', '.'));
    if (!Number.isFinite(valor) || !Number.isSafeInteger(Math.round(valor * 100))) throw new Error(`Transação ${indice}: valor OFX fora do intervalo suportado.`);

    // Categorização automática
    const memoUpper = memo.toUpperCase();
    let categoriaEncontrada = valor >= 0 ? 'OUTRAS_RECEITAS_OPERACIONAIS' : 'OUTRAS_DESPESAS_OPERACIONAIS';
    let contaLcdpr = valor >= 0 ? '1.01.99' : '3.01.99';
    let tipoOperacaoLcdpr = valor >= 0 ? 1 : 2;

    for (const regra of REGRAS_CATEGORIZACAO_AGRO) {
      if (regra.tipoOperacaoLcdpr === (valor >= 0 ? 1 : 2) && regra.palavrasChave.some(kw => memoUpper.includes(kw))) {
        categoriaEncontrada = regra.categoria;
        contaLcdpr = regra.contaLcdpr;
        tipoOperacaoLcdpr = regra.tipoOperacaoLcdpr;
        break;
      }
    }

    transacoes.push({
      fitId: fitId.trim(),
      tipo: trnType.trim(),
      data: dataFormatada,
      historicoOriginal: memo.trim(),
      valorBrl: valor,
      natureza: valor >= 0 ? 'CREDITO_RECEITA' : 'DEBITO_DESPESA',
      classificacaoAutomatica: {
        categoria: categoriaEncontrada,
        contaLcdpr,
        tipoOperacaoLcdpr,
        confiancaPct: null
      }
    });
  }

  if (transacoes.length !== aberturas) throw new Error('Bloco de transação OFX incompleto.');

  // Totalizadores
  const receitasCentavos = transacoes.filter(t => t.valorBrl > 0).reduce((acc, t) => acc + Math.round(t.valorBrl * 100), 0);
  const despesasCentavos = transacoes.filter(t => t.valorBrl < 0).reduce((acc, t) => acc + Math.round(Math.abs(t.valorBrl) * 100), 0);
  if (!Number.isSafeInteger(receitasCentavos) || !Number.isSafeInteger(despesasCentavos)) throw new Error('Total do extrato fora do intervalo suportado.');
  const totalReceitas = receitasCentavos / 100;
  const totalDespesas = despesasCentavos / 100;
  const saldoLiquidoPeriodo = (receitasCentavos - despesasCentavos) / 100;

  return {
    cabecalho: {
      bancoCodigo,
      bancoNome,
      contaCorrente,
      totalTransacoes: transacoes.length,
      timestampImportacao: new Date().toISOString()
    },
    resumoFinanceiro: {
      totalReceitasBrl: Math.round(totalReceitas * 100) / 100,
      totalDespesasBrl: Math.round(totalDespesas * 100) / 100,
      saldoLiquidoBrl: Math.round(saldoLiquidoPeriodo * 100) / 100
    },
    transacoes
  };
}

/** Gera apenas sugestões Q100; não persiste nem valida conformidade fiscal. */
function gerarLancamentosLcdprQ100(transacoesConciliadas, matriculaImovel, cnpjCpfTitular) {
  if (!Array.isArray(transacoesConciliadas) || transacoesConciliadas.length === 0) {
    throw new Error('Informe uma lista não vazia de transações.');
  }
  if (transacoesConciliadas.length > 1000) throw new Error('Lista excede o limite de 1000 transações.');
  if (typeof matriculaImovel !== 'string' || !matriculaImovel.trim()) throw new Error('Informe o código do imóvel.');
  if (typeof cnpjCpfTitular !== 'string' || !/^(?:\d{11}|\d{14})$/.test(cnpjCpfTitular.replaceAll('.', '').replaceAll('/', '').replaceAll('-', ''))) {
    throw new Error('Informe CPF ou CNPJ com 11 ou 14 dígitos.');
  }
  const documentos = new Set();
  let saldoCentavos = 0;
  return transacoesConciliadas.map((t, idx) => {
    const indice = idx + 1;
    if (!t || typeof t !== 'object' || typeof t.data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.data)) {
      throw new Error(`Transação ${indice}: data inválida.`);
    }
    const data = new Date(`${t.data}T00:00:00.000Z`);
    if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== t.data) throw new Error(`Transação ${indice}: data inválida.`);
    if (typeof t.fitId !== 'string' || !t.fitId.trim() || typeof t.historicoOriginal !== 'string' || !t.historicoOriginal.trim()) {
      throw new Error(`Transação ${indice}: identificador ou histórico inválido.`);
    }
    const documento = t.fitId.trim().substring(0, 15);
    if (documentos.has(documento)) throw new Error(`Transação ${indice}: identificador duplicado ou colidente após truncamento.`);
    documentos.add(documento);
    if (typeof t.valorBrl !== 'number' || !Number.isFinite(t.valorBrl)) throw new Error(`Transação ${indice}: valor inválido.`);
    const centavosBrutos = t.valorBrl * 100;
    const centavos = Math.round(centavosBrutos);
    if (!/^-?\d+(?:\.\d{1,2})?$/.test(String(t.valorBrl)) || !Number.isSafeInteger(centavos)) throw new Error(`Transação ${indice}: valor fora do intervalo ou com precisão inválida.`);
    const classificacao = t.classificacaoAutomatica;
    if (!classificacao || typeof classificacao.contaLcdpr !== 'string' || !classificacao.contaLcdpr.trim() ||
        classificacao.tipoOperacaoLcdpr !== (centavos >= 0 ? 1 : 2)) {
      throw new Error(`Transação ${indice}: classificação incompatível com o valor.`);
    }
    saldoCentavos += centavos;
    if (!Number.isSafeInteger(saldoCentavos)) throw new Error(`Transação ${indice}: saldo fora do intervalo suportado.`);
    return {
      registro: 'Q100',
      numLinha: indice,
      data: t.data.replace(/-/g, ''),
      codigoImovel: matriculaImovel.trim(),
      codigoConta: classificacao.contaLcdpr.trim(),
      numeroDocumento: documento,
      tipoDocumento: 3,
      historico: t.historicoOriginal.trim().substring(0, 50),
      cnpjCpfParticipante: cnpjCpfTitular,
      tipoLancamento: classificacao.tipoOperacaoLcdpr,
      valorEntrada: centavos > 0 ? centavos / 100 : 0,
      valorSaida: centavos < 0 ? Math.abs(centavos) / 100 : 0,
      saldoFinalAcumulado: saldoCentavos / 100,
      statusIntegracao: 'PREVIA_NAO_INTEGRADA'
    };
  });
}

module.exports = {
  REGRAS_CATEGORIZACAO_AGRO,
  parseOfxContent,
  gerarLancamentosLcdprQ100
};
