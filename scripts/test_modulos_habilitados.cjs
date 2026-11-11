const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { TEST_PASSWORD } = require('./seed_test_db.cjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.addInitScript(() => localStorage.setItem('agtech_subscription_config', JSON.stringify({
      profileId: 'CUSTOM_CULTURAS', customModuleIds: [], selectedCultures: [], updatedAt: '2026-01-01T00:00:00Z'
    })));
    await page.goto(base);
    await page.getByRole('button', { name: 'Entrar', exact: true }).first().click();
    await page.fill('input[placeholder="produtor@superagtech.com.br"]', 'admin@superagtech.com.br');
    await page.fill('input[placeholder="Sua senha segura"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.locator('#prioridades-piloto').waitFor();
    assert.equal(await page.getByRole('button', {name: 'Abrir OEE'}).count(), 0);
    assert.equal(await page.getByRole('button', {name: 'Abrir Telemetria'}).count(), 1);
    await page.getByRole('button', {name: /Comercialização Barter/}).click();
    const notice = page.getByRole('heading', {name: 'Módulo não habilitado'});
    await notice.waitFor();
    await page.getByRole('button', {name: 'Voltar aos módulos disponíveis'}).click();
    await notice.waitFor({state: 'detached'});
    assert.equal(await page.getByRole('heading', {name: 'Acesso Restrito ao Recurso'}).count(), 0);
    console.log('PASS: OEE oculto quando desabilitado; navegação alternativa não renderiza módulo desabilitado e retorno disponível');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
