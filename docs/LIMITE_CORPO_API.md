# Proteção básica de corpo JSON

As rotas que usam `parseRequestBody` aceitam no máximo 1 MiB (1.048.576 bytes) no corpo da requisição. Valores maiores retornam HTTP 413; JSON malformado retorna HTTP 400 sem executar o processamento da rota. O limite considera bytes UTF-8, inclusive em requisições chunked. Corpo vazio continua sendo tratado como `{}`. Erros síncronos inesperados nos callbacks geram HTTP 500 sem repetição da operação nem detalhes internos na resposta.

**Compatibilidade:** clientes que enviavam mais de 1 MiB, inclusive OFX após codificação JSON, precisam dividir ou reduzir o conteúdo. Isto não é substituto para autenticação, autorização, rate limiting, limites de conexão no proxy, limites de uploads específicos, nem garante segurança de todas as rotas: aplica-se apenas aos caminhos que utilizam esse helper. Não há garantia de que outras entradas ou operações sejam seguras.
