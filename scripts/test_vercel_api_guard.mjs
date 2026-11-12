import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import handler from '../api/indisponivel.js';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url)));
assert.ok(config.rewrites.some(({ source, destination }) => source === '/api/:path*' && destination === '/api/indisponivel'), 'API deve ser encaminhada para bloqueio');
const server = http.createServer(handler);
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
try {
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const path of ['/api', '/api/v1/auth/login', '/api/v1/tenant/credentials', '/api/v1/fiscal/lcdpr/gerar', '/api/v1/telemetria/stream']) {
    for (const method of ['GET', 'POST', 'OPTIONS', 'DELETE']) {
      const response = await fetch(base + path, { method, headers: { Authorization: 'Bearer segredo-de-teste' } });
      assert.equal(response.status, 503, `${method} ${path}`);
      assert.match(response.headers.get('content-type'), /^application\/json/);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const text = await response.text();
      assert.equal(JSON.parse(text).codigo, 'API_INDISPONIVEL');
      assert.ok(!text.includes('segredo-de-teste'));
    }
  }
  console.log('OK: handler bloqueia todos os métodos testados sem vazamento. Roteamento Vercel requer teste remoto.');
} finally {
  await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
}
