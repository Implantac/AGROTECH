import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try{
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-ofx-validacao.html`);
 await page.getByRole('button',{name:/Prévia de extrato OFX/}).click();
 const button=page.getByRole('button',{name:'Processar & Classificar OFX'});
 let mode='grande';
 const item={data:'2026-01-01',fitId:'teste',historicoOriginal:'exemplo',valorBrl:10,classificacaoAutomatica:{categoria:'receita',contaLcdpr:'1'}};
 await page.route('**/api/v1/financeiro/ofx/importar',async route=>{
  if(mode==='demora'){await new Promise(r=>setTimeout(r,11000));try{await route.fulfill({json:{}})}catch{};return;}
  if(mode==='grande'){await route.fulfill({body:'x'.repeat(2*1024*1024+1),contentType:'application/json'});return;}
  await route.fulfill({json:{sucesso:true,cabecalho:{bancoNome:'Exemplo',contaCorrente:'exemplo',totalTransacoes:1},resumoFinanceiro:{totalReceitasBrl:10,totalDespesasBrl:0,saldoLiquidoBrl:10},transacoes:[item]}});
 });
 await button.click();await page.getByRole('alert').filter({hasText:'Não foi possível processar'}).waitFor();
 assert.equal(await page.getByText('Transações Extraídas & Plano de Contas LCDPR Sugerido').count(),0);
 mode='demora';await button.click();assert.equal(await page.getByLabel('Conteúdo OFX de exemplo:').isDisabled(),true);
 await page.getByRole('alert').filter({hasText:'demorado demais'}).waitFor({timeout:14000});assert.equal(await button.isEnabled(),true);
 mode='valido';await button.click();await page.getByText('Transações Extraídas & Plano de Contas LCDPR Sugerido').waitFor();
 await page.route('**/api/v1/financeiro/ofx/conciliar',route=>route.fulfill({body:'x'.repeat(2*1024*1024+1),contentType:'application/json'}));
 await page.getByRole('button',{name:'Gerar sugestões Q100'}).click();await page.getByRole('alert').filter({hasText:'Não foi possível gerar sugestões Q100'}).waitFor();
 assert.equal(await page.getByText('lançamentos sugeridos para revisão',{exact:false}).count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: OFX limita respostas, recupera após timeout e rejeita sugestões inválidas; backend simulado');
}finally{if(browser)await browser.close();await server.close();}
