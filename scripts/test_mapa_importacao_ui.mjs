import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'}); let browser;
try {
 await server.listen(); browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?view=platform`,{waitUntil:'networkidle'});
 await page.locator('#menu-modulos').getByRole('button',{name:/Mapas SIG/}).click();
 await page.getByRole('button',{name:'Importar GeoJSON / CAR'}).click();
 const input=page.locator('input[type=file]');
 const upload=async (name,data)=>input.setInputFiles({name,mimeType:'application/geo+json',buffer:Buffer.from(data)});
 await upload('invalid.geojson',JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[0,0],[1,1],[999,2],[0,0]]]}}]}));
 await page.getByRole('status').filter({hasText:'Geometria 1 inválida'}).waitFor();
 await upload('large.geojson',' '.repeat(2*1024*1024+1));
 await page.getByRole('status').filter({hasText:'Limite demonstrativo: 2 MB'}).waitFor();
 const payload='<img src=x onerror="window.__xss=1">';
 const polygon={type:'FeatureCollection',features:[{type:'Feature',properties:{nome:payload,codigo:'INJ',cultura:payload},geometry:{type:'Polygon',coordinates:[[[-55.70,-12.55],[-55.69,-12.55],[-55.69,-12.56],[-55.70,-12.55]]]}}]};
 await upload('teste.geojson',JSON.stringify(polygon));
 await page.getByRole('status').filter({hasText:'Sucesso! 1 talhão'}).waitFor();
 await page.getByRole('button',{name:'Fechar importação'}).click();
 const imported=page.locator('.leaflet-interactive').last(); await imported.hover({force:true});
 await page.locator('.leaflet-tooltip').first().waitFor();
 assert.equal(await page.locator('.leaflet-tooltip img').count(),0);
 assert.equal(await page.evaluate(()=>window.__xss),undefined);
 assert.ok((await page.locator('.leaflet-tooltip').allTextContents()).some(s=>s.includes('<img')));
 console.log('PASS: limite de arquivo, geometria inválida e texto importado sem execução HTML');
} finally {if(browser) await browser.close(); await server.close();}
