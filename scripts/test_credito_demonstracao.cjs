const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { TEST_PASSWORD } = require('./seed_test_db.cjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.locator('header').getByRole('button', {name: 'Entrar', exact: true}).click();
    await page.fill('input[placeholder="produtor@superagtech.com.br"]', 'admin@superagtech.com.br');
    await page.fill('input[placeholder="Sua senha segura"]', TEST_PASSWORD);
    await page.click('button[type=submit]');
    await page.getByRole('button', {name:'Abrir Crédito Rural'}).click();
    await page.getByText('Ambiente demonstrativo.', {exact:false}).waitFor();
    await page.getByRole('button', {name:/2\. Remessa Bancária/}).click();
    await page.getByRole('button', {name:'Gerar prévia CNAB 240'}).click();
    await page.getByText('Prévia não homologada:', {exact:false}).waitFor();
    assert.equal(await page.getByRole('button', {name:/Baixar Arquivo/}).count(), 0);
    await page.getByRole('button', {name:/3\. Simulador Plano Safra/}).click();
    const select = page.locator('main select').last();
    const calculate = page.getByRole('button', {name:'Calcular simulação'});
    const result = page.getByRole('region', {name:'Resultado da simulação'});
    const cases = [['CUSTEIO_LAVOURA','PRONAMP'], ['MAQUINARIO','MODERFROTA'], ['IRRIGACAO','PROIRRIGA'], ['ARMAZENAGEM','PCA'], ['TECNOLOGIA','INOVAGRO']];
    for (const [value, label] of cases) {
      await select.selectOption(value);
      await calculate.click();
      await result.waitFor();
      assert.match(await result.innerText(), new RegExp(label));
      assert.match(await result.innerText(), /não é aprovação/);
    }
    const amount = page.locator('main input[type=number]').nth(1);
    await amount.fill('0');
    assert.equal(await result.count(), 0, 'resultado anterior deve desaparecer ao mudar entrada');
    await calculate.click();
    await page.getByRole('alert').filter({hasText:'valor solicitado maior que zero'}).waitFor();
    await amount.fill('1000000');
    await page.route('**/api/v1/credito/plano-safra/simular', route => route.fulfill({status:500, body:'erro'}));
    await calculate.click();
    await page.getByRole('alert').filter({hasText:'Não foi possível calcular'}).waitFor();
    assert.equal(await result.count(), 0);
    assert.equal(await page.getByRole('button', {name:/Gerar Dossiê/}).count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS: prévia CNAB, cinco finalidades, resultado, invalidação e falha do serviço');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
