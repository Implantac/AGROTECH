import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/oee-vazio.html`);
 await page.getByText('Nenhum dado operacional disponível.',{exact:false}).waitFor();
 assert.equal(await page.getByText('Colheitadeira John Deere S790',{exact:false}).count(),0);
 assert.equal(await page.getByText('Simulação de OEE.',{exact:false}).count(),0);
 await page.getByRole('button',{name:'Alternar modo de teste'}).click();
 await page.getByText('Simulação de OEE.',{exact:false}).waitFor();
 await page.getByRole('button',{name:'Alternar modo de teste'}).click();
 await page.getByText('Nenhum dado operacional disponível.',{exact:false}).waitFor();
 assert.equal(await page.getByText('Colheitadeira John Deere S790',{exact:false}).count(),0);
 console.log('OK: modo vazio não exibe equipamentos de exemplo, inclusive após sair da demonstração.');
} finally {if(browser)await browser.close();await server.close();}
