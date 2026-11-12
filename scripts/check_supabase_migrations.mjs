// Valida nomes locais e, opcionalmente, compara versões a uma lista remota fornecida.
// Não verifica equivalência SQL/esquema nem executa migrações.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function validarVersoesLocais(files) {
  const migracoes = files.filter(f => f.endsWith('.sql'));
  if (!migracoes.length) throw new Error('Nenhuma migração local encontrada.');
  const parsed = migracoes.map(f => {
    const m = /^(\d{14})_([a-z][a-z0-9_]*)\.sql$/.exec(f);
    if (!m) throw new Error(`Nome de migração inválido: ${f}`);
    return { version: m[1], name: m[2] };
  });
  if (new Set(parsed.map(r=>r.version)).size !== parsed.length) throw new Error('Versão local duplicada.');
  return parsed.sort((a,b)=>a.version.localeCompare(b.version));
}
export function compararHistoricos(local, remoto) {
  if (!Array.isArray(remoto)) throw new Error('A lista remota deve ser um array de objetos com version e name.');
  if (remoto.some(r => !r || typeof r.version !== 'string' || !/^\d{14}$/.test(r.version) || typeof r.name !== 'string' || !/^[a-z][a-z0-9_]*$/.test(r.name)))
    throw new Error('Histórico remoto inválido.');
  if (new Set(remoto.map(r=>r.version)).size !== remoto.length) throw new Error('Versão remota duplicada.');
  const localMap = new Map(local.map(r=>[r.version,r.name]));
  const remoteMap = new Map(remoto.map(r=>[r.version,r.name]));
  return { somenteLocal: local.filter(r=>!remoteMap.has(r.version)), somenteRemoto: remoto.filter(r=>!localMap.has(r.version)),
    nomesDivergentes: local.filter(r=>remoteMap.has(r.version) && remoteMap.get(r.version)!==r.name) };
}
async function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--remote-list')) throw new Error('Uso: node scripts/check_supabase_migrations.mjs [--remote-list arquivo.json]');
  const local = validarVersoesLocais(await readdir(path.join(root,'supabase/migrations')));
  console.log(`${local.length} migrações locais com nomes e versões válidos.`);
  if (!args.length) { console.log('Histórico remoto NÃO verificado; SQL e esquema não foram comparados.'); return; }
  const remoto = JSON.parse(await readFile(args[1], 'utf8'));
  const resultado = compararHistoricos(local,remoto);
  console.log(JSON.stringify(resultado,null,2));
  if (Object.values(resultado).some(x=>x.length)) throw new Error('Históricos divergentes. Não aplicar automaticamente.');
  console.log('Versões e nomes correspondem. Conteúdo SQL e esquema NÃO foram verificados.');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(err=>{console.error(err.message);process.exitCode=1;});
