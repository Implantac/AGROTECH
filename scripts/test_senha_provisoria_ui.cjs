const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    let count = 0;
    await page.route('**/api/v1/auth/login', route => {
      count++;
      const body = count === 1 ? {sucesso:true, token:'token-para-troca', trocaDeSenhaObrigatoria:true} :
        {sucesso:true, token:'token-normal', trocaDeSenhaObrigatoria:false, usuario:{nome:'Teste',perfil:'PRODUTOR',fazenda:'Fazenda'}};
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
    });
    await page.route('**/api/v1/auth/trocar-senha', route => {
      assert.equal(route.request().headers().authorization, 'Bearer token-para-troca');
      assert.deepEqual(route.request().postDataJSON(), {senhaAtual:'senha-inicial',novaSenha:'novaSenha123'});
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sucesso:true})});
    });
    await page.goto(base);
    await page.locator('header').getByRole('button',{name:'Entrar',exact:true}).click();
    await page.getByPlaceholder('produtor@superagtech.com.br').fill('teste@exemplo.invalid');
    await page.getByPlaceholder('Sua senha segura').fill('senha-inicial');
    await page.getByRole('button',{name:'Entrar no Cockpit da Fazenda'}).click();
    await page.getByText('Troca obrigatória: defina uma nova senha para continuar.').waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('agtech_token')), null);
    await page.getByLabel('Nova senha', {exact:true}).fill('novaSenha123');
    await page.getByLabel('Confirme a nova senha').fill('naoConfere123');
    await page.getByRole('button',{name:'Alterar senha'}).click();
    await page.getByText('As senhas não coincidem.').waitFor();
    await page.getByLabel('Confirme a nova senha').fill('novaSenha123');
    await page.getByRole('button',{name:'Alterar senha'}).click();
    await page.getByText('Senha alterada. Entre novamente com a nova senha.').waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('agtech_token')), null);
    await page.getByPlaceholder('Sua senha segura').fill('novaSenha123');
    await page.getByRole('button',{name:'Entrar no Cockpit da Fazenda'}).click();
    await page.waitForFunction(() => sessionStorage.getItem('agtech_token') === 'token-normal');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('agtech_token')), 'token-normal');
    console.log('PASS: troca obrigatória impede sessão, valida confirmação e exige novo login');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exit(1); });
