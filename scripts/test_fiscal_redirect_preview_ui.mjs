import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({define:{'import.meta.env.VITE_FISCAL_PREVIEW':JSON.stringify('true')},server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try{
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage();
 let desvio=0;
 await page.route('**/teste-destino-redirect',r=>{desvio++;return r.fulfill({status:200,body:'destino'});});
 await page.route('**/api/v1/fiscal/lancamentos?*',r=>r.fulfill({status:302,headers:{location:'/teste-destino-redirect'}}));
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-vazio-consulta.html`);
 await page.getByRole('button',{name:'Consultar lançamentos'}).click();
 await page.getByRole('alert').filter({hasText:'Não foi possível consultar'}).waitFor();
 assert.equal(desvio,0,'redirecionamento não deve receber requisição ou token');
 console.log('PASS: consulta fiscal falha fechada em redirecionamento, sem enviar token ao destino');
}finally{if(browser)await browser.close();await server.close();}
