// Fronteira temporária: a API legada não está pronta para execução serverless
// nem para dados reais. Nunca importar server.cjs ou acessar banco aqui.
export default function handler(_req, res) {
  res.statusCode = 503;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify({
    sucesso: false,
    codigo: 'API_INDISPONIVEL',
    mensagem: 'API indisponível nesta implantação. A integração segura está em preparação.',
  }));
}
