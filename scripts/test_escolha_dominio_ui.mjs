import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
const url=`http://127.0.0.1:${server.httpServer.address().port}/?view=platform`;
const browser = await chromium.launch({headless:true,args:['--no-sandbox']});
try {
 for (const mobile of [false,true]) {
  const page = await browser.newPage({viewport: mobile ? {width:390,height:844}:{width:1440,height:900}});
  await page.goto(url);
  if(mobile) await page.getByRole('button',{name:'Abrir menu de módulos'}).click();
  await page.locator('#menu-modulos').getByRole('button',{name:/Fiscal & ESG/}).click();
  const heading=page.locator('main h1'); await heading.waitFor();
  assert.equal(await heading.textContent(),'Fiscal & ESG');
  assert.equal(await heading.evaluate(el=>document.activeElement===el),true);
  assert.equal(await page.locator('main button').filter({hasText:'LCDPR Fiscal'}).count(),0, 'perfil produtor não deve ver módulo restrito');
  if(mobile) assert.equal(await page.getByRole('button',{name:'Abrir menu de módulos'}).getAttribute('aria-expanded'),'false');
  await page.locator('main button').filter({hasText:'Almoxarifado'}).click();
  assert.equal(await page.locator('#seletor-dominio').count(),0);
  const ribbon=page.getByRole('navigation',{name:'Atalhos de módulos da área'});
  assert.equal(await ribbon.getByRole('button',{name:'Almoxarifado'}).getAttribute('aria-current'),'page');
  assert.equal(await ribbon.getByText('Fiscal & ESG:',{exact:true}).isVisible(),true);
  assert.equal(await ribbon.getByRole('button',{name:'LCDPR Fiscal'}).count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const favorite=page.getByRole('button',{name:/Almoxarifado.*favoritos/});
  assert.equal(await favorite.isVisible(),true);
  assert.ok(['true','false'].includes(await favorite.getAttribute('aria-pressed')));
  await page.getByRole('button',{name:'← Escolher módulo'}).click();
  assert.equal(await heading.textContent(),'Fiscal & ESG');
  await page.close();
 }
 const page=await browser.newPage();
 await page.goto(url);
 await page.evaluate(()=>localStorage.setItem('agtech_logged_user',JSON.stringify({name:'Contador teste',role:'CONTADOR',farm:'Fazenda teste'})));
 await page.reload();
 await page.locator('#menu-modulos').getByRole('button',{name:/Fiscal & ESG/}).click();
 assert.equal(await page.locator('main button').filter({hasText:'LCDPR Fiscal'}).count(),1);
 await page.locator('main button').filter({hasText:'LCDPR Fiscal'}).click();
 assert.equal(await page.locator('#seletor-dominio').count(),0);
 await page.close();
 const empty=await browser.newPage();
 await empty.addInitScript(()=>localStorage.setItem('super_agtech_favorites','[]'));
 await empty.goto(url);
 await empty.locator('#menu-modulos').getByRole('button',{name:/Módulos Favoritos/}).click();
 assert.equal(await empty.getByRole('status').filter({hasText:'Nenhum favorito disponível'}).isVisible(),true);
 await empty.close();
 console.log('PASS: escolha por domínio, foco, perfis, abertura de módulo e menu móvel');
} finally { await browser.close(); await server.close(); }
