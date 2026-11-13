import assert from 'node:assert/strict';
import { avaliarDelegacao } from '../src/services/delegacaoFazenda.mjs';

const base = { sessaoValidada: true, usuarioId: 'usuario-a', fazendaId: 'fazenda-a', fazendaAtiva: true,
  vinculoAtivo: true, vinculoFazendaId: 'fazenda-a', papelFazenda: 'proprietario',
  acao: 'convidar_usuario', papelConvidado: 'contador' };
assert.equal(avaliarDelegacao(base), true);
for (const patch of [
  { sessaoValidada: false }, { usuarioId: '' }, { fazendaAtiva: false },
  { vinculoAtivo: false }, { vinculoFazendaId: 'fazenda-b' },
  { papelFazenda: 'gestor' }, { papelFazenda: 'contador' },
  { papelConvidado: 'proprietario' }, { papelConvidado: 'SUPERADMIN' },
  { acao: 'alterar_permissoes' }, { fazendaId: '' },
]) assert.equal(avaliarDelegacao({ ...base, ...patch }), false, JSON.stringify(patch));
for (const papelConvidado of ['gestor', 'operador', 'contador'])
  assert.equal(avaliarDelegacao({ ...base, papelConvidado }), true);
const tela = { ...base, acao: 'habilitar_tela', modulo: 'FISCAL', moduloHabilitadoFazenda: true };
assert.equal(avaliarDelegacao(tela), true);
for (const patch of [{ modulo: 'BI' }, { moduloHabilitadoFazenda: false },
  { moduloHabilitadoFazenda: 'true' }, { vinculoFazendaId: 'fazenda-b' }])
  assert.equal(avaliarDelegacao({ ...tela, ...patch }), false);
const global = { ...base, vinculoAtivo: false, adminGlobalAtivo: true, mfaVerificado: true };
assert.equal(avaliarDelegacao(global), true);
assert.equal(avaliarDelegacao({ ...global, mfaVerificado: false }), false);
assert.equal(avaliarDelegacao({ ...global, adminGlobalAtivo: false }), false);
assert.equal(avaliarDelegacao({ ...global, fazendaAtiva: false }), false);
assert.equal(avaliarDelegacao(null), false);
console.log('OK: contrato experimental de delegação; testes locais, sem Auth/RLS reais.');
