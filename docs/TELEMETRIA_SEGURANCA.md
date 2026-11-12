# Streaming de telemetria: bloqueio preventivo

`/api/v1/telemetria/stream` retorna HTTP 503 para todos os métodos, inclusive com credenciais válidas. Antes, enviava frota do banco e localização sem autenticação ou isolamento por tenant. O bloqueio não consulta dados nem abre SSE. A interface mantém somente simulação local e não tenta se conectar.

**Mudança incompatível:** consumidores SSE devem tratar 503. Não habilitar novamente antes de implementar autenticação, autorização por papel, isolamento de dados de cada tenant no banco, revogação/expiração de acesso em conexões longas e testes cruzados de tenants com dados reais segregados. A interface atual usa EventSource, que não envia automaticamente um cabeçalho Bearer; qualquer reconexão deverá usar mecanismo seguro apropriado, sem tokens na URL.

Este bloqueio protege apenas o endpoint indicado, não toda a API de frota. Outras rotas e gravações também precisam de auditoria. Não utilizar dados reais nem expor o sistema até corrigir e testar os fluxos relevantes.

## Contenção adicional de dados globais

Enquanto o modelo não garante tenant em todas as leituras e gravações, retornam também HTTP 503, para todos os usuários: `/api/v1/frota`, `/api/v1/frota/manutencao/gatilhos-preditivos`, `/api/v1/erp/telemetria/ingest`, `/api/v1/gis/spatial-query`, `/api/v1/telemetria/iot/buffer` e `/api/v1/telemetria/iot/status`. Métodos diferentes de OPTIONS são bloqueados; OPTIONS permanece o preflight CORS global e não lê nem grava dados. Isso interrompe ingestão, cadastro, consulta espacial e manutenção dessas rotas inclusive para usuários legítimos. A consulta espacial também contém talhões; desativá-la bloqueia toda a consulta, não apenas a parte de frota.

O bloqueio também evita a sobrescrita de máquinas pela mesma tag entre tenants e a inclusão de `tenantId` arbitrário dentro de frames. Testes exercitam anônimo, token inválido, administrador e dois tenants, diferentes métodos e comprovam que banco e buffer não foram modificados pelas requisições. Isto **não é implementação de autorização ou isolamento** e não cobre outras rotas que possam acessar dados sensíveis. Revisar todas as rotas e o modelo antes de exposição ou uso com dados reais.
