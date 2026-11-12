# OFX: contrato de prévia e limites

A interface Fiscal/LCDPR usa o conteúdo OFX apenas para gerar sugestões demonstrativas. O texto enviado no editor é transmitido ao servidor da instalação; não utilize dados bancários reais nesse fluxo sem uma avaliação de segurança e privacidade.

`POST /api/v1/financeiro/ofx/importar` retorna transações e classificações por palavras-chave. A extração, os valores e as categorias precisam de revisão: o parser não foi homologado para todos os bancos e formatos, e o resultado não constitui escrituração.

`POST /api/v1/financeiro/ofx/conciliar` gera objetos de sugestão Q100 na resposta, **sem gravá-los no livro caixa** e sem validação fiscal. A resposta contém `statusIntegracao: "PREVIA_NAO_INTEGRADA"` e `integrado: false`; cada sugestão também usa `statusIntegracao: "PREVIA_NAO_INTEGRADA"`.

## Mudança incompatível para consumidores da API

O status anterior `INTEGRADO_AO_LIVRO_CAIXA_SPED` e o status por registro `PRONTO_PARA_LIVRO_CAIXA` foram substituídos porque afirmavam uma integração ou prontidão que o fluxo não realiza. Clientes que comparavam esses valores devem ser atualizados; sucesso HTTP ou `sucesso: true` significa apenas que sugestões foram geradas, não que houve persistência, transmissão ou conformidade fiscal. Não há migração automática para consumidores externos.
