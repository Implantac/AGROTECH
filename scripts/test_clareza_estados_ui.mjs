import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try{
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const url=`http://127.0.0.1:${server.httpServer.address().port}/`,page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto(url,{waitUntil:'networkidle'});
 await page.getByText('Uma visão ilustrativa da operação da frota').waitFor();
 assert.equal(await page.getByText('Uptime 99,9%').count(),0);
 await page.locator('header button').filter({hasText:'Entrar'}).first().click();
 await page.getByText('Segurança em preparação').waitFor();
 assert.equal(await page.getByRole('button',{name:'Entrar com Face ID'}).count(),0);
 assert.equal(await page.getByText('Lembrar este dispositivo').count(),0);
 assert.equal(await page.getByText('Ambiente Auditado e Seguro').count(),0);
 await page.goto(url+'?view=platform',{waitUntil:'networkidle'});
 assert.equal(await page.getByText('SEFAZ A1 Conectado').count(),0);
 await page.getByText('SEFAZ: não verificado').waitFor();
 assert.equal(await page.getByText('Sync Ativo').count(),0);
 const mobile=await browser.newPage({viewport:{width:390,height:844}});await mobile.goto(url+'?view=platform',{waitUntil:'networkidle'});
 assert.equal(await mobile.getByText('MERCADO · EXEMPLO').isVisible(),false);
 assert.equal(await mobile.getByRole('button',{name:'Abrir manual e guias'}).isVisible(),true);
 assert.equal(await mobile.getByRole('button',{name:'Abrir notificações de exemplo'}).isVisible(),true);
 await mobile.getByRole('heading',{name:'Olá! O que você deseja fazer hoje?'}).waitFor();
 assert.equal(await mobile.getByText('Janela Ideal',{exact:false}).count(),0);
 assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('OK: avisos honestos e navegação móvel sem ticker; sessão e APIs não foram validadas.');
}finally{if(browser)await browser.close();await server.close();}
