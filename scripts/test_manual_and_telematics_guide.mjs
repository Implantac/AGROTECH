#!/usr/bin/env node
// Apenas verificações estáticas de sinalização; não validam conteúdo técnico legado.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=pathName=>fs.readFileSync(path.join(base,pathName),'utf8');
const legacy=read('MANUAL_IMPLANTACAO_E_USO_AGROTECH.md');
const html=read('MANUAL_ILUSTRADO_AGROTECH.html');
const modal=read('src/components/ManualImplantacaoOperacionalModal.tsx');
const app=read('src/App.tsx');
assert.match(legacy,/DOCUMENTO LEGADO — NÃO HOMOLOGADO/);
assert.match(html,/Documento legado não homologado/);
assert.match(modal,/Guia da demonstração/);
assert.match(modal,/não são homologadas/);
assert.doesNotMatch(modal,/Vista Frontal do Conector Macho/);
assert.match(app,/ManualImplantacaoOperacionalModal/);
assert.match(app,/Abrir manual e guias/);
console.log('PASS: sinalização dos documentos legados e presença do guia demonstrativo; conteúdo técnico não validado.');
