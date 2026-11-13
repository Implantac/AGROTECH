# Delegação por fazenda — contrato experimental local

A função `avaliarDelegacao` é um protótipo de política, **não está conectada a APIs, banco, interface ou Auth** e não autoriza nenhuma operação em produção. Os valores de entrada devem vir exclusivamente de fontes confiáveis consultadas no servidor; aceitar esses campos do navegador permitiria forjar permissões. Nenhum fluxo de convite ou liberação foi implementado.

Política inicial conservadora para revisão: proprietário com vínculo ativo pode convidar gestor, operador e contador em sua própria fazenda ativa; não pode provisionar outro proprietário ou administrador pela função experimental. Administrador global ativo e com MFA verificado pode operar em qualquer fazenda ativa. Habilitação de tela exige módulo do escopo inicial e habilitação prévia para a fazenda. O fluxo de habilitar usuários individuais, papéis por ação, limites das concessões, revogação e outras operações ainda precisa ser especificado e implementado.

Os dados de vínculo, sessão, status global, MFA, habilitação contratual e status da fazenda devem ser verificados no servidor e atualizados imediatamente antes da operação. É necessário tratar concorrência, revogação, auditoria transacional, abuso, falha de serviços e bypass de políticas; testes unitários não comprovam nenhum desses pontos. Não confiar apenas nesta função como fronteira de segurança. Fazer testes com JWT e Postgres reais e revisão independente antes de disponibilizar qualquer rota.

Teste local: `node scripts/test_delegacao_fazenda.mjs`. Abrange sessão, vínculo, fazenda, escopo, MFA e tentativas negadas, com valores simulados; não testa Auth, RLS nem endpoints reais. Não altera dados nem desbloqueia escrita fiscal.
