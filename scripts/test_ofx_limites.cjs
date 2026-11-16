const assert = require('node:assert/strict');
const {parseOfxContent,gerarLancamentosLcdprQ100} = require('../src/services/ofxConciliacaoService.cjs');
assert.equal(parseOfxContent('a'.repeat(256*1024)).transacoes.length,0);
assert.throws(()=>parseOfxContent('ç'.repeat(131073)),/limite de 256 KiB/);
assert.throws(()=>parseOfxContent('<STMTTRN></STMTTRN>'.repeat(1001)),/limite de 1000 transações/);
assert.throws(()=>gerarLancamentosLcdprQ100(Array(1001).fill({}),'001','12345678901'),/limite de 1000 transações/);
console.log('PASS: limites de tamanho em bytes e quantidade de transações OFX no serviço');
