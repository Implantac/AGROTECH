import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try{
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const url=`http://127.0.0.1:${server.httpServer.address().port}/`;
 for(const width of [320,390,1440]){
  const p=await browser.newPage({viewport:{width,height:900}});
  await p.goto(url);const open=p.getByRole('button',{name:'Abrir guia da demonstração'});await open.click();
  const dialog=p.getByRole('dialog',{name:'Guia da demonstração'});await dialog.waitFor();
  assert.equal(await p.getByRole('button',{name:'Fechar guia'}).evaluate(el=>document.activeElement===el),true);
  assert.equal(await dialog.getByText('não é manual de implantação',{exact:false}).isVisible(),true);
  assert.equal(await dialog.getByText('não são integradas automaticamente',{exact:false}).isVisible(),true);
  assert.equal(await dialog.getByText('Vista Frontal do Conector Macho',{exact:false}).count(),0);
  await p.keyboard.press('Shift+Tab');assert.equal(await p.getByRole('button',{name:'Entendi'}).evaluate(el=>document.activeElement===el),true);
  await p.keyboard.press('Tab');assert.equal(await p.getByRole('button',{name:'Fechar guia'}).evaluate(el=>document.activeElement===el),true);
  await p.keyboard.press('Escape');assert.equal(await dialog.count(),0);assert.equal(await open.evaluate(el=>document.activeElement===el),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await p.close();
  const f=await browser.newPage({viewport:{width,height:900}});await f.addInitScript(()=>localStorage.setItem('agtech_logged_user',JSON.stringify({name:'Exemplo',role:'SUPERADMIN'})));
  await f.goto(url+'?view=platform');await f.getByRole('button',{name:'Abrir Fiscal / LCDPR'}).click();
  await f.getByRole('button',{name:'Prévia de extrato OFX'}).waitFor();
  assert.equal(await f.getByRole('button',{name:'Comparar regimes (exemplo)'}).isVisible(),true);
  assert.equal(await f.getByText('Automação LCDPR',{exact:false}).count(),0);
  const ratio=await f.getByText('CPF de exemplo, inválido:',{exact:false}).evaluate(el=>{
   const cv=document.createElement('canvas');cv.width=1;cv.height=1;const ctx=cv.getContext('2d');
   function rgb(color){ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2);}
   const fg=rgb(getComputedStyle(el).color),bg=rgb(getComputedStyle(el.parentElement).backgroundColor);
   const lum=arr=>0.2126*arr[0]+0.7152*arr[1]+0.0722*arr[2];let a=lum(fg),b=lum(bg);return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
  });assert.ok(ratio>=4.5,`texto do identificador: contraste ${ratio}`);
  assert.equal(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await f.close();
 }
 console.log('PASS: guia demonstrativo, foco, nomenclatura fiscal e contraste pontual em 320, 390 e 1440 px');
}finally{if(browser)await browser.close();await server.close();}
