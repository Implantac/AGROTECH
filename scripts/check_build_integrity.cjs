#!/usr/bin/env node
/**
 * ============================================================================
 * AGROTECH - VERIFICADOR DE INTEGRIDADE DO BUILD (app_static)
 * ============================================================================
 * O diretorio app_static/ NAO e versionado (decisao de seguranca da v0.1.0).
 * Em consequencia, um diretorio local ja ocorreu com MISTURA de builds:
 * chunks referenciavam arquivos ausentes (404) e o modulo Fiscal/LCDPR
 * falhava em producao com "Falha Temporaria ao Carregar o Modulo".
 *
 * Este script varre todos os arquivos de texto do build e confere se todo
 * asset com hash referenciado (padrao nome-XXXXXXXX.ext, o formato do Vite)
 * existe fisicamente. Roda no CI apos `npm run build` e falha o pipeline
 * qualquer dia em que o build ficar inconsistente.
 *
 * USO: node scripts/check_build_integrity.cjs  (ou .mjs via npm)
 * ============================================================================
 */
'use strict';

const fs = require('fs');
const path = require('path');

const BASE_DIR = path.resolve(__dirname, '..');
const BUILD_DIR = path.join(BASE_DIR, 'app_static');

if (!fs.existsSync(BUILD_DIR)) {
  console.error('[ERRO] app_static/ nao existe. Rode `npm run build` antes da verificacao.');
  process.exit(1);
}

const EXTENSOES_TEXTO = new Set(['.html', '.js', '.css', '.mjs', '.json', '.webmanifest', '.txt']);
const EXTENSOES_ASSET = 'js|css|webp|png|jpe?g|gif|svg|ico|woff2?|ttf|otf|mp4|webm';
// Asset com hash do Vite: nome-XXXXXXXX.ext (hash tipico de 6+ caracteres).
const PADRAO_ASSET_COM_HASH = new RegExp(`[A-Za-z0-9_][A-Za-z0-9_.]*-[A-Za-z0-9_-]{6,}\\.(?:${EXTENSOES_ASSET})\\b`, 'g');

const arquivosTextos = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (EXTENSOES_TEXTO.has(path.extname(entry.name).toLowerCase())) arquivosTextos.push(full);
  }
})(BUILD_DIR);

const referenciados = new Set();
const ausentes = new Map(); // asset -> [arquivos que o referenciam]

for (const file of arquivosTextos) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  // Ignora URLs remotas e data URIs: so interessam referencias locais.
  text = text.replace(/https?:\/\/[^\s"'`)]+/g, '').replace(/data:[^\s"'`)]+/g, '');
  for (const m of text.matchAll(PADRAO_ASSET_COM_HASH)) {
    const asset = m[0];
    referenciados.add(asset);
    const existe =
      fs.existsSync(path.join(BUILD_DIR, 'assets', asset)) ||
      fs.existsSync(path.join(BUILD_DIR, asset));
    if (!existe) {
      const origem = path.relative(BASE_DIR, file);
      if (!ausentes.has(asset)) ausentes.set(asset, []);
      if (!ausentes.get(asset).includes(origem)) ausentes.get(asset).push(origem);
    }
  }
}

if (ausentes.size > 0) {
  console.error('❌ INTEGRIDADE DO BUILD QUEBRADA — assets referenciados e ausentes:');
  for (const [asset, origens] of ausentes) {
    console.error(`   • ${asset}`);
    for (const o of origens) console.error(`       referenciado em: ${o}`);
  }
  console.error('\nCausa provavel: mistura de builds em app_static/. Rode `npm run build` limpo.');
  process.exit(1);
}

console.log(`✓ Integridade do build OK: ${referenciados.size} assets com hash referenciados, todos presentes em app_static/.`);

// ============================================================================
// GUARDAS DE REGRESSÃO DE DESIGN (pacote D1) — falham o CI se reaparecerem.
// 1) Overrides de cor por baixo do JSX ([class~=] / [class*=] com !important)
//    quebram o contrato "o que está no JSX é o que aparece na tela".
// 2) Google Fonts CDN contradiz o PWA offline-first (fontes sao auto-hospedadas
//    em public/fonts/ e referenciadas por /fonts/*.woff2).
// 3) Texto de UI abaixo do piso de12px (micro-tipografia reprovada na auditoria).
// 4) Todo url('/fonts/*.woff2') do CSS precisa existir em public/fonts/.
// ============================================================================
const falhasGuard = [];

const caminhoCss = path.join(BASE_DIR, 'src', 'index.css');
const cssSrc = fs.readFileSync(caminhoCss, 'utf8');
if (/\[class[~*]=/.test(cssSrc)) {
  falhasGuard.push('src/index.css contém regras de override [class~=]/[class*=] — faça o bake dos hex no JSX e remova a regra.');
}

const fontesCdn = [];
for (const rel of ['index.html', 'src/index.css']) {
  const txt = fs.readFileSync(path.join(BASE_DIR, rel), 'utf8');
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(txt)) fontesCdn.push(rel);
}
if (fontesCdn.length) {
  falhasGuard.push(`Referência a Google Fonts CDN em: ${fontesCdn.join(', ')} — use as fontes auto-hospedadas em public/fonts/.`);
}

const tamanhosProibidos = /text-\[(8|9|10|11)px\]/;
(function walkSrc(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSrc(full);
    else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) {
      const txt = fs.readFileSync(full, 'utf8');
      if (tamanhosProibidos.test(txt)) {
        falhasGuard.push(`Texto abaixo de12px em ${path.relative(BASE_DIR, full)} — piso tipográfico D0/D1.`);
      }
    }
  }
})(path.join(BASE_DIR, 'src'));

for (const m of cssSrc.matchAll(/url\('\/fonts\/([^']+\.woff2)'\)/g)) {
  if (!fs.existsSync(path.join(BASE_DIR, 'public', 'fonts', m[1]))) {
    falhasGuard.push(`Fonte referenciada ausente: public/fonts/${m[1]}`);
  }
}

if (falhasGuard.length) {
  console.error('\n❌ GUARDAS DE DESIGN (D1) VIOLADAS:');
  for (const f of falhasGuard) console.error(`   • ${f}`);
  process.exit(1);
}
console.log('✓ Guardas D1 OK: sem overrides de cor, fontes auto-hospedadas, piso de12px, woff2 completos.');
process.exit(0);
