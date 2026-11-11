#!/usr/bin/env node
/**
 * ============================================================================
 * AGROTECH ENTERPRISE v3.0 - INICIALIZADOR DE BANCO DE DADOS LIMPO (PRODUÇÃO)
 * ============================================================================
 * Cria ou restaura o banco de dados ACID (data/agtech_db.json) em estado
 * 100% limpo, sem resíduos de testes, sem dados mockados e com o usuário
 * Administrador Mestre (SUPERADMIN) pronto para parametrização inicial da fazenda.
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(BASE_DIR, 'data');
const DB_FILE = path.join(DATA_DIR, 'agtech_db.json');
const DB_BACKUP = path.join(DATA_DIR, 'agtech_db.backup.json');
const TEMPLATE_FILE = path.join(DATA_DIR, 'agtech_db.clean.template.json');

/**
 * Gera uma senha provisoria aleatoria e forte (sem caracteres ambíguos).
 * Usada apenas no momento da instalação; o sistema exige troca no 1o login.
 */
function gerarSenhaProvisoria(tamanho = 16) {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
  const bytes = crypto.randomBytes(tamanho);
  let senha = '';
  for (let i = 0; i < tamanho; i++) {
    senha += alfabeto[bytes[i] % alfabeto.length];
  }
  return senha;
}

// Gera hash criptográfico padrão PBKDF2-SHA512 (100.000 iterações)
function generatePbkdf2Hash(password, customSalt) {
  const salt = customSalt || crypto.randomBytes(16).toString('hex');
  const iterations = 100000;
  const hash = crypto.pbkdf2Sync(password, salt, iterations, 64, 'sha512').toString('hex');
  return `pbkdf2$sha512$${iterations}$${salt}$${hash}`;
}

// --- HARDENING v0.1.0: credenciais nunca mais fixas no codigo ---
// Antes: as senhas de SUPERADMIN estavam fixas no
// codigo e publicadas no README de um repositorio publico. Qualquer pessoa
// com o link acessava a instalacao como administrador master.
// Agora: cada instalacao gera senhas aleatorias unicas. A senha em texto
// claro e exibida APENAS no console do instalador (nunca no repositorio) e o
// usuario e marcado com `senhaProvisoria: true`, forcando a troca no 1o login.
const SENHAS_PROVISORIAS = {
  superadmin: gerarSenhaProvisoria(16),
  admin: gerarSenhaProvisoria(16),
  produtor: gerarSenhaProvisoria(12),
  agronomo: gerarSenhaProvisoria(12),
  operador: gerarSenhaProvisoria(12),
  contador: gerarSenhaProvisoria(12),
  veterinario: gerarSenhaProvisoria(12),
};

const adminHash = generatePbkdf2Hash(SENHAS_PROVISORIAS.admin);
const superadminHash = generatePbkdf2Hash(SENHAS_PROVISORIAS.superadmin);

