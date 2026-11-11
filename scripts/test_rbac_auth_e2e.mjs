import http from 'http';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

// Senha de teste definida no modulo de seed (fonte unica de verdade).
const require = createRequire(import.meta.url);
const { TEST_PASSWORD } = require('./seed_test_db.cjs');

const BASE_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BASE_URL = process.env.AGROTECH_BASE_URL || 'http://127.0.0.1:3000';
const DB_PATH = path.join(BASE_DIR, 'data', 'agtech_db.json');

console.log('================================================================');
console.log('🔐 TESTE E2E: AUTORIZAÇÃO DAS APIs DE RBAC (LEITURA ESCRITA)');
console.log('================================================================');

let falhas = 0;
function check(cond, msg) {
  if (cond) {
    console.log(`✓ ${msg}`);
  } else {
    console.error(`❌ FALHA: ${msg}`);
    falhas += 1;
  }
}

function request(method, pathUrl, data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathUrl, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
    };
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function login(email) {
  const r = await request('POST', '/api/v1/auth/login', { email, senha: TEST_PASSWORD });
  if (r.status === 200 && r.body && r.body.token) return r.body.token;
  return null;
}

function lerGrantsDoBanco() {
  try {
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    return JSON.stringify(db.rbac_grants || {});
  } catch {
    return null;
  }
}

(async () => {
  const grantsAntes = lerGrantsDoBanco();

  // ---------------------------------------------------------------
  // 1. SEM TOKEN: leitura e escrita devem ser bloqueadas (401)
  // ---------------------------------------------------------------
  const getAnon = await request('GET', '/api/v1/rbac/grants');
  check(getAnon.status === 401, `GET /rbac/grants sem token -> 401 (recebido ${getAnon.status})`);
  check(getAnon.body && getAnon.body.sucesso === false, 'GET sem token não vaza grants/usuários');

  const postAnon = await request('POST', '/api/v1/rbac/grant', {
    role: '__PROBE_ANONIMO__',
    extraModuleIds: ['FISCAL_LCDPR'],
  });
  check(postAnon.status === 401, `POST /rbac/grant sem token -> 401 (recebido ${postAnon.status})`);
  check(lerGrantsDoBanco() === grantsAntes, 'POST anônimo não gravou nada no banco');

  // ---------------------------------------------------------------
  // 2. TOKEN ADULTERADO deve ser rejeitado
  // ---------------------------------------------------------------
  const tokenFalso = 'eyJhbGciOiJIUzI1NiJ9.eyJlbWFpbCI6ImFkbWluQGFncm90ZWNoLmNvbS5iciIsInBlcmZpbCI6IlNVUEVSQURNSU4ifQ.assinatura-invalida';
  const getFalso = await request('GET', '/api/v1/rbac/grants', null, { Authorization: `Bearer ${tokenFalso}` });
  check(getFalso.status === 401, `GET com token adulterado -> 401 (recebido ${getFalso.status})`);

  // ---------------------------------------------------------------
  // 3. SUPERADMIN autenticado: leitura completa
  // ---------------------------------------------------------------
  const tokenAdmin = await login('admin@agrotech.com.br');
  check(!!tokenAdmin, 'Login do SUPERADMIN com senha de teste');

  const getAdmin = await request('GET', '/api/v1/rbac/grants', null, { Authorization: `Bearer ${tokenAdmin}` });
  check(getAdmin.status === 200, `GET /rbac/grants com SUPERADMIN -> 200 (recebido ${getAdmin.status})`);
  check(getAdmin.body && typeof getAdmin.body.grants === 'object', 'Resposta contém a matriz grants');
  check(Array.isArray(getAdmin.body && getAdmin.body.usuarios), 'SUPERADMIN recebe a lista de usuários (PII autorizada)');

  // Escrita válida de forma SEGURA: corpo inválido (sem role) passa pela
  // autenticação mas cai na validação de negócio (400) — nada é gravado.
  const postValidacao = await request('POST', '/api/v1/rbac/grant', { extraModuleIds: [] }, { Authorization: `Bearer ${tokenAdmin}` });
  check(postValidacao.status === 400, `POST autenticado sem "role" -> 400 de validação (recebido ${postValidacao.status})`);
  check(lerGrantsDoBanco() === grantsAntes, 'Validação de negócio não gravou nada');

  // ---------------------------------------------------------------
  // 4. PERFIL NÃO-ADMIN: leitura autenticada sim, concessão nunca (403)
  // ---------------------------------------------------------------
  const tokenOperador = await login('operador@agrotech.com.br');
  check(!!tokenOperador, 'Login do OPERADOR com senha de teste');

  const getOperador = await request('GET', '/api/v1/rbac/grants', null, { Authorization: `Bearer ${tokenOperador}` });
  check(getOperador.status === 200, `GET autenticado (não-admin) -> 200 (recebido ${getOperador.status})`);
  check(getOperador.body && getOperador.body.usuarios === undefined, 'PII de usuários mascarada para perfil não-admin');

  const postOperador = await request('POST', '/api/v1/rbac/grant', {
    role: '__PROBE_OPERADOR__',
    extraModuleIds: ['FISCAL_LCDPR'],
  }, { Authorization: `Bearer ${tokenOperador}` });
  check(postOperador.status === 403, `POST de concessão como OPERADOR -> 403 (recebido ${postOperador.status})`);
  check(lerGrantsDoBanco() === grantsAntes, 'POST do operador não gravou nada no banco');

  // ---------------------------------------------------------------
  // 5. Estado final do banco intacto
  // ---------------------------------------------------------------
  check(lerGrantsDoBanco() === grantsAntes, 'rbac_grants intacto ao final de toda a auditoria');

  console.log('----------------------------------------------------------------');
  if (falhas === 0) {
    console.log('✅ AUTORIZAÇÃO RBAC VALIDADA: leitura e escrita exigem sessão;');
    console.log('   concessão exige SUPERADMIN; PII mascarada; banco intacto.');
    process.exit(0);
  }
  console.error(`❌ ${falhas} verificação(ões) de autorização RBAC falharam.`);
  process.exit(1);
})().catch((e) => {
  console.error('❌ Erro fatal na suite de autorização RBAC:', e);
  process.exit(1);
});
