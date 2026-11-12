import http from 'node:http';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const base = process.env.AGROTECH_BASE_URL || 'http://127.0.0.1:3000';
const limit = 1024 * 1024;
function post(path, parts, length) {
  return new Promise((resolve, reject) => {
    const req = http.request(new URL(path, base), {
      method: 'POST',
      headers: {'Content-Type': 'application/json', ...(length !== null ? {'Content-Length': length} : {})}
    }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({status:res.statusCode, body:JSON.parse(Buffer.concat(chunks).toString())}));
      res.on('error', reject);
    });
    req.on('error', reject);
    for (const part of parts) req.write(part);
    req.end();
  });
}
const hash = file => fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null;
const files = ['data/agtech_db.json', 'data/telemetry_buffer.json'];
const before = files.map(hash);
const path = '/api/v1/financeiro/ofx/importar';
const malformed = await post(path, ['{"conteudoOfx":'], null);
assert.equal(malformed.status, 400);
assert.equal(malformed.body.erro, 'JSON inválido.');
const prefix = '{"conteudoOfx":"';
const suffix = '"}';
const exact = prefix + 'a'.repeat(limit - Buffer.byteLength(prefix + suffix)) + suffix;
assert.equal(Buffer.byteLength(exact), limit);
const accepted = await post(path, [exact], Buffer.byteLength(exact));
assert.notEqual(accepted.status, 413, 'limite exato deve chegar ao validador da rota');
const tooBig = prefix + 'a'.repeat(limit - Buffer.byteLength(prefix + suffix) + 1) + suffix;
const rejected = await post(path, [tooBig], Buffer.byteLength(tooBig));
assert.equal(rejected.status, 413);
assert.equal(rejected.body.sucesso, false);
// Tamanho em bytes, e não em caracteres; requisição enviada sem Content-Length.
const unicode = prefix + 'é'.repeat(Math.floor(limit / 2)) + suffix;
assert.ok(Buffer.byteLength(unicode) > limit);
const chunked = await post(path, [unicode.slice(0, 1000), unicode.slice(1000)], null);
assert.equal(chunked.status, 413);
const invalidWrite = await post('/api/v1/talhoes', ['{"properties":'], null);
assert.equal(invalidWrite.status, 400);
assert.deepEqual(files.map(hash), before, 'requisições inválidas não alteram banco ou buffer');
console.log('PASS: JSON malformado, limite em bytes, chunked e ausência de escrita');
