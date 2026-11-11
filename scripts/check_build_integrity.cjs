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
process.exit(0);
