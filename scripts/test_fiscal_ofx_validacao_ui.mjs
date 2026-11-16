import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-ofx-validacao.html`);
 await page.getByRole('button',{name:/Conciliação Bancária OFX/}).click();
 const input=page.getByLabel('Conteúdo OFX de exemplo:'); let requests=0;
 await page.route('**/api/v1/financeiro/ofx/importar',async route=>{requests++;await route.fulfill({json:{sucesso:true,cabecalho:{bancoNome:{invalido:true},contaCorrente:'exemplo',totalTransacoes:1},resumoFinanceiro:{totalReceitasBrl:10,totalDespesasBrl:0,saldoLiquidoBrl:10},transacoes:[{data:'2026-01-01',fitId:'teste',historicoOriginal:'exemplo',valorBrl:10,classificacaoAutomatica:{categoria:'receita',contaLcdpr:'1'}}]}})});
 await page.getByRole('button',{name:'Processar & Classificar OFX'}).click();
 await page.getByRole('alert').filter({hasText:'Não foi possível processar'}).waitFor();
 assert.equal(await page.getByText('Transações Extraídas & Plano de Contas LCDPR Sugerido').count(),0);
 await input.fill('a'.repeat(256*1024+1));
 await page.getByRole('button',{name:'Processar & Classificar OFX'}).click();
 await page.getByRole('alert').filter({hasText:'excede o limite de 256 KB'}).waitFor();
 assert.equal(requests,1,'conteúdo acima do limite não deve ser enviado');
 assert.deepEqual(errors,[]);
 console.log('PASS: cabeçalho inválido recusado e OFX grande bloqueado antes do envio');
} finally {if(browser)await browser.close();await server.close();}
