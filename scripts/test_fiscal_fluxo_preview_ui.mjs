import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const tenant='10000000-0000-4000-8000-000000000001',user='20000000-0000-4000-8000-000000000001',id='30000000-0000-4000-8000-000000000001';
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});let browser;
try {
 await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage();
 const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
 let bloqueado=false;
 await page.route('**/api/v1/fiscal/preview-config',r=>r.fulfill({status:bloqueado?503:200,contentType:'application/json',body:JSON.stringify(bloqueado?{sucesso:false}:{sucesso:true,url:'https://test.supabase.co',publishableKey:'sb_publishable_test'})}));
 await page.route('https://test.supabase.co/**',async r=>{
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const u=new URL(r.request().url());let data;
  if(u.pathname==='/auth/v1/token') data={access_token:'header.payload.signature',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:'refresh-test',user:{id:user,aud:'authenticated'}};
  else if(u.pathname==='/rest/v1/agrotech_tenant_members') data=[{tenant_id:tenant,user_id:user,papel:'contador'}];
  else if(u.pathname==='/auth/v1/logout') return r.fulfill({status:204,headers});
  else throw new Error('Chamada inesperada no SDK');
  return r.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(data)});
 });
 await page.route('**/api/v1/fiscal/lancamentos?*',r=>{
  const u=new URL(r.request().url()); const segunda=u.searchParams.has('cursor_id');
  if(segunda) { assert.equal(u.searchParams.get('cursor_data'),'2026-01-01'); assert.equal(u.searchParams.get('cursor_id'),id); }
  const lancamentos=segunda ? [{id,tenant_id:tenant,data_lancamento:'2026-01-01',descricao:'Segunda página sintética',tipo:'receita',valor_centavos:100}] : Array.from({length:100},(_,i)=>({id:i===99?id:`30000000-0000-4000-8000-${String(i).padStart(12,'0')}`,tenant_id:tenant,data_lancamento:'2026-01-01',descricao:'Lançamento sintético '+i,tipo:'receita',valor_centavos:100}));
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sucesso:true,haMais:!segunda,lancamentos,...(!segunda?{proximoCursor:{data:'2026-01-01',id}}:{})})});
 });
 const address=`http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/fiscal-fluxo-preview.html`;
 await page.goto(address);await page.getByLabel('E-mail').fill('teste@example.com');await page.getByLabel('Senha').fill('senha-sintetica');
 await page.getByRole('button',{name:'Entrar para teste'}).click();const select=page.getByLabel('Fazenda de teste');await select.waitFor();await select.selectOption(tenant);
 await page.getByRole('button',{name:'Consultar lançamentos'}).click();await page.getByText('Lançamento sintético 0',{exact:false}).waitFor();
 await page.getByRole('button',{name:'Próxima página'}).click();await page.getByText('Segunda página sintética',{exact:false}).waitFor();
 assert.equal(await page.getByText('Lançamento sintético 0',{exact:false}).count(),0);
 await page.getByRole('button',{name:'Sair',exact:true}).click();await page.getByLabel('E-mail').waitFor();assert.equal(await page.getByText('Segunda página sintética',{exact:false}).count(),0);
 bloqueado=true;await page.goto(address);await page.getByText(/Acesso fiscal experimental indisponível/).waitFor();assert.equal(await page.getByLabel('Senha').count(),0);
 console.log('OK: configuração, SDK, login, vínculo, consulta e saída com rede simulada; guarda fechada mostra indisponibilidade.');
} finally {if(browser)await browser.close();await server.close();}
