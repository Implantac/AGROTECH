import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try{
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const url=`http://127.0.0.1:${server.httpServer.address().port}/?view=platform`;
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.addInitScript(()=>localStorage.setItem('agtech_logged_user',JSON.stringify({name:'Usuário exemplo',role:'SUPERADMIN',farm:'Exemplo'})));
  await page.goto(url);await page.getByRole('button',{name:'Abrir Crédito Rural'}).click();
  const tab=page.getByRole('button',{name:/Simular financiamento/});await tab.waitFor();
  assert.equal(await tab.getAttribute('aria-pressed'),'true');
  assert.ok(await tab.evaluate(el=>el.getBoundingClientRect().height)>=44);
  assert.ok(await page.getByRole('button',{name:'Carteira e custeio de exemplo'}).evaluate(el=>el.getBoundingClientRect().height)>=44);

  const finalidade=page.getByLabel('Finalidade / Destinação do Recurso');const receita=page.getByLabel('Receita Bruta Agropecuária Anual (R$)');const valor=page.getByLabel('Valor Solicitado de Financiamento (R$)');
  assert.ok(await finalidade.evaluate((el)=>el.compareDocumentPosition(document.getElementById('credito-receita')) & Node.DOCUMENT_POSITION_FOLLOWING));
  if(width===390) assert.ok(await finalidade.evaluate(el=>el.getBoundingClientRect().top+scrollY)<1300,'formulário deve ficar mais próximo do início');
  assert.equal(await page.getByText('R$ 2.400.000,00',{exact:false}).isVisible(),true);
  await valor.fill('350000');assert.equal(await page.getByText('R$ 350.000,00',{exact:false}).isVisible(),true);
  await page.route('**/api/v1/credito/plano-safra/simular',async route=>{
   const body=route.request().postDataJSON();assert.equal(body.valorDesejadoBrl,350000);assert.equal(body.receitaBrutaAnualBrl,2400000);
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sucesso:true,enquadramento:{linhaNome:'Linha exemplo',taxaJurosAnual:'10%',prazoMeses:12,carenciaMeses:0},simulacaoValores:{valorAprovavelBrl:350000,custoTotalJurosBrl:35000}})});
  });
  await page.getByRole('button',{name:'Calcular simulação'}).click();await page.getByRole('region',{name:'Resultado da simulação'}).waitFor();
  await receita.fill('1000');assert.equal(await page.getByRole('region',{name:'Resultado da simulação'}).count(),0);
  await page.getByRole('button',{name:/Carteira e custeio de exemplo/}).click();assert.equal(await tab.getAttribute('aria-pressed'),'false');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.reload();await page.getByRole('button',{name:'Abrir Telemetria'}).click();
  await page.getByText('Como ler este exemplo:',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Pausar simulação'}).click();assert.equal(await page.getByRole('button',{name:'Retomar simulação'}).isVisible(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.reload();await page.getByRole('button',{name:'Abrir OEE'}).click();
  await page.getByText('Como entender o OEE:',{exact:false}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.close();
 }
 console.log('PASS: jornada de crédito e explicações de telemetria/OEE em 320, 390 e 1440 px; serviço de crédito simulado');
}finally{if(browser)await browser.close();await server.close();}
