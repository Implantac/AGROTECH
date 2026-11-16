import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'}); let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/oee-vazio.html`);
 await page.getByRole('button',{name:'Alternar modo de teste'}).click();
 await page.getByText('Simulação de OEE.',{exact:false}).waitFor();
 assert.equal(await page.getByText('referência hipotética: 85%',{exact:false}).count(),1);
 assert.equal(await page.getByText('Não representa área adicional realizável',{exact:false}).isVisible(),true);
 assert.equal(await page.getByText('Meta: 85%',{exact:false}).count(),0);
 const resultado=page.getByRole('region',{name:'Estimativa de custos OEE'});
 assert.equal(await resultado.isVisible(),true);
 await page.getByLabel('Custo da Hora-Máquina Parada (R$/h)').fill('-1');
 assert.equal(await resultado.count(),0);
 assert.equal(await page.getByRole('status').filter({hasText:'Informe custo não negativo'}).isVisible(),true);
 await page.getByLabel('Custo da Hora-Máquina Parada (R$/h)').fill('100');
 await page.getByLabel('Dias de Operação Crítica na Safra').fill('2');
 assert.equal(await resultado.isVisible(),true);
 assert.equal(await resultado.getByText('R$ 480,00').count() >= 1,true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('PASS: referência hipotética e validação do cenário OEE em celular');
} finally {if(browser)await browser.close();await server.close();}
