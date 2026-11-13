'use strict';
const assert=require('node:assert/strict');
const {simularCreditoRural,gerarDossieBancario}=require('../src/services/planoSafraCreditoService.cjs');
const base={receitaBrutaAnualBrl:2400000,valorDesejadoBrl:1000000,finalidadeSolicitada:'CUSTEIO_LAVOURA'};
const r=simularCreditoRural(base);assert.equal(r.sucesso,true);assert.equal(r.demonstrativo,true);assert.match(r.aviso,/não homologados/);
assert.deepEqual(r.instituicoesParceirasCredenciadas,[]);
for (const x of [null,{}, {...base,receitaBrutaAnualBrl:-1},{...base,valorDesejadoBrl:0},{...base,valorDesejadoBrl:Infinity},{...base,valorDesejadoBrl:'100'}, {...base,finalidadeSolicitada:'OUTRA'}])
 assert.deepEqual(simularCreditoRural(x),{sucesso:false,codigo:'PARAMETROS_INVALIDOS'});
const dossie=gerarDossieBancario({});assert.equal(dossie.statusDossie,'EXEMPLO_NAO_HOMOLOGADO');assert.match(dossie.aviso,/não utilizar para protocolo/);
assert.equal(dossie.documentosVerificados,false);assert.deepEqual(dossie.documentoFormatado.checklistDocumentosAnexados,[]);
console.log('OK: simulação sem valores implícitos e dossiê identificado como exemplo; regras não homologadas.');
