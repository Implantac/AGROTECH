import {createServer} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'}); let browser;
try {
 await server.listen(); browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const url=`http://127.0.0.1:${server.httpServer.address().port}/?view=platform`;
 for (const mobile of [false,true]) {
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900}});
  await page.goto(url,{waitUntil:'networkidle'});
  const trigger=page.getByRole('button',{name:mobile?'Buscar módulos':'Abrir busca de módulos'});
  // Desktop e mobile podem usar nomes diferentes: invocar o atalho em alternativa.
  if (await trigger.count()) await trigger.first().click(); else await page.keyboard.press('Control+k');
  const dialog=page.getByRole('dialog',{name:'Buscar módulos'}); await dialog.waitFor();
  const search=dialog.getByRole('textbox',{name:'Pesquisar módulos'});
  assert.equal(await search.evaluate(el=>document.activeElement===el),true);
  assert.equal(await dialog.getByText(/Catálogo demonstrativo/).isVisible(),true);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await dialog.evaluate((el)=>el.contains(document.activeElement)),true);
  await page.keyboard.press('Tab');
  assert.equal(await search.evaluate(el=>document.activeElement===el),true);
  await search.fill('termo-sem-resultados-98765');
  assert.equal(await dialog.getByRole('status').isVisible(),true);
  await dialog.getByRole('button',{name:'Limpar busca e filtros'}).click();
  assert.equal(await search.inputValue(),'');
  await search.fill('almoxarifado');
  const item=dialog.getByRole('button',{name:/^Almoxarifado Conteúdo demonstrativo/});
  assert.equal(await item.count(),1);
  const fav=dialog.getByRole('button',{name:/Almoxarifado.*favoritos/});
  const before=await fav.getAttribute('aria-pressed'); await fav.click();
  assert.notEqual(await fav.getAttribute('aria-pressed'),before);
  await page.keyboard.press('Escape'); assert.equal(await dialog.count(),0);
  if (await trigger.count()) assert.equal(await trigger.first().evaluate(el=>document.activeElement===el),true);
  await page.keyboard.press('Control+k');
  await page.getByRole('dialog',{name:'Buscar módulos'}).getByRole('button',{name:/^Almoxarifado Conteúdo demonstrativo/}).focus();
  await page.keyboard.press('Enter');
  assert.equal(await dialog.count(),0);
  await page.close();
 }
 console.log('PASS: busca demonstrativa acessível, favoritos, estado vazio, seleção por teclado e retorno de foco');
} finally { if(browser) await browser.close(); await server.close(); }
