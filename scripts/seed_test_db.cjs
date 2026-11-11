#!/usr/bin/env node
/**
 * ============================================================================
 * AGROTECH ENTERPRISE - SEED DE BANCO PARA TESTES
 * ============================================================================
 * Cria `data/agtech_db.json` a partir de `data/agtech_db.clean.template.json`
 * com credenciais DETERMINÍSTICAS DE TESTE, para que a suite E2E rode em
 * qualquer máquina (inclusive em CI, onde o banco real não é versionado).
 *
 * POR QUE EXISTE:
 *   Na v0.1.0 o banco local (`data/agtech_db.json`) saiu do versionamento por
 *   decisão de segurança (nunca versionar dados de tenant). Com isso, um
 *   checkout limpo ficou sem os usuários seed e 2 suites E2E passaram a
 *   falhar no CI: `test_security_auth_hardening_e2e` (login) e
 *   `test_rbac_governance` (tabela rbac_grants).
 *
 *   Este script resolve sem reintroduzir risco: as credenciais abaixo sao
 *   EXCLUSIVAS de ambiente de teste, nunca valem em producao (a producao
 *   usa senhas aleatorias geradas por `init_clean_db.cjs`), e o arquivo
 *   gerado continua fora do Git.
 *
 * USO:
 *   node scripts/seed_test_db.cjs
 * ============================================================================
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(BASE_DIR, 'data');
const TEMPLATE_FILE = path.join(DATA_DIR, 'agtech_db.clean.template.json');
const DB_FILE = path.join(DATA_DIR, 'agtech_db.json');

// Credenciais EXCLUSIVAS DE TESTE. Nao valem em producao.
const TEST_PASSWORD = 'AgroTechTeste2026!';

function generatePbkdf2Hash(password, salt) {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const iterations = 100000;
  const hash = crypto.pbkdf2Sync(password, useSalt, iterations, 64, 'sha512').toString('hex');
  return `pbkdf2$sha512$${iterations}$${useSalt}$${hash}`;
}

function main() {
  if (!fs.existsSync(TEMPLATE_FILE)) {
    console.error(`[ERRO] Template nao encontrado: ${TEMPLATE_FILE}`);
    console.error('[ERRO] O repositorio esta incompleto. Reclone o projeto.');
    process.exit(1);
  }

  const db = JSON.parse(fs.readFileSync(TEMPLATE_FILE, 'utf8'));

  // Garante que as colecoes existam, mesmo que o template evolveda.
  const colecoes = [
    'usuarios', 'fazendas', 'talhoes', 'frota', 'estoque', 'gtasEmitidas',
    'romaneiosEmitidos', 'contratosBarter', 'viagensMdfe', 'dossiesBancarios',
    'outboxQueue', 'assinaturas', 'billingWebhookLogs', 'telemetriaHistorico',
    'eudrDeclarations', 'contingenciaNfe', 'prescricoesIsoXml', 'lotesRastreados',
    'cprsDigitais', 'documentosSanitarios',
  ];
  for (const chave of colecoes) {
    if (!Array.isArray(db[chave])) db[chave] = [];
  }
  if (!db.rbac_grants || typeof db.rbac_grants !== 'object') db.rbac_grants = {};
  if (!db.cotacoesMercado || typeof db.cotacoesMercado !== 'object') db.cotacoesMercado = {};
  if (!db.tenantCredentials || typeof db.tenantCredentials !== 'object') db.tenantCredentials = {};

  // Senha de teste para todos os usuarios do template.
  // `senhaProvisoria: false` -> o login NAO exige troca de senha, allowing
  // que as suites validem o fluxo de login diretamente.
  let atualizados = 0;
  for (const usuario of db.usuarios) {
    usuario.senhaHash = generatePbkdf2Hash(TEST_PASSWORD);
    usuario.senhaProvisoria = false;
    atualizados++;
  }

  // Garante os aliases usados pelas suites E2E.
  const porEmail = new Map(db.usuarios.map((u) => [u.email, u]));
  const aliasesEsperados = {
    'admin@agrotech.com.br': ['admin@superagtech.com.br'],
    'produtor@agrotech.com.br': ['produtor@superagtech.com.br'],
    'agronomo@agrotech.com.br': ['agronoma@superagtech.com.br'],
    'operador@agrotech.com.br': ['operador@superagtech.com.br'],
    'contador@agrotech.com.br': ['contadora@superagtech.com.br'],
    'veterinario@agrotech.com.br': ['veterinario@superagtech.com.br'],
  };
  for (const [email, aliases] of Object.entries(aliasesEsperados)) {
    const usuario = porEmail.get(email);
    if (usuario) {
      usuario.aliases = Array.from(new Set([...(usuario.aliases || []), ...aliases]));
    }
  }

  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');

  console.log('✓ Banco de TESTE criado em data/agtech_db.json');
  console.log(`  ${atualizados} usuarios com senha de teste deterministica.`);
  console.log(`  Senha de teste: ${TEST_PASSWORD}`);
  console.log('  ATENCAO: credencial valida SOMENTE em ambiente de teste.');
}

if (require.main === module) {
  main();
}

module.exports = { main, TEST_PASSWORD };
