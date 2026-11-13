import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/modulos-vazios.html`);
 async function verificarVazios() {
  assert.match(await page.getByTestId('fiscal').innerText(),/Nenhum dado fiscal operacional disponível/);
  assert.match(await page.getByTestId('credito').innerText(),/Nenhum contrato operacional disponível/);
  assert.match(await page.getByTestId('telemetria').innerText(),/Nenhuma telemetria operacional disponível/);
  for (const marker of ['CONDOMÍNIO','Banco do Brasil S.A.','Streaming indisponível']) assert.equal(await page.getByText(marker,{exact:false}).count(),0);
 }
 await verificarVazios(); await page.getByRole('button',{name:'Alternar modo de teste'}).click();
 await page.getByTestId('fiscal').getByText('Ambiente demonstrativo.',{exact:false}).first().waitFor();
 await page.getByTestId('credito').getByText('Ambiente demonstrativo.',{exact:false}).first().waitFor();
 await page.getByTestId('telemetria').getByText('Dados de demonstração.',{exact:false}).waitFor();
 await page.getByRole('button',{name:'Alternar modo de teste'}).click(); await verificarVazios();
 console.log('OK: fiscal, crédito e telemetria não exibem exemplos no modo vazio; demonstração explícita e reversível.');
} finally {if(browser)await browser.close();await server.close();}
