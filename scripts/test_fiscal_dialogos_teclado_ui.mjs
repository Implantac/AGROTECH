import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-ofx-validacao.html`);
  await page.getByRole('button',{name:'Modelo de NF-e (exemplo)'}).click();
  async function check(openName, dialogName, closeName){
   const open=page.getByRole('button',{name:openName});await open.click();
   const dialog=page.getByRole('dialog',{name:dialogName});await dialog.waitFor();
   assert.equal(await dialog.getAttribute('aria-modal'),'true');
   const close=dialog.getByRole('button',{name:closeName});assert.equal(await close.evaluate(el=>document.activeElement===el),true);
   if(openName==='Visualizar exemplo de DANFE' && width<540){
    const region=dialog.getByRole('region',{name:'Exemplo de DANFE com rolagem horizontal'});await region.focus();
    assert.equal(await region.evaluate(el=>document.activeElement===el && el.scrollWidth>el.clientWidth),true);
    await region.evaluate(el=>el.scrollLeft=100);assert.ok(await region.evaluate(el=>el.scrollLeft)>0);await close.focus();
   }
   await page.keyboard.press('Shift+Tab');assert.equal(await dialog.evaluate(el=>el.contains(document.activeElement)),true);
   await page.keyboard.press('Tab');assert.equal(await close.evaluate(el=>document.activeElement===el),true);
   await page.keyboard.press('Control+k');assert.equal(await dialog.isVisible(),true);
   await page.keyboard.press('Escape');assert.equal(await dialog.count(),0);assert.equal(await open.evaluate(el=>document.activeElement===el),true);
  }
  await check('Certificado A1 — indisponível','Certificado Digital A1 (ICP-Brasil)','Fechar informações do certificado');
  await check('Visualizar exemplo de DANFE','Exemplo de DANFE — sem valor fiscal','Fechar exemplo de DANFE');
  await check('Ver XML de exemplo','XML de exemplo — não assinado nem autorizado','Fechar exemplo de XML');
  await page.getByRole('button',{name:'Comparar regimes (exemplo)'}).click();
  const open=page.getByRole('button',{name:'Ver Fundamentação'}).first();await open.click();
  const dialog=page.getByRole('dialog');await dialog.waitFor();assert.ok((await dialog.getAttribute('aria-labelledby'))==='regime-dialogo');
  assert.equal(await dialog.getByText('não constituem orientação tributária ou jurídica',{exact:false}).isVisible(),true);
  await page.keyboard.press('Escape');assert.equal(await open.evaluate(el=>document.activeElement===el),true);
  await open.click();await dialog.getByRole('button',{name:'Ver exemplo de NF-e'}).click();
  const nfe=page.getByRole('button',{name:'Modelo de NF-e (exemplo)'});assert.equal(await nfe.getAttribute('aria-pressed'),'true');
  assert.equal(await nfe.evaluate(el=>document.activeElement===el),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: quatro diálogos fiscais com foco, Escape e retorno em 320, 390 e 1440 px');
}finally{if(browser)await browser.close();await server.close();}
