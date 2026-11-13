import assert from 'node:assert/strict';
import { podeDelegarNoServidor } from '../src/services/delegacaoContextoServidor.mjs';

const req = { token: 'token-sintetico', fazendaId: 'fazenda-a', acao: 'convidar_usuario', papelConvidado: 'contador' };
const sessao = { valida: true, usuarioId: 'usuario-a', mfaVerificado: false };
const acesso = { fazendaId: 'fazenda-a', fazendaAtiva: true, vinculoAtivo: true, vinculoFazendaId: 'fazenda-a', papelFazenda: 'proprietario', adminGlobalAtivo: false };
let consultas = [];
const fontes = { validarSessao: async token => { consultas.push(['auth', token]); return sessao; },
  carregarAcesso: async query => { consultas.push(['acesso', query]); return acesso; } };
assert.equal(await podeDelegarNoServidor(req, fontes), true);
assert.deepEqual(consultas[1][1], { usuarioId: 'usuario-a', fazendaId: 'fazenda-a', modulo: undefined });
assert.equal(await podeDelegarNoServidor(null, fontes), false);
assert.equal(await podeDelegarNoServidor({ ...req, token: '' }, fontes), false);
assert.equal(await podeDelegarNoServidor(req, {}), false);
assert.equal(await podeDelegarNoServidor(req, { ...fontes, validarSessao: async () => { throw Error('indisponivel'); } }), false);
assert.equal(await podeDelegarNoServidor(req, { ...fontes, carregarAcesso: async () => { throw Error('indisponivel'); } }), false);
assert.equal(await podeDelegarNoServidor(req, { ...fontes, validarSessao: async () => ({ ...sessao, valida: false }) }), false);
assert.equal(await podeDelegarNoServidor(req, { ...fontes, carregarAcesso: async () => ({ ...acesso, fazendaId: 'fazenda-b' }) }), false);
assert.equal(await podeDelegarNoServidor({ ...req, fazendaId: 'fazenda-b', adminGlobalAtivo: true, mfaVerificado: true }, fontes), false);
assert.equal(await podeDelegarNoServidor(req, { ...fontes, carregarAcesso: async () => ({ ...acesso, vinculoAtivo: false }) }), false);
const global = { ...acesso, vinculoAtivo: false, adminGlobalAtivo: true };
assert.equal(await podeDelegarNoServidor(req, { ...fontes, carregarAcesso: async () => global }), false);
assert.equal(await podeDelegarNoServidor(req, { ...fontes, validarSessao: async () => ({ ...sessao, mfaVerificado: true }), carregarAcesso: async () => global }), true);
const tela = { ...req, acao: 'habilitar_tela', modulo: 'FISCAL' };
assert.equal(await podeDelegarNoServidor(tela, { ...fontes, carregarAcesso: async () => ({ ...acesso, moduloConsultado: 'CREDITO', moduloHabilitadoFazenda: true }) }), false);
assert.equal(await podeDelegarNoServidor(tela, { ...fontes, carregarAcesso: async () => ({ ...acesso, moduloConsultado: 'FISCAL', moduloHabilitadoFazenda: true }) }), true);
console.log('OK: adaptador experimental falha fechado com fontes simuladas; sem autenticação ou banco reais.');
