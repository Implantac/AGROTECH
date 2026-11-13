import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'}); let browser;
try {
 await server.listen(); browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage(); const url=`http://127.0.0.1:${server.httpServer.address().port}/?view=platform`;
 await page.goto(url); const aviso=page.getByTestId('banner-sessao-local'); await aviso.waitFor();
 assert.match(await aviso.innerText(),/dados fictícios/); assert.match(await aviso.innerText(),/não utilize para operação ou dados reais/i);
 await page.evaluate(()=>sessionStorage.setItem('agtech_token','token-sintetico'));
 await page.goto(url); await aviso.waitFor();
 assert.match(await aviso.innerText(),/dados fictícios/); assert.match(await aviso.innerText(),/não utilize para operação ou dados reais/i);
 console.log('OK: aviso demonstrativo permanece com ou sem token; token é sintético e não prova autenticação.');
} finally {if(browser)await browser.close();await server.close();}
