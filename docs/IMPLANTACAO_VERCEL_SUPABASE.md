# Preparação de implantação: Vercel e Supabase

## Situação

O projeto Vercel `agrotech` foi criado na equipe `implantacs-projects`, sem vínculo Git e sem deployments. Configuração inicial: Vite, `npm ci`, `npm run build`, saída `app_static`. Isso configura apenas o build do frontend; **não implanta nem adapta o servidor**. A proteção SSO reportada na criação é `all_except_custom_domains`; seu funcionamento deve ser conferido após implantação e não substitui autenticação da aplicação.

Na conexão Supabase disponível não havia projeto identificado como AGROTECH. Não selecionar nem alterar projetos de outras aplicações; é necessário um projeto dedicado explicitamente indicado. Não foi criada tabela, migração, credencial ou conexão. Não foram transferidos dados.

## Bloqueios identificados no código

1. `server.cjs` inicia processos HTTP e abre portas, com segundo listener; isso não é automaticamente uma função Vercel. Requer adaptação para handler serverless ou serviço externo apropriado, sem portas persistentes, com rotas testadas.
2. `loadDb` e `saveDb` em `server.cjs` leem e gravam JSON local síncrono. O filesystem de funções é efêmero e não serve como banco compartilhado e durável. Configurar `DATABASE_URL` não converte essas operações para PostgreSQL: o `dbAdapter` inicializa separadamente.
3. Os bloqueios 503 do stream e de outras rotas de frota são apenas contenção; outras rotas não foram auditadas e não estão prontas para exposição com dados reais. A visibilidade dos módulos na interface não é autorização de backend.
4. As migrações existentes devem ser auditadas: a existência dos arquivos não prova aplicação no Supabase, compatibilidade, isolamento nem políticas RLS. Não aplicá-las automaticamente em um banco existente.
5. O produto possui fluxos demonstrativos. Fiscal, crédito e telemetria não estão homologados para uso real ou conformidade apenas por estarem na nuvem.

## Sequência e critérios de aceite

1. Provisionar projeto Supabase dedicado para desenvolvimento, com região e custos aprovados; manter produção separada. Não enviar senhas ou chaves pela conversa; registrar segredos somente em armazenamento seguro. Confirmar plano e limites antes de criar recursos faturáveis.
2. Definir fronteira de implantação e inventário de endpoints para os três módulos prioritários. Fora do escopo, negar acesso por padrão até revisão. Configurar handler serverless sem inicializar listeners; testes reais de cold start, rotas, erros e limites da plataforma.
3. Desenhar esquema versionado e migrações reversíveis para usuários, tenant, vínculos e registros necessários. Migrar leituras e escritas para transações PostgreSQL, com controle de concorrência, erros explícitos e sem fallback para arquivo em produção. Não copiar dados reais sem autorização e plano de migração/backup.
4. Implementar identidade confiável, verificação de sessão, autorização por papel e isolamento de tenant no servidor e no banco; usar RLS de forma testável quando aplicável. Não expor chave privilegiada ao navegador. Testar usuários de pelo menos dois tenants, acesso anônimo, privilégios e tentativas cruzadas de leitura/escrita.
5. Auditoria de logs, dados pessoais, limites de requisição, segredos e backup/restauração; minimizar informações sensíveis. Manter stream desativado até modelo de dados e controles testados.
6. Ambiente de prévia protegido com dados sintéticos: testar login, módulos prioritários, erros, persistência entre instâncias/reinícios e restauração. Confirmar explicitamente a proteção da URL na Vercel. Build estático isolado não é aplicação completa.
7. Implantação de produção somente depois de CI, testes de segurança e aprovação do responsável. Definir domínio, monitoramento, rollback e política de privacidade. Nenhuma homologação fiscal, bancária ou de hardware é implícita.

## Cuidados operacionais

- Não ligar deploy automático da `main` enquanto a aplicação atual não estiver preparada para exposição.
- Configurar segredos por ambiente; evitar commits, logs e URLs contendo tokens. Rotacionar credenciais expostas.
- Verificar versões Node e dependências tanto no CI quanto na Vercel.
- Atualizar este documento conforme cada etapa for comprovadamente implementada e testada.