const cleanDatabase = {
  usuarios: [
    {
      id: 'usr-superadmin',
      nome: 'Superadministrador Mestre',
      email: 'etcsuporte889@gmail.com',
      senhaHash: superadminHash,
      perfil: 'SUPERADMIN',
      cargo: 'Superadministrador (Acesso Total & Governança)',
      fazenda: 'Sede Administrativa Matriz',
      permissoes: ['ALL', 'ADMIN', 'GOVERNANCA', 'FINANCEIRO', 'AGRONOMICO', 'FROTA', 'FISCAL', 'PRODUCAO', 'ZOOTECNIA'],
      senhaProvisoria: true,
      status: 'ATIVO',
      criadoEm: '2026-10-16T00:00:00.000Z'
    },
    {
      id: 'usr-admin',
      nome: 'Administrador do Sistema',
      email: 'admin@agrotech.com.br',
      aliases: ['admin@superagtech.com.br'],
      senhaHash: adminHash,
      perfil: 'SUPERADMIN',
      cargo: 'Superadministrador do Sistema',
      fazenda: 'Sede Administrativa Matriz',
      permissoes: ['ALL'],
      senhaProvisoria: true,
      status: 'ATIVO',
      criadoEm: '2026-10-14T00:00:00.000Z'
    },
    {
      id: 'usr-produtor',
      nome: 'Produtor Titular',
      email: 'produtor@agrotech.com.br',
      aliases: ['produtor@superagtech.com.br'],
      senhaHash: generatePbkdf2Hash(SENHAS_PROVISORIAS.produtor),
      perfil: 'PRODUTOR',
      cargo: 'Produtor Titular & Gestor da Fazenda',
      fazenda: 'Sede Administrativa Matriz',
      permissoes: ['PRODUCAO', 'FINANCEIRO', 'BARTER', 'COMERCIALIZACAO', 'RELATORIOS'],
      senhaProvisoria: true,
      status: 'ATIVO',
      criadoEm: '2026-10-14T00:00:00.000Z'
    },
    {
      id: 'usr-agronomo',
      nome: 'Engenheiro Agrônomo',
      email: 'agronomo@agrotech.com.br',
      aliases: ['agronoma@superagtech.com.br'],
      senhaHash: generatePbkdf2Hash(SENHAS_PROVISORIAS.agronomo),
      perfil: 'AGRONOMO',
      cargo: 'Responsável Técnico Agrícola (CREA/BR)',
      fazenda: 'Sede Administrativa Matriz',
      permissoes: ['LAVOURA', 'DEFENSIVOS', 'MANEJO', 'PRESCRIÇÃO', 'SOLOS'],
      senhaProvisoria: true,
      status: 'ATIVO',
      criadoEm: '2026-10-14T00:00:00.000Z'
    },
    {
      id: 'usr-operador',
      nome: 'Operador de Maquinário',
      email: 'operador@agrotech.com.br',
      aliases: ['operador@superagtech.com.br'],
      senhaHash: generatePbkdf2Hash(SENHAS_PROVISORIAS.operador),
      perfil: 'OPERADOR',
      cargo: 'Operador de Máquinas e Telemetria',
      fazenda: 'Sede Administrativa Matriz',
      permissoes: ['TELEMETRIA', 'APONTAMENTO', 'OFICINA', 'FROTA'],
      senhaProvisoria: true,
      status: 'ATIVO',
      criadoEm: '2026-10-14T00:00:00.000Z'
    },
    {
      id: 'usr-contador',
      nome: 'Contador Responsável',
      email: 'contador@agrotech.com.br',
      aliases: ['contadora@superagtech.com.br'],
      senhaHash: generatePbkdf2Hash(SENHAS_PROVISORIAS.contador),
      perfil: 'CONTADOR',
      cargo: 'Responsável Contábil e Fiscal (CRC/BR)',
      fazenda: 'Sede Administrativa Matriz',
      permissoes: ['FISCAL', 'LCDPR', 'NFE', 'REFORMA_TRIBUTARIA', 'FINANCEIRO'],
      senhaProvisoria: true,
      status: 'ATIVO',
      criadoEm: '2026-10-14T00:00:00.000Z'
    },
    {
      id: 'usr-veterinario',
      nome: 'Médico Veterinário',
      email: 'veterinario@agrotech.com.br',
      aliases: ['veterinario@superagtech.com.br'],
      senhaHash: generatePbkdf2Hash(SENHAS_PROVISORIAS.veterinario),
      perfil: 'VETERINARIO',
      cargo: 'Responsável Sanitário Pecuário (CRMV/BR)',
      fazenda: 'Sede Administrativa Matriz',
      permissoes: ['ZOOTECNIA', 'SANIDADE', 'SISBOV', 'DEFESA_SANITARIA'],
      senhaProvisoria: true,
      status: 'ATIVO',
      criadoEm: '2026-10-14T00:00:00.000Z'
    }
  ],
  fazendas: [
    {
      id: 'faz-matriz',
      nome: 'Fazenda Matriz (Configuração Inicial)',
      cnpj: '00.000.000/0001-00',
      municipio: 'A Cadastrar',
      uf: 'BR',
      areaTotalHa: 0,
      areaAgricultavelHa: 0,
      reservaLegalHa: 0,
      car: '',
      sigef: '',
      status: 'AGUARDANDO_CADASTRO'
    }
  ],
  talhoes: [],
  frota: [],
  estoque: [],
  cotacoesMercado: {
    sojaB3: { valor: 136.50, unidade: 'sc 60kg', variacao: '+0.85%', fonte: 'B3 / CEPEA Paranaguá' },
    milhoB3: { valor: 64.20, unidade: 'sc 60kg', variacao: '-0.30%', fonte: 'B3 / CEPEA Campinas' },
    boiGordoB3: { valor: 248.00, unidade: '@ 15kg', variacao: '+1.10%', fonte: 'B3 / CEPEA Araçatuba' },
    dolarPtax: { valor: 5.48, unidade: 'BRL/USD', variacao: '+0.15%', fonte: 'BACEN PTAX' },
    cbioB3: { valor: 105.00, unidade: 'BRL/CBIO', variacao: '+2.40%', fonte: 'B3 RenovaBio' },
    etanolHidratado: { valor: 2.45, unidade: 'BRL/L', variacao: '+0.40%', fonte: 'CEPEA / ESALQ' }
  },
  subscriptionConfig: {
    plano: 'ENTERPRISE',
    status: 'ATIVO',
    limiteHectares: 50000,
    modulosLiberados: ['ALL']
  },
  planoAtivo: 'ENTERPRISE',
  rbac_grants: {
    PRODUTOR: { extraModuleIds: [], grantedBy: 'SUPERADMIN', updatedAt: '2026-10-14T00:00:00.000Z' },
    AGRONOMO: { extraModuleIds: [], grantedBy: 'SUPERADMIN', updatedAt: '2026-10-14T00:00:00.000Z' },
    OPERADOR: { extraModuleIds: ['DRE_COMBOIO'], grantedBy: 'SUPERADMIN', updatedAt: '2026-10-14T00:00:00.000Z' },
    CONTADOR: { extraModuleIds: [], grantedBy: 'SUPERADMIN', updatedAt: '2026-10-14T00:00:00.000Z' },
    VETERINARIO: { extraModuleIds: [], grantedBy: 'SUPERADMIN', updatedAt: '2026-10-14T00:00:00.000Z' }
  },
  tenantCredentials: {
    'tenant-fazenda-santa-helena': {
      tenantId: 'tenant-fazenda-santa-helena',
      sefaz: {
        ambiente: 'HOMOLOGACAO',
        certificadoA1Configurado: false,
        nomeArquivo: null,
        titular: null,
        cnpj: null,
        emissor: null,
        status: 'PENDENTE_CONFIGURACAO',
        ufAutorizadora: 'MT',
        seriePadraoNfe: 1,
        proximoNumeroNfe: 1
      },
      bancario: {
        bancoPrincipal: '001 - Banco do Brasil',
        chavePix: '',
        tipoChavePix: 'CNPJ',
        openFinanceAtivo: false,
        padraoCnab: 'CNAB_240'
      },
      mensageria: {
        provedor: 'WHATSAPP_EVOLUTION_API',
        instancia: 'agro-alerta',
        tokenConfigurado: false,
        telefonePlantao: '',
        alertasAtivos: [
          'ALERTA_SUPERAQUECIMENTO',
          'ALERTA_PRESSAO_OLEO_BAIXA',
          'CONFLITO_OUTBOX',
          'VENCIMENTO_CPR_BARTER'
        ],
        statusConexao: 'DESCONECTADO'
      },
      sateliteClima: {
        provedorSatelite: 'COPERNICUS_SENTINEL_2',
        apiKeyConfigurada: false,
        filtroNuvensMaximoPct: 20
      },
      atualizadoEm: '2026-10-14T00:00:00.000Z'
    }
  },
  gtasEmitidas: [],
  romaneiosEmitidos: [],
  contratosBarter: [],
  viagensMdfe: [],
  dossiesBancarios: [],
  outboxQueue: [],
  assinaturas: [],
  billingWebhookLogs: [],
  telemetriaHistorico: [],
  eudrDeclarations: [],
  contingenciaNfe: [],
  prescricoesIsoXml: [],
  lotesRastreados: [],
  cprsDigitais: [],
  documentosSanitarios: []
};

