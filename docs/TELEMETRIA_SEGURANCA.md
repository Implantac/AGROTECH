# Streaming de telemetria: bloqueio preventivo

`/api/v1/telemetria/stream` retorna HTTP 503 para todos os métodos, inclusive com credenciais válidas. Antes, enviava frota do banco e localização sem autenticação ou isolamento por tenant. O bloqueio não consulta dados nem abre SSE. A interface mantém somente simulação local e não tenta se conectar.

**Mudança incompatível:** consumidores SSE devem tratar 503. Não habilitar novamente antes de implementar autenticação, autorização por papel, isolamento de dados de cada tenant no banco, revogação/expiração de acesso em conexões longas e testes cruzados de tenants com dados reais segregados. A interface atual usa EventSource, que não envia automaticamente um cabeçalho Bearer; qualquer reconexão deverá usar mecanismo seguro apropriado, sem tokens na URL.

Este bloqueio protege apenas o endpoint indicado, não toda a API de frota. Por exemplo, `GET /api/v1/frota` ainda retorna dados sem isolamento; outras rotas e gravações também precisam de auditoria. Não utilizar dados reais nem expor o sistema até corrigir e testar os fluxos relevantes.
