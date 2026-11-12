import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {TEST_PASSWORD} = require('./seed_test_db.cjs');
const base = process.env.AGROTECH_BASE_URL || 'http://127.0.0.1:3000';
async function login(email, senha, forwarded) {
  const response = await fetch(base + '/api/v1/auth/login', {method:'POST', headers:{'content-type':'application/json', ...(forwarded ? {'x-forwarded-for':forwarded} : {})}, body:JSON.stringify({email,senha})});
  return {status:response.status, body:await response.json(), retry:response.headers.get('retry-after')};
}
for (let i=0; i<5; i++) {
  const r = await login(i % 2 ? ' ADMIN@AGROTECH.COM.BR ' : 'admin@superagtech.com.br', 'senha-incorreta-teste');
  assert.equal(r.status, 401);
}
const blockedAccount = await login('admin@agrotech.com.br', TEST_PASSWORD);
assert.equal(blockedAccount.status, 429, 'aliases devem compartilhar limite da conta');
assert.ok(Number(blockedAccount.retry) > 0);
let blockedIp;
for (let i=0; i<35; i++) {
  const r = await login(`endereco-nao-existe-${i}@exemplo.invalid`, 'incorreta', `198.51.100.${i+1}`);
  if (r.status === 429) { blockedIp = r; break; }
  assert.equal(r.status, 401);
}
assert.ok(blockedIp, 'muitas contas distintas devem ativar o limite por IP');
assert.ok(Number(blockedIp.retry) > 0);
const spoof = await login('outro-usuario@exemplo.invalid', 'incorreta', '203.0.113.99');
assert.equal(spoof.status, 429, 'mudar X-Forwarded-For não deve liberar peer bloqueado');
console.log('PASS: limite por conta e alias, endereço de rede e rejeição de X-Forwarded-For arbitrário');
