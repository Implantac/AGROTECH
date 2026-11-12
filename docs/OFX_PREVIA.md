# OFX: contrato de prévia e limites

A interface Fiscal/LCDPR usa o conteúdo OFX apenas para gerar sugestões demonstrativas. O texto enviado no editor é transmitido ao servidor da instalação; não utilize dados bancários reais nesse fluxo sem uma avaliação de segurança e privacidade.

`POST /api/v1/financeiro/ofx/importar` retorna transações e classificações por palavras-chave. A extração, os valores e as categorias precisam de revisão: o parser não foi homologado para todos os bancos e formatos, e o resultado não constitui escrituração.

`POST /api/v1/financeiro/ofx/conciliar` gera objetos de sugestão Q100 na resposta, **sem gravá-los no livro caixa** e sem validação fiscal. A resposta contém `statusIntegracao: "PREVIA_NAO_INTEGRADA"` e `integrado: false`; cada sugestão também usa `statusIntegracao: "PREVIA_NAO_INTEGRADA"`.

## Mudança incompatível para consumidores da API

O status anterior `INTEGRADO_AO_LIVRO_CAIXA_SPED` e o status por registro `PRONTO_PARA_LIVRO_CAIXA` foram substituídos porque afirmavam uma integração ou prontidão que o fluxo não realiza. Clientes que comparavam esses valores devem ser atualizados; sucesso HTTP ou `sucesso: true` significa apenas que sugestões foram geradas, não que houve persistência, transmissão ou conformidade fiscal. Não há migração automática para consumidores externos.

## Validação mínima do parser

Cada bloco `STMTTRN` deve estar fechado e conter data de calendário válida (`DTPOSTED`), valor decimal completo com até duas casas (`TRNAMT`) e `FITID` não vazio e único no extrato. Blocos incompletos, datas inválidas, valores fora do limite numérico e identificadores ausentes ou duplicados retornam HTTP 400 sem prévia parcial. O parser aceita vírgula ou ponto como separador decimal; valores com mais de duas casas são rejeitados em vez de arredondados silenciosamente.

Para não sugerir uma precisão não medida, `classificacaoAutomatica.confiancaPct` agora é `null`, em vez de um valor fixo de 95%. Banco desconhecido é identificado como tal, e regras de categoria são aplicadas apenas quando o sinal da transação corresponde ao tipo da regra. Consumidores que dependiam dos valores anteriores devem tratar `null` e os novos erros. Essas verificações não garantem cobertura completa do padrão OFX, fidelidade das categorias nem conformidade fiscal.

## Validação de pedidos diretos de sugestões Q100

A API de conciliação exige `matriculaImovel`, `cnpjCpfTitular` e uma lista não vazia de transações. CPF/CNPJ é verificado apenas quanto ao formato e à quantidade de dígitos, não à validade cadastral. São rejeitados campos vazios, datas inválidas, valores não numéricos ou com mais de duas casas, classificações incompatíveis com o sinal e identificadores repetidos ou que se tornam iguais ao serem truncados para 15 caracteres. A resposta de erro é HTTP 400 e não contém prévia parcial; o saldo é calculado em centavos inteiros.

Isto é uma mudança de contrato: pedidos que omitiam imóvel ou CPF/CNPJ, ou enviavam transações incompletas, devem ser corrigidos pelo consumidor. Essas verificações não substituem validação fiscal, persistência ou autenticação e autorização adequadas.
