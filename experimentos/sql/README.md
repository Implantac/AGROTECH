# Experimentos locais — não implantar

`recursos_fazenda_somente_leitura.sql` é um modelo experimental de recursos por fazenda, não é migração de produção e não pode ser aplicado remotamente. O teste PGlite cria estrutura sintética e verifica isolamento de leitura e negativa de escrita. A tabela só representa habilitação da fazenda; não concede acesso a usuários, não implementa licença, convites, auditoria, revogação, status de fazenda, versionamento, interface ou autorização de APIs. A política de leitura requer revisão e testes de JWT/RLS reais, gestão de ciclos de vida e comparação de esquema antes de considerar migração de produção.

Não confundir configuração da fazenda com direito individual; a autorização real deve verificar ambos. Não habilitar escrita fiscal por meio deste experimento.

Teste: `node scripts/test_recursos_fazenda_experimental.cjs`.
