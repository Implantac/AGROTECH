import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'}); let browser;
try {
 await server.listen(); browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage(); let resposta;
 await page.route('**/api/v1/auth/login',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(resposta)}));
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/login-perfil.html`);
 await page.getByPlaceholder('produtor@superagtech.com.br').fill('teste@example.com');
 await page.getByPlaceholder('Sua senha segura').fill('senha-sintetica');
 const submit=page.locator('form button[type=submit]');
 for (const usuario of [undefined, {}, {nome:'Pessoa',perfil:'PRODUTOR'}, {nome:' ',perfil:'PRODUTOR',fazenda:'Fazenda'}]) {
  resposta={sucesso:true,token:'token-sintetico',usuario};
  await submit.click(); await page.getByText('Não foi possível validar o perfil da sessão. Entre em contato com o suporte.').waitFor();
  assert.equal(await page.getByTestId('estado').innerText(),'não autenticado');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('agtech_token')),null);
 }
 resposta={sucesso:true,token:'token-sintetico',usuario:{nome:'Pessoa de teste',perfil:'PRODUTOR',fazenda:'Fazenda de teste'}};
 await submit.click(); await page.getByText('autenticado:Pessoa de teste:PRODUTOR:Fazenda de teste').waitFor();
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('agtech_token')),'token-sintetico');
 console.log('OK: resposta incompleta não inicia sessão nem atribui identidade fictícia; navegador e API simulada.');
} finally {if(browser) await browser.close();await server.close();}
