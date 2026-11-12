#!/usr/bin/env node
/**
 * ============================================================================
 * AGROTECH ENTERPRISE - RUNNER DE TESTES E2E
 * ============================================================================
 * Sobe o servidor de producao com um JWT_SECRET efemero, executa todas as
 * suites E2E e encerra o servidor ao final.
 *
 * POR QUE EXISTE:
 *   Ate a v0.1.0 o `npm test` exigia que um servidor ja estivesse rodando na
 *   porta 5173 com um JWT_SECRET previamente configurado - e a suite de SEFAZ
 *   ainda usava um segredo FIXO hardcoded. Resultado: "18/18 testes aprovados"
 *   so era reproduzivel na maquina do autor. Este runner torna a verificacao
 *   reproduzivel por qualquer pessoa, em qualquer maquina, com um comando.
 *
 * USO:
 *   node scripts/run_e2e_suite.mjs
 *   node scripts/run_e2e_suite.mjs --port 3100
 * ============================================================================
 */

import { spawn, spawnSync } from 'child_process';
import crypto from 'crypto';
import net from 'node:net';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const BASE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Suites E2E na ordem oficial do package.json.
const SUITES = [
  'test_billing_webhook_e2e.mjs',
  'test_telemetry_gis_e2e.mjs',
  'test_rbac_governance.mjs',
  'test_rbac_auth_e2e.mjs',
  'test_offline_outbox_e2e.mjs',
  'test_esg_lcdpr_e2e.mjs',
  'test_zarc_renovabio_e2e.mjs',
  'test_tenant_credentials_e2e.mjs',
  'test_manual_and_telematics_guide.mjs',
  'test_reforma_tributaria_ibscbs_e2e.mjs',
  'test_todos_os_regimes_tributarios_e2e.mjs',
  'test_security_auth_hardening_e2e.mjs',
  'test_database_persistence_e2e.mjs',
  'test_real_sefaz_telemetry_hardening_e2e.mjs',
  'test_isoxml_and_remotesensing_e2e.mjs',
  'test_todas_as_melhorias_estrategicas_e2e.mjs',
  'test_barter_sanidade_balancohidrico_e2e.mjs',
  'test_plano_safra_nr31_renovabio_e2e.mjs',
  'test_ofx_e_cockpit_e2e.mjs',
  'test_limite_corpo_e2e.mjs',
  'test_auth_perfil_e_cadastro_e2e.mjs',
  'test_senha_provisoria_e2e.mjs',
  'test_falha_gravacao_auth_e2e.mjs',
  'test_limite_login_e2e.mjs',
];

const args = process.argv.slice(2);
const portIdx = args.indexOf('--port');
const PORT = portIdx !== -1 ? args[portIdx + 1] : '3000';

// Segredo efemero forte - nunca fixo no codigo, nunca commitado.
const JWT_SECRET = crypto.randomBytes(32).toString('hex');
// Não herdar URLs, tokens ou configuração de banco do ambiente do usuário.
const safeEnv = { PATH: process.env.PATH, HOME: process.env.HOME, ...(process.env.TMPDIR ? { TMPDIR: process.env.TMPDIR } : {}) };

function waitForHealth(timeoutMs = 30000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = httpGet(`http://127.0.0.1:${PORT}/api/v1/health`, (err, res) => {
        if (!err && res.statusCode === 200) return resolve(true);
        if (Date.now() - started > timeoutMs) return reject(new Error('Timeout aguardando o health do servidor.'));
        setTimeout(attempt, 500);
      });
    };
    attempt();
  });
}

function httpGet(url, cb) {
  import('http').then(({ default: http }) => {
    const u = new URL(url);
    const req = http.request({ hostname: u.hostname, port: u.port, path: u.pathname, method: 'GET' }, (res) => {
      res.resume();
      cb(null, res);
    });
    req.on('error', (e) => cb(e, null));
    req.end();
  }).catch((e) => cb(e, null));
}

