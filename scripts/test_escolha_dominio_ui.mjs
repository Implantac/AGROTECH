import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true,args:['--no-sandbox']});
try {
 for (const mobile of [false,true]) {
  const page = await browser.newPage({viewport: mobile ? {width:390,height:844}:{width:1440,height:900}});
  await page.goto('http://127.0.0.1:4178/?view=platform');
  if(mobile) await page.getByRole('button',{name:'Abrir menu de módulos'}).click();
  await page.locator('#menu-modulos').getByRole('button',{name:/Fiscal & ESG/}).click();
  const heading=page.locator('main h1'); await heading.waitFor();
  assert.equal(await heading.textContent(),'Fiscal & ESG');
  assert.equal(await heading.evaluate(el=>document.activeElement===el),true);
  assert.equal(await page.locator('main button').filter({hasText:'LCDPR Fiscal'}).count(),0, 'perfil produtor não deve ver módulo restrito');
  if(mobile) assert.equal(await page.getByRole('button',{name:'Abrir menu de módulos'}).getAttribute('aria-expanded'),'false');
  await page.locator('main button').filter({hasText:'Almoxarifado'}).click();
  assert.equal(await page.locator('#seletor-dominio').count(),0);
  await page.close();
 }
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:4178/?view=platform');
 await page.evaluate(()=>localStorage.setItem('agtech_logged_user',JSON.stringify({name:'Contador teste',role:'CONTADOR',farm:'Fazenda teste'})));
 await page.reload();
 await page.locator('#menu-modulos').getByRole('button',{name:/Fiscal & ESG/}).click();
 assert.equal(await page.locator('main button').filter({hasText:'LCDPR Fiscal'}).count(),1);
 await page.locator('main button').filter({hasText:'LCDPR Fiscal'}).click();
 assert.equal(await page.locator('#seletor-dominio').count(),0);
 await page.close();
 console.log('PASS: escolha por domínio, foco, perfis, abertura de módulo e menu móvel');
} finally { await browser.close(); }
