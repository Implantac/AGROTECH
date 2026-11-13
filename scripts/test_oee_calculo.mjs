import assert from 'node:assert/strict';
import { calcularOee } from '../src/services/oeeCalculo.mjs';
const base={tempoProgramadoH:12,tempoOperacionalH:9.6,tempoParadoH:2.4,capacidadeTeoricaHaH:10,capacidadeRealHaH:9,qualidadePct:98};
const r=calcularOee(base); assert.ok(Math.abs(r.oee-0.7056)<1e-12); assert.equal(r.desempenhoAcimaTeorico,false);
const acima=calcularOee({...base,capacidadeRealHaH:11}); assert.equal(acima.desempenhoAcimaTeorico,true); assert.equal(acima.desempenho,1.1);
assert.equal(calcularOee({...base,tempoOperacionalH:0,tempoParadoH:12,capacidadeRealHaH:0}).oee,0);
for (const patch of [{tempoProgramadoH:0},{tempoOperacionalH:13},{tempoParadoH:3},{capacidadeTeoricaHaH:0},{capacidadeRealHaH:-1},{qualidadePct:101},{qualidadePct:-1},{tempoProgramadoH:Infinity},{tempoOperacionalH:NaN},{tempoOperacionalH:0,tempoParadoH:12,capacidadeRealHaH:9}])
  assert.throws(()=>calcularOee({...base,...patch}),/DADOS_OEE_INVALIDOS/);
assert.throws(()=>calcularOee(null),/DADOS_OEE_INVALIDOS/);
console.log('OK: cálculo ilustrativo OEE valida tempos, unidades, limites e dados ausentes; sem telemetria real.');
