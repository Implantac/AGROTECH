import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../src/index.css',import.meta.url),'utf8');
function token(name) { const m=css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`)); assert.ok(m,`Token ausente: ${name}`);return m[1]; }
function luminancia(hex){ const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]; }
function contraste(a,b){const [x,y]=[luminancia(a),luminancia(b)].sort((m,n)=>m-n);return (y+.05)/(x+.05);}
for(const cor of ['emerald','green','sky','blue','amber','rose','red','violet','purple']) {
 const a=contraste(token(`${cor}-700`),token(`${cor}-50`));
 assert.ok(a>=4.5,`${cor}-700 sobre ${cor}-50: ${a.toFixed(2)}`);
 const b=contraste('#ffffff',token(`${cor}-500`));
 assert.ok(b>=4.5,`branco sobre ${cor}-500: ${b.toFixed(2)}`);
}
assert.ok(contraste('#ffffff','#426d58')>=4.5);
const gradiente=css.match(/\.agro-grad-sun\s*\{[^}]*linear-gradient\([^)]*(#[0-9a-f]{6})[^)]*(#[0-9a-f]{6})/i);
assert.ok(gradiente, 'Gradiente de ação não encontrado');
for (const cor of gradiente.slice(1)) assert.ok(contraste('#ffffff',cor)>=4.5, `Ação branca sobre ${cor}`);
assert.ok(contraste('#a3b9a9','#283e35')>=4.5);
console.log('OK: contrastes selecionados da paleta >= 4,5:1; não substitui auditoria completa das telas.');
