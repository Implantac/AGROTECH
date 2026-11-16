import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const server = await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url=`http://127.0.0.1:${server.httpServer.address().port}/`;
  for (const width of [320,390,1440]) {
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.goto(url);
    await page.getByRole('heading',{name:'Três áreas para explorar'}).waitFor();
    assert.equal(await page.getByText('Dados Reais Integrados').count(),0);
    assert.equal(await page.getByText('Telemetria CAN Bus J1939 ao vivo').count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.getByRole('button',{name:'Explorar demonstração'}).click();
    await page.getByRole('heading',{name:'Por onde você deseja começar?'}).waitFor();
    assert.equal(await page.getByText('Os indicadores, valores e talhões abaixo são fictícios',{exact:false}).isVisible(),true);
    await page.close();
    const fiscal=await browser.newPage({viewport:{width,height:900}});
    await fiscal.addInitScript(()=>localStorage.setItem('agtech_logged_user',JSON.stringify({name:'Usuário teste',role:'SUPERADMIN',farm:'Exemplo'})));
    await fiscal.goto(url+'?view=platform');
    await fiscal.getByRole('button',{name:'Abrir Fiscal / LCDPR'}).click();
    const menu=fiscal.getByRole('button',{name:/Escrituração Fiscal LCDPR \(Layout/});
    await menu.waitFor();
    assert.equal(await menu.getAttribute('aria-pressed'),'true');
    assert.equal(await fiscal.getByRole('heading',{name:'O que você deseja explorar?'}).isVisible(),true);
    assert.equal(await fiscal.getByText('Demonstrativo de Lançamentos Fiscais da Safra').isVisible(),true);
    const lancamento=fiscal.getByRole('button',{name:'Novo Lançamento LCDPR'});
    const resumo=fiscal.getByRole('heading',{name:'Resumo do produtor de exemplo'});
    assert.ok(await lancamento.evaluate(el => Boolean(el.compareDocumentPosition(document.getElementById('resumo-cotista-exemplo')) & Node.DOCUMENT_POSITION_FOLLOWING)),'ações devem vir antes do resumo');
    const carlos=fiscal.getByRole('button',{name:'Carlos (40%)'}), mariana=fiscal.getByRole('button',{name:'Mariana (30%)'});
    assert.equal(await carlos.getAttribute('aria-pressed'),'true');await mariana.click();
    assert.equal(await mariana.getAttribute('aria-pressed'),'true');
    assert.ok(await resumo.isVisible());
    const tabela=fiscal.getByRole('region',{name:'Tabela de lançamentos fiscais de exemplo'});
    await tabela.focus();assert.equal(await tabela.evaluate(el => document.activeElement===el),true);
    if(width<640){assert.equal(await fiscal.getByText('Deslize a tabela para ver todas as colunas.').isVisible(),true);
      if(width===390) assert.ok(await lancamento.evaluate(el=>el.getBoundingClientRect().top+scrollY)<1500,'ação fiscal deve ficar mais próxima do início');
    }

    await fiscal.getByRole('button',{name:/Auditor de Todos os Regimes/}).click();
    assert.equal(await fiscal.getByText('Cenário ilustrativo com menor carga no modelo').isVisible(),true);
    assert.equal(await fiscal.getByText('Regime Vencedor em Economia Fiscal').count(),0);
    assert.equal(await fiscal.getByText('não recomenda enquadramento tributário',{exact:false}).isVisible(),true);
    assert.equal(await fiscal.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await fiscal.close();
  }
  console.log('PASS: entrada demonstrativa, painel contextual e jornada fiscal em 320, 390 e 1440 px');
} finally { if(browser) await browser.close(); await server.close(); }
