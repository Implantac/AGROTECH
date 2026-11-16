import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const url=`http://127.0.0.1:${server.httpServer.address().port}/?view=platform`;
 for(const width of [320,360,390,768,1024,1280,1440,1600,1920]){
  for(const role of ['PRODUTOR','SUPERADMIN']){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.addInitScript(role=>{localStorage.setItem('agtech_logged_user',JSON.stringify({name:'Usuário de teste',role,farm:'Fazenda de exemplo'}));localStorage.setItem('agtech_selected_farm','Fazenda Muito Longa Para Verificar Que O Nome Não Esmaga As Ações (Exemplo)');},role);
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const header=page.getByRole('banner',{name:'Barra superior'});
   const visible=await header.locator(':scope > button, :scope > div > button, :scope > div > details > summary').evaluateAll(els=>els.filter(e=>e.getClientRects().length && getComputedStyle(e).visibility==='visible').map(e=>({label:e.getAttribute('aria-label'),left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right,top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom})));
   assert.ok(visible.length>=5,`${width} ${role}: ações ausentes`);
   for(let i=0;i<visible.length;i++){
    const r=visible[i];assert.ok(r.left>=-0.5 && r.right<=width+0.5,`${width} ${role}: ${r.label} fora da tela`);
    if(i) assert.ok(r.left>=visible[i-1].right-0.5,`${width} ${role}: ações sobrepostas`);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width} ${role}: página alargada`);
   if(width<1024) await page.getByRole('button',{name:'Abrir menu de módulos'}).click();
   const brand=page.getByTestId('sidebar-brand');
   const bounds=await brand.evaluate(el=>{const p=el.getBoundingClientRect();const logo=el.querySelector('.group');const b=logo.getBoundingClientRect();return {inside:b.left>=p.left&&b.right<=p.right&&b.top>=p.top&&b.bottom<=p.bottom,scroll:logo.scrollWidth<=logo.clientWidth,caption:[...logo.querySelectorAll('span')].find(x=>x.textContent.includes('Sistema Operacional Rural'))?.getBoundingClientRect().height};});
   assert.equal(bounds.inside,true,`${width} ${role}: logo cortado`);assert.equal(bounds.scroll,true,`${width} ${role}: logo transborda`);assert.ok(bounds.caption>0 && bounds.caption<18,`${width} ${role}: legenda quebrou linha`);
   await page.close();
  }
 }
 const page=await browser.newPage({viewport:{width:1280,height:900}});await page.goto(url);
 // O arquivo precisa conter o símbolo completo, não apenas caber em sua caixa.
 const emblem=await page.evaluate(async()=>{
  const img=new Image();img.src='/logo-emblem.png';await img.decode();
  const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(pixels[(y*canvas.width+x)*4+3]>32){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  return {left,top,right,bottom,width:canvas.width,height:canvas.height};
 });
 assert.ok(emblem.left>0&&emblem.top>0&&emblem.right<emblem.width-1&&emblem.bottom<emblem.height-1,'símbolo encostado na borda da imagem');
 const ratio=(emblem.bottom-emblem.top+1)/(emblem.right-emblem.left+1);
 assert.ok(ratio>0.65&&ratio<0.8,'proporção do símbolo incompleto');

 const more=page.getByLabel('Mais ações');await more.focus();await page.keyboard.press('Enter');
 assert.equal(await page.getByRole('button',{name:'Sincronização',exact:true}).isVisible(),true);
 assert.equal(await page.getByRole('button',{name:'Dossiê bancário',exact:true}).isVisible(),true);
 assert.equal(await page.getByRole('button',{name:'Delta T — exemplo',exact:true}).isVisible(),true);
 await page.keyboard.press('Escape');assert.equal(await more.evaluate(el=>document.activeElement===el),true);
 assert.equal(await page.getByRole('button',{name:'Dossiê bancário',exact:true}).isVisible(),false);
 await page.getByRole('button',{name:'Buscar módulos',exact:true}).click();await page.getByRole('dialog',{name:'Buscar módulos'}).waitFor();
 await page.keyboard.press('Escape');
 console.log('PASS: marca inteira, ações sem sobreposição, perfis, menu e busca de 320 a 1920 px');
}finally{if(browser)await browser.close();await server.close();}
