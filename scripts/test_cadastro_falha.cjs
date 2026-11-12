const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    await page.route('**/api/v1/auth/register', route => route.abort('failed'));
    await page.goto(base);
    await page.locator('header').getByRole('button', {name:'Entrar', exact:true}).click();
    await page.getByText('Criar conta', {exact:false}).click();
    await page.getByPlaceholder('Ex: Carlos Eduardo Silva').fill('Pessoa Teste');
    await page.getByPlaceholder('produtor@fazenda.com.br').fill('teste@exemplo.invalid');
    await page.getByPlaceholder('Mínimo 8 caracteres').fill('senhaTeste123');
    await page.getByRole('button', {name:'Avançar para Dados da Fazenda'}).click();
    await page.getByPlaceholder('Ex: Fazenda Santa Maria').fill('Fazenda Teste');
    await page.getByPlaceholder('Ex: Sorriso/MT ou Rio Verde/GO').fill('Sorriso/MT');
    await page.getByRole('button', {name:'Avançar para Vocação'}).click();
    await page.getByRole('button', {name:'Avançar para Talhão'}).click();
    await page.getByRole('button', {name:'Concluir e Abrir Cockpit'}).click();
    await page.getByText('Não foi possível conectar ao servidor. O cadastro não foi concluído; tente novamente.').waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('agtech_token')), null);
    assert.equal(await page.getByRole('button', {name:'Concluir e Abrir Cockpit'}).isVisible(), true);
    await page.unroute('**/api/v1/auth/register');
    await page.route('**/api/v1/auth/register', route => route.fulfill({status:500, contentType:'application/json', body:JSON.stringify({sucesso:false,erro:'Não foi possível salvar o cadastro.'})}));
    await page.getByRole('button', {name:'Concluir e Abrir Cockpit'}).click();
    await page.getByText('Não foi possível salvar o cadastro.').waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('agtech_token')), null);
    assert.equal(await page.getByRole('button', {name:'Concluir e Abrir Cockpit'}).isVisible(), true);
    console.log('PASS: falha de rede ou gravação não cria cadastro ou sessão fictícia');
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exit(1)});
