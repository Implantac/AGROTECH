const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { TEST_PASSWORD } = require('./seed_test_db.cjs');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:3000', { waitUntil: 'networkidle' });
    await page.click('header button:has-text("Entrar")');
    await page.fill('input[placeholder="produtor@superagtech.com.br"]', 'admin@superagtech.com.br');
    await page.fill('input[placeholder="Sua senha segura"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    const menu = page.getByRole('button', { name: 'Abrir menu de módulos' });
    await menu.waitFor();
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    await page.keyboard.press('Tab');
    await menu.focus();
    const style = await menu.evaluate(el => ({ visible: el.matches(':focus-visible'), outline: getComputedStyle(el).outlineStyle, width: getComputedStyle(el).outlineWidth }));
    assert.equal(style.visible, true);
    assert.equal(style.outline, 'solid');
    assert.equal(style.width, '3px');
    await page.keyboard.press('Enter');
    const opened = page.getByRole('button', {name: 'Fechar menu de módulos'});
    await opened.waitFor();
    assert.equal(await opened.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-modulos');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.querySelector('#menu-modulos').contains(document.activeElement)), true);
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.equal(await menu.evaluate(el => document.activeElement === el), true);
    await page.keyboard.press('Enter');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.waitForTimeout(200);
    assert.equal(await page.locator('button[aria-controls="menu-modulos"]').getAttribute('aria-expanded'), 'false');
    console.log('PASS: indicador de foco, aria-expanded, abertura por Enter, foco no menu, Tab, Escape, retorno de foco e mudança para desktop');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
