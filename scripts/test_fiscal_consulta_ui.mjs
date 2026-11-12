import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'error'});
let browser;
try {
 await server.listen();
 const port=server.httpServer.address().port;
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const A='10000000-0000-4000-8000-000000000001', B='10000000-0000-4000-8000-000000000002';
 let mode='ok',lastAuth='',lastUrl='';
 await page.route('**/api/v1/fiscal/lancamentos?*',async route=>{
   lastUrl=route.request().url();lastAuth=route.request().headers().authorization || '';
   if(mode==='lento') await new Promise(resolve=>setTimeout(resolve,350));
   if(mode==='erro') return route.fulfill({status:503,contentType:'application/json',body:'{}'});
   const tenant=new URL(lastUrl).searchParams.get('tenant_id');
   const item={id:'30000000-0000-4000-8000-000000000001',tenant_id:mode==='cruzado'?B:tenant,data_lancamento:'2026-01-31',descricao:'Teste Fazenda',tipo:'receita',valor_centavos:12345};
   return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sucesso:true,lancamentos:[item],haMais:false})});
 });
 await page.goto(`http://127.0.0.1:${port}/scripts/fixtures/fiscal-preview.html`);
 const botao=page.getByRole('button',{name:'Consultar lançamentos'});
 assert.equal(await botao.isDisabled(),true);
 await page.getByRole('button',{name:'Fazenda A'}).click(); await botao.click();
 await page.getByText(/Teste Fazenda/).waitFor();
 assert.equal(lastAuth,'Bearer header.payload.signature');assert.ok(lastUrl.includes('tenant_id='+A));assert.ok(!lastUrl.includes('header.payload.signature'));
 await page.getByRole('button',{name:'Fazenda B'}).click();assert.equal(await page.getByText(/Teste Fazenda/).count(),0);
 mode='erro'; await botao.click();await page.getByRole('alert').waitFor();assert.equal(await page.getByText(/Teste Fazenda/).count(),0);
 await page.getByRole('button',{name:'Fazenda A'}).click();mode='cruzado';await botao.click();await page.getByRole('alert').waitFor();assert.equal(await page.getByText(/Teste Fazenda/).count(),0);
 await page.getByRole('button',{name:'Fazenda A'}).click();mode='lento';
 const pending=page.waitForRequest('**/api/v1/fiscal/lancamentos?*');await botao.click();await pending;
 await page.getByRole('button',{name:'Fazenda B'}).click();await page.waitForTimeout(500);assert.equal(await page.getByText(/Teste Fazenda/).count(),0);
 await page.getByRole('button',{name:'Sair'}).click();assert.equal(await botao.isDisabled(),true);
 console.log('OK: consulta fiscal de interface, falhas, troca de fazenda, saída e rejeição de dados cruzados.');
} finally {if(browser) await browser.close();await server.close();}
