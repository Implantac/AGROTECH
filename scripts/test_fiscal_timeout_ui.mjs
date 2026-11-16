import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage();await page.clock.install();let release;
 const gate=new Promise(resolve=>{release=resolve;});let blocked=true;
 await page.route('**/api/v1/fiscal/lancamentos?*',async route=>{
  if(blocked) {await gate;try{await route.fulfill({status:200,json:{sucesso:true,haMais:false,lancamentos:[]}});}catch{};return;}
  return route.fulfill({status:200,json:{sucesso:true,haMais:false,lancamentos:[]}});
 });
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-preview.html`);
 await page.getByRole('button',{name:'Fazenda A'}).click();
 const button=page.getByRole('button',{name:'Consultar lançamentos'});
 const pending=page.waitForRequest('**/api/v1/fiscal/lancamentos?*');await button.click();await pending;
 assert.equal(await page.getByRole('button',{name:'Consultando…'}).isDisabled(),true);
 await page.clock.fastForward(10001);
 await page.getByRole('alert').filter({hasText:'A consulta demorou mais que o esperado'}).waitFor();
 assert.equal(await button.isEnabled(),true);
 blocked=false;release();await button.click();await page.getByText('Nenhum lançamento encontrado.').waitFor();
 // Troca de fazenda não deve produzir aviso de timeout da requisição anterior.
 let release2;const gate2=new Promise(r=>release2=r);
 await page.unroute('**/api/v1/fiscal/lancamentos?*');
 await page.route('**/api/v1/fiscal/lancamentos?*',async route=>{await gate2;try{await route.fulfill({status:200,json:{sucesso:true,haMais:false,lancamentos:[]}});}catch{}});
 const pending2=page.waitForRequest('**/api/v1/fiscal/lancamentos?*');await button.click();await pending2;
 await page.getByRole('button',{name:'Fazenda B'}).click();await page.clock.fastForward(12000);
 assert.equal(await page.getByRole('alert').count(),0);assert.equal(await button.isEnabled(),true);release2();
 console.log('PASS: consulta expira, permite nova tentativa e não exibe erro obsoleto ao trocar fazenda');
} finally {if(browser)await browser.close();await server.close();}
