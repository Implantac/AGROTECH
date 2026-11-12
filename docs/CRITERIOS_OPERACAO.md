# Critérios para entrada em operação

**Decisão atual: NÃO LIBERADO para dados reais ou pilotos operacionais.** As telas são demonstrativas e a integração de produção não está concluída. O projeto Supabase já contém três migrações preliminares autorizadas; isso não significa que a aplicação esteja integrada.

## Bloqueadores, na ordem sugerida

1. **Recuperação:** confirmar política de backup, fazer e comprovar restauração em ambiente separado. Definir responsáveis, retenção, RPO e RTO. O usuário informou que existe backup e que a restauração foi testada e conferida em ambiente separado. Essa declaração ainda não foi verificada independentemente; registrar evidência, data, escopo e responsáveis.
2. **Identidade e autorização:** integrar Supabase Auth ao aplicativo, implementar MFA, recuperação de acesso e revogação; implementar provisionamento e papel de administrador global com auditoria. O usuário master solicitado ainda não existe e o registro global atual não concede acesso.
3. **Isolamento e testes reais:** testar ao menos dois usuários e duas fazendas, papéis permitidos e negados, anônimo, revogação e acesso cruzado com JWT real e PostgREST. Não usar dados de clientes. Validar o método e o ambiente antes de criar dados de teste em produção.
4. **Dados e APIs:** substituir persistência JSON e APIs legadas por serviços serverless/autorizados; proteger todas as rotas utilizadas. A escrita fiscal por usuários autenticados foi bloqueada diretamente no banco; a rota serverless também permanece bloqueada. É necessário projetar e validar uma alternativa segura antes de habilitar gravações. Falta auditoria, idempotência, paginação e reconciliação.
5. **Fiscal, crédito e telemetria/OEE:** validar o escopo efetivamente operável, distinguir demonstrações, conferir regras e obter homologação aplicável antes de uso fiscal ou decisões financeiras. Não apresentar telemetria simulada como real.
6. **Publicação e operação:** validar CI e preview protegida com roteamento real; resolver implantação de produção; configurar segredos sem expô-los, observabilidade, alertas, limites distribuídos e resposta a incidentes. Testar restauração e rollback; publicar somente após aprovação explícita.

## Evidências disponíveis e suas limitações

Os testes de RLS são locais em PGlite com usuários simulados; testes da interface e Auth usam mocks. Consultas ao catálogo real confirmaram RLS e permissões instaladas, não o comportamento de JWT/RLS de ponta a ponta. O comparador `node scripts/check_supabase_migrations.mjs --remote-list arquivo.json` compara apenas nomes e versões de uma lista obtida separadamente do projeto; não compara conteúdo SQL nem esquema, e não obtém dados remotamente. Sem `--remote-list` verifica somente os arquivos locais. Nunca usar um retrato antigo como prova do estado atual.

A aprovação de entrada em operação requer evidências atuais dos itens acima, responsáveis definidos e revisão de segurança. Não utilizar a senha que foi exposta na conversa; credenciais GitHub também devem ser rotacionadas.

## Teste de leitura com JWT real — preparado, não executado

`node scripts/validar_supabase_isolamento_real.mjs` só faz leituras em Auth e PostgREST, exige dois usuários e duas fazendas distintas, cada um com um lançamento sintético visível, e verifica que cada usuário não lê o lançamento do outro. Variáveis necessárias: `SUPABASE_TESTE_URL`, `SUPABASE_TESTE_PUBLIC_KEY`, `SUPABASE_TESTE_TOKEN_A`, `SUPABASE_TESTE_TOKEN_B`, `SUPABASE_TESTE_TENANT_A`, `SUPABASE_TESTE_TENANT_B`, `SUPABASE_TESTE_REGISTRO_A`, `SUPABASE_TESTE_REGISTRO_B` e `SUPABASE_TESTE_CONFIRMACAO=SOMENTE_DADOS_SINTETICOS`. Usar injeção segura no ambiente de execução, não salvar tokens em arquivos ou comandos, histórico, logs ou chat. Exige chaves publicáveis modernas; não usar chave secret ou service role.

O script não cria nem remove usuários, dados ou vínculos; não testa escrita, revogação, privilégios de administrador, API Vercel, rotas legadas ou autenticação de interface. Os próprios vínculos e lançamentos precisam ser criados por procedimento seguro previamente aprovado. O teste unitário usa mocks e não comprova a operação remota. O validador só foi testado com mocks.
