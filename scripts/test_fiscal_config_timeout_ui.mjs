import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage();await page.clock.install();let attempts=0, release;
 const gate=new Promise(resolve=>{release=resolve;});
 await page.route('**/api/v1/fiscal/preview-config',async route=>{
  attempts++;
  if(attempts===1){await gate;try{await route.fulfill({status:200,json:{sucesso:true,url:'https://antigo.supabase.co',publishableKey:'sb_publishable_old'}});}catch{};return;}
  return route.fulfill({status:200,json:{sucesso:true,url:'https://test.supabase.co',publishableKey:'sb_publishable_test'}});
 });
 const pending=page.waitForRequest('**/api/v1/fiscal/preview-config');
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-fluxo-preview.html`);await pending;
 await page.getByText('Verificando disponibilidade da prévia fiscal…').waitFor();
 await page.clock.fastForward(10001);
 await page.getByRole('status').filter({hasText:'Acesso fiscal experimental indisponível'}).waitFor();
 assert.equal(await page.getByLabel('Senha').count(),0);
 await page.getByRole('button',{name:'Tentar novamente'}).click();
 await page.getByLabel('Senha').waitFor();
 assert.equal(attempts,2);release();
 assert.equal(await page.getByLabel('Senha').count(),1);
 console.log('PASS: configuração expira, fecha acesso e permite nova tentativa sem sessão antiga');
}finally{if(browser)await browser.close();await server.close();}
