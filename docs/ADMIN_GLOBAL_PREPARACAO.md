# Administrador global — preparação, não habilitada

## Estado

O administrador global solicitado ainda **não existe**. A estrutura equivalente à migração experimental `20261112200148_agrotech_admin_global_preparacao.sql` foi aplicada em produção após autorização expressa; no histórico remoto está registrada como `20261112200148 agrotech_admin_global_preparacao`. O arquivo local foi renomeado para corresponder à versão remota; confira o histórico antes de qualquer implantação. Ela só cria um registro privado, inicialmente vazio, com novos registros inativos por padrão. Mesmo se um registro for ativado manualmente, ele **não concede acesso algum**: não altera políticas dos tenants, não cria contas, nem oferece funções de leitura, autenticação ou administração. Não há auditoria implementada para esse registro.

## Acesso previsto e limites

O objetivo é administrar usuários e fazendas da plataforma, inclusive operações entre tenants, mediante autorização verificável no servidor. Isso não implica conceder privilégios de proprietário do banco, Supabase, Vercel ou GitHub, nem expor chave secreta ao navegador. Necessidades administrativas por módulo devem ser enumeradas e testadas; permissões devem ser limitadas ao necessário, com confirmação adicional para ações críticas.

## Antes de ativar

1. Validar em Supabase isolado as migrações, JWT, políticas RLS e acesso de dois ou mais tenants. Confirmar backup e recuperação antes de qualquer alteração de produção.
2. Implementar login real, gerenciamento de sessão e MFA para administradores; falhar fechado quando MFA, sessão ou vínculo não estiverem válidos. Não aceitar a senha exposta na conversa; usar convite/definição privada de senha e exigir MFA.
3. Implementar autorização global no backend, sem confiar em flags do navegador ou em metadados que o usuário pode alterar. Acesso entre tenants deve ser explícito em cada operação e coberto por testes negativos. Não usar papéis privilegiados de banco como credenciais do usuário.
4. Implementar provisionamento e revogação por canal administrativo seguro, com autenticação forte e procedimento inicial de bootstrap documentado e revisado. Definir aprovação, recuperação, substituição e saída de emergência, evitando bloqueio do último administrador.
5. Implementar trilha de auditoria independente e resistente a alterações para concessões, revogações, acessos entre tenants e operações sensíveis; registrar ator, ação, alvo, horário e resultado, nunca senhas, tokens ou dados fiscais desnecessários. Definir retenção, acesso aos logs e monitoramento.
6. Revisar todas as APIs e módulos legados: hoje não há como garantir que um único papel assegure acesso completo ou isolamento consistente.
7. Validar especificamente concessão indevida, revogação com sessão ativa, acesso cruzado autorizado e negado, falhas de serviço, replay, MFA e testes de regressão; revisão independente antes de produção.

O teste `node scripts/test_supabase_admin_preparacao.cjs` usa PostgreSQL PGlite com `auth.uid()` e papéis simulados. Ele verifica apenas que o registro começa vazio, é inativo por padrão, é inacessível a papéis de navegador e não modifica isolamento de tenants. Isso não comprova segurança ou funcionamento no Supabase real.

## Verificação experimental com MFA

A migração local `20261112210000_agrotech_verificar_admin_global.sql` **ainda não foi aplicada**. Ela prepara uma função `SECURITY DEFINER`, com `search_path` fixo e sem parâmetro de usuário, que retorna somente se o usuário do JWT tem registro global ativo e nível de autenticação `aal2`. A execução é concedida apenas ao papel autenticado; não libera a tabela privada, operações administrativas, bypass RLS nem acesso entre fazendas. Depende de o Supabase validar o JWT e preencher `auth.uid()` e `auth.jwt()` corretamente. Deve ser revisada e testada com Auth/PostgREST reais, inclusive revogação, antes de uso; não pressupõe que qualquer usuário já tenha MFA configurado.

`src/services/supabaseAdminGlobal.mjs` prepara o uso server-side: primeiro valida o token pelo Auth e depois chama a RPC com o mesmo JWT, recusando erros ou respostas inválidas. Não está conectado a rotas, não é um sistema de provisionamento e não estabelece uma sessão master. `scripts/test_supabase_admin_mfa.cjs` e `scripts/test_supabase_admin_global.mjs` usam respectivamente PGlite e rede simulada; não são validação real de MFA, JWT ou segurança do Supabase hospedado. Auditoria, provisionamento e autorização de operações continuam pendentes.

## Rota de status administrativo experimental

`GET /api/v1/admin/preview-status` é uma verificação sem dados administrativos ou operações de escrita. Requer JWT no cabeçalho, não aceita parâmetros de usuário, e consulta Auth e RPC com o mesmo token. Está desativada por padrão e retorna 503 em produção, mesmo com a flag ativa; só pode funcionar com `VERCEL_ENV=preview` e `AGROTECH_ADMIN_PREVIEW=1`. A flag não foi configurada e a RPC correspondente não está aplicada. A resposta positiva significa apenas que a verificação retornou verdadeiro, não concede acesso a outras rotas e não prova MFA ou RLS em produção. Teste local HTTP `node scripts/test_admin_preview_http.mjs` usa Auth e RPC simulados; o rewrite Vercel real permanece sem comprovação.