function runSuite(file) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(BASE_DIR, 'scripts', file)], {
      cwd: BASE_DIR,
      env: {
        ...safeEnv,
        JWT_SECRET,
        NODE_ENV: 'test',
        PORT,
        AGROTECH_BASE_URL: `http://127.0.0.1:${PORT}`,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.stderr.on('data', (d) => { out += d.toString(); });
    child.on('close', (code) => resolve({ file, code, out }));
  });
}

(async () => {
  console.log('================================================================');
  console.log('🧪 AGROTECH ENTERPRISE - EXECUCAO DA SUITE E2E');
  console.log('================================================================');
  console.log(`Porta: ${PORT}`);
  console.log('JWT_SECRET: efemero, gerado para esta execucao');
  console.log('----------------------------------------------------------------\n');

  if (!/^\d+$/.test(PORT) || Number(PORT) < 1 || Number(PORT) > 65535) throw new Error('Porta de teste inválida');
  // Falhar antes do seed se a porta estiver ocupada; não usar outro servidor.
  await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', () => reject(new Error('Porta de teste ocupada; não execute contra um servidor existente.')));
    probe.listen(Number(PORT), '127.0.0.1', () => probe.close(resolve));
  });

  // Snapshot do banco para nao sujar a base do repositorio.
  const dbFile = path.join(BASE_DIR, 'data', 'agtech_db.json');
  const dbBackup = fs.existsSync(dbFile) ? fs.readFileSync(dbFile) : null;

  // Semeia o banco de TESTE a partir do template. Necessario em checkout
  // limpo (CI, maquina nova): desde a v0.1.0 o banco real nao e versionado,
  // e sem este seed as suites de login e RBAC falham por falta dos usuarios.
  console.log('▶ Semeando banco de teste...');
  const seed = spawnSync(process.execPath, [path.join(BASE_DIR, 'scripts', 'seed_test_db.cjs')], {
    cwd: BASE_DIR,
    env: { ...safeEnv, NODE_ENV: 'test' },
    stdio: 'inherit',
  });
  if (seed.status !== 0) {
    console.error('✗ Falha ao semear o banco de teste.');
    process.exit(1);
  }

  console.log('▶ Subindo servidor de producao...');
  const server = spawn(process.execPath, [path.join(BASE_DIR, 'server.cjs')], {
    cwd: BASE_DIR,
    env: {
      ...safeEnv,
      JWT_SECRET,
      NODE_ENV: 'production',
      PORT,
      CORS_ORIGIN: 'http://127.0.0.1:' + PORT,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverLog = '';
  server.stdout.on('data', (d) => { serverLog += d.toString(); });
  server.stderr.on('data', (d) => { serverLog += d.toString(); });

  const cleanup = () => {
    try { server.kill('SIGTERM'); } catch {}
    if (dbBackup) {
      try { fs.writeFileSync(dbFile, dbBackup); } catch {}
    } else {
      try { fs.unlinkSync(dbFile); } catch {}
    }
  };
  process.on('exit', cleanup);
  process.on('SIGINT', () => { cleanup(); process.exit(130); });

  try {
    await waitForHealth();
    console.log('✓ Servidor no ar.\n');
  } catch (e) {
    console.error('✗ Falha ao subir o servidor:\n' + serverLog);
    cleanup();
    process.exit(1);
  }

  const results = [];
  for (const suite of SUITES) {
    process.stdout.write(`▶ ${suite} ... `);
    const r = await runSuite(suite);
    results.push(r);
    console.log(r.code === 0 ? '✓ OK' : `✗ FALHOU (exit ${r.code})`);
    if (r.code !== 0) {
      console.log('\n--- saída da suíte que falhou ---\n' + r.out.split('\n').slice(-25).join('\n') + '\n');
    }
  }

  const passed = results.filter((r) => r.code === 0).length;
  const failed = results.length - passed;

  console.log('\n================================================================');
  console.log(`RESULTADO: ${passed}/${results.length} suites E2E passaram`);
  if (failed > 0) {
    console.log('\nSuites com falha:');
    results.filter((r) => r.code !== 0).forEach((r) => console.log(`  ✗ ${r.file}`));
  }
  console.log('================================================================');

  cleanup();
  process.exit(failed > 0 ? 1 : 0);
})();
