import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'}); let browser;
try {
 await server.listen(); browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const url=`http://127.0.0.1:${server.httpServer.address().port}/?view=platform`;
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
 await page.goto(url,{waitUntil:'networkidle'});
 assert.equal(await page.getByText(/Permissões reais ainda não estão validadas/).isVisible(),true);
 await page.locator('#menu-modulos').getByRole('button',{name:/Mapas SIG/}).click();
 await page.getByRole('heading',{name:'Central Geográfica SIG — demonstração'}).waitFor();
 assert.equal(await page.getByText(/Dados de satélite, telemetria e integração com banco não foram verificados/).isVisible(),true);
 assert.equal(await page.getByText('Nuvens SCL:').count(),0);
 assert.equal(await page.getByRole('button',{name:'Exportar VRA (ISOBUS)'}).count(),0);
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Baixar geometria de exemplo'}).click()]);
 const data=JSON.parse(await readFile(await download.path(),'utf8'));
 assert.match(data.aviso,/não é prescrição agronômica nem arquivo ISOBUS/);
 assert.ok(data.features.length>0);
 for (const feature of data.features) {
   assert.equal(feature.properties.demonstracao,true);
   assert.equal('prescricaoTaxaVRA_KgHa' in feature.properties,false);
   assert.equal('constelacao' in feature.properties,false);
 }
 assert.equal(download.suggestedFilename(),'exemplo-nao-operacional.geojson');
 await page.close(); console.log('PASS: mapa e exportação demonstrativos sem prescrição nem alegação de fonte real');
} finally {if(browser) await browser.close(); await server.close();}