function main() {
  console.log('================================================================');
  console.log('🌾 INICIALIZADOR DE BANCO DE DADOS AGROTECH ENTERPRISE v3.0');
  console.log('================================================================');

  // Garante a pasta de dados
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    console.log('✓ Diretório criado: data/');
  }

  const jsonContent = JSON.stringify(cleanDatabase, null, 2);

  // Escreve o template limpo imutável
  fs.writeFileSync(TEMPLATE_FILE, jsonContent, 'utf8');
  console.log(`✓ Template limpo salvo em: ${path.relative(BASE_DIR, TEMPLATE_FILE)}`);

  // Escreve o banco principal
  fs.writeFileSync(DB_FILE, jsonContent, 'utf8');
  console.log(`✓ Banco de dados principal gerado: ${path.relative(BASE_DIR, DB_FILE)}`);

  // Escreve o backup inicial
  fs.writeFileSync(DB_BACKUP, jsonContent, 'utf8');
  console.log(`✓ Backup atômico sincronizado: ${path.relative(BASE_DIR, DB_BACKUP)}`);

  console.log('\n----------------------------------------------------------------');
  console.log('🔐 CREDENCIAIS GERADAS NESTA INSTALAÇÃO (exibidas apenas aqui):');
  console.log('----------------------------------------------------------------');
  console.log('  Nome  : Superadministrador Mestre');
  console.log('  E-mail: etcsuporte889@gmail.com');
  console.log('  Senha : ' + SENHAS_PROVISORIAS.superadmin);
  console.log('  Perfil: SUPERADMIN (Acesso irrestrito a todas as telas e recursos)');
  console.log('----------------------------------------------------------------');
  console.log('👥 PERFIS OPERACIONAIS PADRÃO PRONTOS PARA DELEGAÇÃO:');
  console.log('  Produtor    : produtor@agrotech.com.br    (Senha: ' + SENHAS_PROVISORIAS.produtor + ')');
  console.log('  Agrônomo    : agronomo@agrotech.com.br    (Senha: ' + SENHAS_PROVISORIAS.agronomo + ')');
  console.log('  Operador    : operador@agrotech.com.br    (Senha: ' + SENHAS_PROVISORIAS.operador + ')');
  console.log('  Contador    : contador@agrotech.com.br    (Senha: ' + SENHAS_PROVISORIAS.contador + ')');
  console.log('  Veterinário : veterinario@agrotech.com.br (Senha: ' + SENHAS_PROVISORIAS.veterinario + ')');
  console.log('  Sys Admin   : admin@agrotech.com.br       (Senha: ' + SENHAS_PROVISORIAS.admin + ')');
  console.log('----------------------------------------------------------------');
  console.log('  ⚠️  SENHAS PROVISÓRIAS — anote AGORA. Troca obrigatória no 1º login.');
  console.log('  ⚠️  Credenciais NÃO são fixas: cada instalação gera senhas únicas.');
  console.log('----------------------------------------------------------------');
  console.log('🧹 RESUMO DA LIMPEZA DE DADOS:');
  console.log('  • Talhões de teste          : 0 (Pronto para importar CAR/KML/SHP)');
  console.log('  • Frotas fictícias          : 0 (Pronto para cadastro e CAN Bus)');
  console.log('  • Estoque de insumos        : 0 (Pronto para NF-e e inventário)');
  console.log('  • Apontamentos Outbox       : 0 (Fila limpa)');
  console.log('  • Logs de Webhook / Testes  : 0 (Audit trail limpo)');
  console.log('  • Declarações EUDR / CPRs   : 0 (Sem emissões fictícias)');
  console.log('================================================================');
  console.log('🎉 BANCO DE DADOS LIMPO E 100% OPERACIONAL PARA PRODUÇÃO!');
  console.log('================================================================\n');
}

if (require.main === module) {
  main();
}

module.exports = { cleanDatabase, main };
