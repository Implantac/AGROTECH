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
