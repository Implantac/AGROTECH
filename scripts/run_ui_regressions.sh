#!/usr/bin/env bash
# Testes de navegador com cópia temporária e banco de teste isolado.
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/agrotech-ui.XXXXXXXX")"
SERVER_PID=""
cleanup() {
  if [[ -n "$SERVER_PID" ]]; then kill "$SERVER_PID" 2>/dev/null || true; wait "$SERVER_PID" 2>/dev/null || true; fi
  rm -rf "$TMP"
}
trap cleanup EXIT INT TERM

if [[ ! -f "$ROOT/app_static/index.html" || ! -d "$ROOT/node_modules" ]]; then
  echo 'Execute npm ci e npm run build antes dos testes de navegador.' >&2
  exit 1
fi
# Nenhuma base local, credencial, arquivo .env ou configuração externa é copiada.
mkdir -p "$TMP/data"
cp "$ROOT/server.cjs" "$ROOT/package.json" "$TMP/"
cp -R "$ROOT/src" "$ROOT/services" "$ROOT/scripts" "$ROOT/app_static" "$TMP/"
cp "$ROOT/data/agtech_db.clean.template.json" "$TMP/data/"
ln -s "$(cd "$ROOT/node_modules" && pwd -P)" "$TMP/node_modules"
cd "$TMP"
if ! node scripts/seed_test_db.cjs >"$TMP/seed.log" 2>&1; then
  echo "Falha ao preparar o banco isolado de teste." >&2
  exit 1
fi
PORT="$(node -e 'const n=require("net").createServer();n.listen(0,"127.0.0.1",()=>{console.log(n.address().port);n.close()})')"
SECRET="$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
# Não herdar DATABASE_URL nem outras configurações do ambiente do usuário.
env -i PATH="$PATH" HOME="$HOME" NODE_ENV=test PORT="$PORT" AGROTECH_SINGLE_PORT=1 JWT_SECRET="$SECRET" node server.cjs >"$TMP/server.log" 2>&1 &
SERVER_PID=$!
export BASE_URL="http://127.0.0.1:$PORT"
if ! node - "$SERVER_PID" <<'NODE'
const pid = Number(process.argv[2]);
const deadline = Date.now() + 30000;
async function ready() {
  while (Date.now() < deadline) {
    try {
      process.kill(pid, 0);
      const response = await fetch(process.env.BASE_URL + '/api/v1/health', {signal: AbortSignal.timeout(1000)});
      if (response.ok) return;
    } catch (err) {
      if (err.code === 'ESRCH') throw new Error('Servidor de teste encerrou antes de iniciar');
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Timeout aguardando servidor de teste');
}
ready().catch(err => { console.error(err.message); process.exitCode = 1; });
NODE
then
  cat "$TMP/server.log" >&2
  exit 1
fi
for test in test_d2_teclado.cjs test_prioridades_piloto.cjs test_modulos_habilitados.cjs test_fiscal_demonstracao.cjs test_frota_demonstracao.cjs test_credito_demonstracao.cjs test_cadastro_falha.cjs test_senha_provisoria_ui.cjs; do
  echo "▶ $test"
  node "scripts/$test"
done
echo '✓ 8/8 testes de navegador passaram em ambiente isolado.'
