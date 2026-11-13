# Experimentos locais — não implantar

`recursos_fazenda_somente_leitura.sql` é um modelo experimental de recursos por fazenda, não é migração de produção e não pode ser aplicado remotamente. O teste PGlite cria estrutura sintética e verifica isolamento de leitura e negativa de escrita. A tabela só representa habilitação da fazenda; não concede acesso a usuários, não implementa licença, convites, auditoria, revogação, status de fazenda, versionamento, interface ou autorização de APIs. A política de leitura requer revisão e testes de JWT/RLS reais, gestão de ciclos de vida e comparação de esquema antes de considerar migração de produção.

Não confundir configuração da fazenda com direito individual; a autorização real deve verificar ambos. Não habilitar escrita fiscal por meio deste experimento.

`auditoria_recursos_experimental.sql` adiciona um trigger de auditoria transacional à tabela experimental. O teste local verifica eventos, rollback e bloqueio aos papéis simulados. É apenas prova de conceito: o proprietário do banco pode alterar ou apagar a trilha, `auth.uid()` precisa vir de JWT efetivamente validado (no teste é simulado), não há armazenamento independente, retenção, leitura autorizada, monitoramento, correlação, garantia de identidade para operações privilegiadas nem auditoria de falhas ou de outros fluxos. Antes de considerar produção, definir modelo de ameaça, ator e procedimentos de recuperação, controle de acesso a logs e revisão independente. O SQL não habilita escrita ou acesso administrativo.

Testes: `node scripts/test_recursos_fazenda_experimental.cjs` e `node scripts/test_auditoria_recursos_experimental.cjs`.
