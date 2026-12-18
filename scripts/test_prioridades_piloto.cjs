const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { TEST_PASSWORD } = require('./seed_test_db.cjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
async function login(page, email) {
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.click('header button:has-text("Entrar")');
  await page.fill('input[placeholder="produtor@superagtech.com.br"]', email);
  await page.fill('input[placeholder="Sua senha segura"]', TEST_PASSWORD);
  await page.click('button[type="submit"]');
  await page.locator('#prioridades-piloto').waitFor();
}
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await login(page, 'admin@superagtech.com.br');
    const section = page.locator('section:has(#prioridades-piloto)');
    const routes = [
      ['Abrir Fiscal / LCDPR', /Escrituração Fiscal LCDPR & NF-e Produtor/],
      ['Abrir Crédito Rural', /Crédito Rural, Financiamentos/],
      ['Abrir Telemetria', /Cockpit de Telemetria de Frota/],
      ['Abrir OEE', /Eficiência Operacional OEE de Frotas Agrícolas/],
    ];
    for (const [label, _title] of routes) {
      assert.equal(await section.getByRole('button', {name: label}).count(), 1);
      assert.ok(await section.getByRole('button', {name: label}).evaluate(el => el.getBoundingClientRect().height) >= 44);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (const [label, title] of routes) {
      await section.getByRole('button', {name: label}).click();
      await page.getByRole('heading', {name: title}).waitFor();
      await page.reload({waitUntil: 'networkidle'});
      await page.locator('#prioridades-piloto').waitFor();
    }
    assert.deepEqual(errors, []);
    const restricted = await browser.newPage({ viewport: {width: 1440, height: 900} });
    await login(restricted, 'contadora@superagtech.com.br');
    const accountant = restricted.locator('section:has(#prioridades-piloto)');
    assert.equal(await accountant.getByRole('button', {name: 'Abrir Telemetria'}).count(), 0);
    assert.equal(await accountant.getByRole('button', {name: 'Abrir OEE'}).count(), 0);
    assert.equal(await accountant.getByRole('button', {name: 'Abrir Fiscal / LCDPR'}).count(), 1);
    console.log('PASS: atalhos prioritários, navegação, responsividade e filtros do perfil contador');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
