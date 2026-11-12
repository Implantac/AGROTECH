import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const A='10000000-0000-4000-8000-000000000001', B='10000000-0000-4000-8000-000000000002';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage();
 await page.route('**/api/v1/fiscal/lancamentos?*',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sucesso:true,haMais:false,lancamentos:[{id:'30000000-0000-4000-8000-000000000001',tenant_id:A,data_lancamento:'2026-01-01',descricao:'Lançamento sintético',tipo:'receita',valor_centavos:100}]})}));
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-acesso.html`);
 const email=page.getByLabel('E-mail'), senha=page.getByLabel('Senha');
 await email.fill('teste@example.com');await senha.fill('errada');await page.getByRole('button',{name:'Entrar para teste'}).click();await page.getByRole('alert').waitFor();assert.equal(await senha.inputValue(),'');
 await senha.fill('teste-sintetico');await page.getByRole('button',{name:'Entrar para teste'}).click();
 const select=page.getByLabel('Fazenda de teste');await select.waitFor();assert.equal(await select.locator(`option[value="${B}"]`).count(),0);
 await select.selectOption(A);await page.getByRole('button',{name:'Consultar lançamentos'}).click();await page.getByText(/Lançamento sintético/).waitFor();
 await page.getByRole('button',{name:'Simular expiração'}).click();await email.waitFor();assert.equal(await page.getByText(/Lançamento sintético/).count(),0);assert.equal(await page.getByRole('button',{name:'Consultar lançamentos'}).isDisabled(),true);
 await email.fill('teste@example.com');await senha.fill('teste-sintetico');await page.getByRole('button',{name:'Entrar para teste'}).click();await select.waitFor();await select.selectOption(A);await page.getByRole('button',{name:'Sair',exact:true}).click();await email.waitFor();assert.equal(await senha.inputValue(),'');
 console.log('OK: login, seleção, consulta e limpeza de sessão simulados na interface.');
} finally {if(browser) await browser.close();await server.close();}
