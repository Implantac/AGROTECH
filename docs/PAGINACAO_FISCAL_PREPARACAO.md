# Paginação fiscal — preparação local

O serviço `supabaseFiscal.mjs` admite um cursor validado `{data,id}` para consultar a próxima página, ordenada por data e ID descendentes, limitando cada página a 100 registros mais um para detectar continuação. Ele volta a validar identidade, papel e fazenda em cada chamada; o cursor não é credencial. O serviço também rejeita respostas fora de ordem, duplicadas ou que ultrapassem o cursor. O cursor usa dados públicos do próprio registro e não deve carregar token. Esta mudança não habilita escrita.

A rota HTTP de prévia e a interface experimental agora permitem ir à próxima página, substituindo a página anterior. O teste de navegador cobre a navegação com respostas simuladas. Os testes usam rede simulada e verificam a construção do filtro, não confirmam comportamento do PostgREST hospedado nem do rewrite na Vercel. A rota permanece desligada por padrão e bloqueada em produção. Antes de uso: validar filtro e ordenação com dados sintéticos reais, paginação e limites configurados no Supabase, negações entre tenants e chamadas repetidas. Dados alterados durante a leitura podem mudar a sequência: a paginação não oferece snapshot consistente e não deve ser usada como exportação fiscal completa ou reconciliação sem solução específica. Validar formato, completude e regras com contador antes de uso fiscal.

## Proteção contra redirecionamento

A consulta experimental do navegador recusa redirecionamentos HTTP e não envia Referer. Um teste com rede simulada verifica que uma resposta 302 não encaminha a consulta ou o token ao destino. Cookies de mesma origem não foram desativados, pois a proteção SSO da prévia pode depender deles. Esse teste não valida o SSO real nem substitui a autorização server-side; a rota continua bloqueada em produção.

## Limite defensivo de respostas

As chamadas experimentais de identidade e da consulta fiscal limitam a leitura do corpo remoto, inclusive quando não há Content-Length: respectivamente 256 KiB e 512 KiB. Corpos grandes, UTF-8 inválido e JSON malformado falham sem incluir o conteúdo no erro. Os limites e testes são locais e simulados; podem precisar de ajuste com respostas reais e não constituem mitigação completa de indisponibilidade, autenticação ou isolamento. Escrita e produção permanecem bloqueadas.

A interface experimental também limita o corpo da configuração a 16 KiB e o da consulta a 512 KiB antes de interpretá-los. Respostas acima do limite resultam em indisponibilidade, não em dados parciais. O teste é local com rede simulada; não comprova o comportamento do SSO, do rewrite da Vercel ou do PostgREST real.

A consulta de prévia no navegador encerra a espera após dez segundos e oferece nova tentativa. Trocar de fazenda ou sair cancela a requisição e ignora o resultado antigo; teste de navegador usa relógio e rede simulados. O cancelamento não garante que uma operação remota já iniciada tenha parado; esta rota experimental é somente de leitura.

A busca da configuração da prévia também tem espera máxima de dez segundos e apresenta ação de nova tentativa; não inicia sessão quando a configuração é indisponível. Respostas antigas são descartadas. O teste é local e simulado, sem comprovar comportamento de infraestrutura ou login em produção.
