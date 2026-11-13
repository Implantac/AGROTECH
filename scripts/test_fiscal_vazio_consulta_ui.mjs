import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({define:{'import.meta.env.VITE_FISCAL_PREVIEW':JSON.stringify('true')},server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen(); browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage();let chamadas=0;
 const tenant='10000000-0000-4000-8000-000000000001';
 await page.route('**/api/v1/fiscal/lancamentos?*',r=>{
  chamadas++;assert.equal(new URL(r.request().url()).searchParams.get('tenant_id'),tenant);
  assert.equal(r.request().headers().authorization,'Bearer header.payload.signature');
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sucesso:true,haMais:false,lancamentos:[{id:'30000000-0000-4000-8000-000000000001',tenant_id:tenant,data_lancamento:'2026-01-01',descricao:'Registro sintético isolado',tipo:'receita',valor_centavos:100}]})});
 });
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-vazio-consulta.html`);
 await page.getByText('Nenhum dado fiscal operacional disponível.',{exact:false}).waitFor();
 assert.equal(await page.getByText('Ambiente demonstrativo.',{exact:false}).count(),0);
 await page.getByRole('button',{name:'Consultar lançamentos'}).click();await page.getByText('Registro sintético isolado',{exact:false}).waitFor();
 assert.equal(chamadas,1);assert.equal(await page.getByText('Ambiente demonstrativo.',{exact:false}).count(),0);
 console.log('OK: consulta fiscal experimental em estado vazio sem exemplos; rede simulada.');
} finally {if(browser)await browser.close();await server.close();}
