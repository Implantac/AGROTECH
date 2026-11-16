import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({define:{'import.meta.env.VITE_FISCAL_PREVIEW':JSON.stringify('true')},server:{host:'127.0.0.1',port:0},logLevel:'error'}); let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage(); const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/fiscal/lancamentos?*',r=>r.fulfill({status:200,contentType:'application/json',body:' '.repeat(512*1024+1)}));
 const base=`http://127.0.0.1:${server.httpServer.address().port}`;
 await page.goto(`${base}/scripts/fixtures/fiscal-vazio-consulta.html`);
 await page.getByRole('button',{name:'Consultar lançamentos'}).click();
 await page.getByRole('alert').filter({hasText:'Não foi possível consultar'}).waitFor();
 assert.equal(await page.getByText('Nenhum lançamento encontrado.').count(),0);
 await page.route('**/api/v1/fiscal/preview-config',r=>r.fulfill({status:200,contentType:'application/json',body:' '.repeat(16*1024+1)}));
 await page.goto(`${base}/scripts/fixtures/fiscal-fluxo-preview.html`);
 await page.getByText(/Acesso fiscal experimental indisponível/).waitFor();
 assert.equal(await page.getByLabel('Senha').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: navegador recusa configuração e consulta fiscal com corpo excessivo');
} finally {if(browser)await browser.close();await server.close();}
