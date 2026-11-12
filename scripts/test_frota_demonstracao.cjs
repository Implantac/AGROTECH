const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { TEST_PASSWORD } = require('./seed_test_db.cjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.addInitScript(() => {
      window.EventSource = class {
        constructor() { window.fakeTelemetrySource = this; this.listeners = {}; }
        addEventListener(name, handler) { this.listeners[name] = handler; }
        close() {}
      };
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.locator('header').getByRole('button', {name: 'Entrar', exact: true}).click();
    await page.fill('input[placeholder="produtor@superagtech.com.br"]', 'admin@superagtech.com.br');
    await page.fill('input[placeholder="Sua senha segura"]', TEST_PASSWORD);
    await page.click('button[type=submit]');
    await page.getByRole('button', {name:'Abrir Telemetria'}).click();
    await page.getByText('Dados de demonstração.', {exact:false}).waitFor();
    await page.getByRole('button', {name:'Pausar simulação'}).click();
    await page.getByRole('button', {name:'Retomar simulação'}).waitFor();
    const cards = page.locator('main').locator('div.grid.grid-cols-1.lg\\:grid-cols-2').last();
    const before = await cards.innerText();
    await page.evaluate(() => {
      window.fakeTelemetrySource.onopen();
      window.fakeTelemetrySource.listeners.telemetria_update({data: JSON.stringify({tag:'TRAT-JD-8R',rpm:999999})});
      window.fakeTelemetrySource.onmessage({data: JSON.stringify({tag:'TRAT-JD-8R',rpm:999999})});
    });
    await page.getByText('Fluxo demonstrativo conectado', {exact:false}).waitFor();
    assert.equal(await cards.innerText(), before, 'evento SSE não pode alterar dados dos cartões de exemplo');
    assert.equal(await page.getByRole('button', {name:'Diagnóstico CAN'}).count(), 0);
    await page.evaluate(() => window.fakeTelemetrySource.onerror());
    await page.getByText('Fluxo demonstrativo indisponível ou conectando').waitFor();
    await page.getByRole('button', {name:'Retomar simulação'}).click();
    await page.getByRole('button', {name:'Pausar simulação'}).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'painel de telemetria sem overflow em 390 px');
    await page.reload();
    await page.getByRole('button', {name:'Abrir OEE'}).click();
    await page.getByText('Simulação de OEE.', {exact:false}).waitFor();
    assert.ok(await page.getByRole('button', {name:'Relatório indisponível'}).isDisabled());
    assert.equal(await page.getByText('Economia Real').count(), 0);
    assert.equal(await page.getByText('82.4%').count(), 0);
    const cost = page.getByLabel('Custo da Hora-Máquina Parada (R$/h)');
    const days = page.getByLabel('Dias de Operação Crítica na Safra');
    const estimate = page.getByRole('region', {name:'Estimativa de custos OEE'});
    await cost.fill('100');
    await days.fill('2');
    assert.match(await estimate.innerText(), /480,00/);
    const machine = page.getByRole('button', {name:/Pulverizador John Deere 4030/});
    assert.equal(await machine.getAttribute('aria-pressed'), 'false');
    await machine.click();
    assert.equal(await machine.getAttribute('aria-pressed'), 'true');
    assert.match(await estimate.innerText(), /640,00/);
    await cost.fill('');
    assert.equal(await estimate.count(), 0);
    await page.getByText('Informe custo não negativo e dias inteiros não negativos.').waitFor();
    assert.equal(await cost.getAttribute('aria-describedby'), 'oee-erro');
    await cost.fill('-1');
    assert.equal(await estimate.count(), 0);
    await cost.fill('0');
    await estimate.waitFor();
    await days.fill('1.5');
    assert.equal(await estimate.count(), 0);
    await days.fill('-1');
    assert.equal(await estimate.count(), 0);
    await days.fill('0');
    await estimate.waitFor();
    assert.match(await estimate.innerText(), /0,00/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'OEE sem overflow em 390 px');
    assert.deepEqual(errors, []);
    console.log('PASS: telemetria isolada, mobile, validação e cálculo de OEE ilustrativo');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
