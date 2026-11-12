import assert from 'node:assert/strict';
const base = process.env.AGROTECH_BASE_URL || 'http://127.0.0.1:3000';
async function post(path, payload, token) {
  const response = await fetch(base + path, {method:'POST', headers:{'content-type':'application/json', ...(token ? {authorization:`Bearer ${token}`} : {})}, body:JSON.stringify(payload)});
  return {status:response.status, body:await response.json()};
}
for (const perfil of ['SUPERADMIN','PRODUTOR','CONTADOR','OPERADOR','perfil-inexistente']) {
  const res = await post('/api/v1/auth/login', {perfil});
  assert.equal(res.status, 400);
  assert.equal(res.body.sucesso, false);
  assert.ok(!res.body.token);
}
for (const senha of [undefined, '', '1234567', '        ', 12345678]) {
  const res = await post('/api/v1/auth/register', {nome:'Teste isolado',email:'teste-cadastro@exemplo.invalid',senha});
  assert.equal(res.status, 400);
  assert.ok(!res.body.token);
}
const alias = await post('/api/v1/auth/register', {nome:'Teste',email:' ADMIN@SUPERAGTECH.COM.BR ',senha:'senhaNovaTeste'});
assert.equal(alias.status, 409);
const email = 'cadastro-isolado@exemplo.invalid';
const senha = 'SenhaInicialTeste9';
const registered = await post('/api/v1/auth/register', {nome:'Teste isolado',email,senha});
assert.equal(registered.status, 201);
assert.ok(registered.body.token);
const token = registered.body.token;
for (const senhaAtual of [undefined, '', 'senhaErrada']) {
  const r = await post('/api/v1/auth/trocar-senha', {senhaAtual, novaSenha:'SenhaAlteradaTeste9'}, token);
  assert.equal(r.status, 401);
}
const stillValid = await post('/api/v1/auth/login', {email, senha});
assert.equal(stillValid.status, 200, 'tentativas inválidas não alteram senha');
const changed = await post('/api/v1/auth/trocar-senha', {senhaAtual:senha, novaSenha:'SenhaAlteradaTeste9'}, token);
assert.equal(changed.status, 200);
assert.equal((await post('/api/v1/auth/login', {email,senha})).status, 401);
assert.equal((await post('/api/v1/auth/login', {email,senha:'SenhaAlteradaTeste9'})).status, 200);
console.log('PASS: perfil sem senha rejeitado, cadastro sem senha bloqueado e senha atual exigida');
