> **Prévia fiscal — atualização:** existe conexão experimental do painel ao gerenciador Supabase, somente quando `VITE_FISCAL_PREVIEW=true` no build e o servidor responde à configuração de prévia. A configuração e a leitura exigem `VERCEL_ENV=preview` e `AGROTECH_FISCAL_PREVIEW=1`; em produção retornam 503 independentemente da flag. As flags não foram configuradas nesta alteração. A tela principal continua demonstrativa, não equivale a login global ou uso de produção. Nenhum teste real de JWT/RLS ou roteamento Vercel foi concluído. Esta nota substitui descrições antigas abaixo sobre a ausência de ligação entre componentes.

> **Backup:** o usuário informou que existe backup e que já houve restauração e conferência em ambiente separado. Não obtivemos evidência independente de data, conteúdo ou resultado. Referências anteriores a backup não confirmado devem ser lidas com essa ressalva.

> **Contenção adicional aplicada:** a migração `20261112201246_agrotech_bloqueio_escrita_fiscal.sql` revogou INSERT e UPDATE fiscal do papel `authenticated` no projeto de produção. A leitura autorizada por RLS permanece. Não foram liberadas outras operações ou a aplicação para produção. As descrições abaixo sobre permissões de escrita são históricas e foram substituídas por esta contenção.

> **Atualização de produção:** após autorização expressa, as três estruturas preliminares foram aplicadas ao projeto Supabase de produção `qymsqhalzyeppamtvtjz`. O histórico remoto registra `20261112200130 agrotech_tenants_base`, `20261112200142 agrotech_lcdpr_base` e `20261112200148 agrotech_admin_global_preparacao`; os nomes e versões dos arquivos locais foram alinhados ao histórico remoto. Isso não comprova ausência de divergências futuras: confira o histórico e o esquema antes de qualquer implantação. Esta nota prevalece sobre referências antigas abaixo a migrações não aplicadas. Backup e recuperação não foram confirmados.
>
> RLS foi observada como habilitada nas quatro tabelas, mas Auth/JWT, isolamento real entre tenants e fluxos de usuário não foram testados. Embora a rota serverless de escrita esteja bloqueada, o PostgREST concede INSERT e UPDATE em colunas fiscais a usuários autenticados que satisfaçam as políticas de proprietário/gestor. Não provisionar vínculos nem dados reais antes de validar acesso e auditoria. A integração continua incompleta.

# Preparação de implantação: Vercel e Supabase

## Situação

O projeto Vercel `agrotech` está vinculado ao repositório privado `Implantac/AGROTECH`. O último deployment de produção consultado (`0c88bb2`) foi bloqueado por `TEAM_ACCESS_REQUIRED`: autor `AgroTech` sem acesso. A identidade local para novos commits foi configurada como `Implantac`, usando o endereço privado do GitHub; ainda é necessário verificar a atribuição e a permissão em um novo deployment. Configuração Vite produz somente frontend; não implanta o servidor. Proteção SSO `all_except_custom_domains` deve ser comprovada antes de qualquer teste remoto.

O usuário autorizou o projeto Supabase dedicado `AGROTECH` (região São Paulo). Consulta somente de metadados retornou zero tabelas no esquema `public` e nenhuma migração registrada. Isso não verifica outros esquemas, dados de autenticação, storage nem backups. Nenhuma migração, credencial ou dado foi criado ou alterado. A interface indicou ausência de backups: confirmar um plano de recuperação antes de alterações em produção.

**Importante:** a identidade Git corrigida pode permitir builds automáticos. Não publicar `main` como teste nem expor uma implantação incompleta; usar branch de trabalho, verificar proteção da prévia e separar ambiente de desenvolvimento antes de migrar dados ou modificar produção.

## Bloqueios identificados no código

1. `server.cjs` inicia processos HTTP e abre portas, com segundo listener; isso não é automaticamente uma função Vercel. Requer adaptação para handler serverless ou serviço externo apropriado, sem portas persistentes, com rotas testadas.
2. `loadDb` e `saveDb` em `server.cjs` leem e gravam JSON local síncrono. O filesystem de funções é efêmero e não serve como banco compartilhado e durável. Configurar `DATABASE_URL` não converte essas operações para PostgreSQL: o `dbAdapter` inicializa separadamente.
3. Os bloqueios 503 do stream e de outras rotas de frota são apenas contenção; outras rotas não foram auditadas e não estão prontas para exposição com dados reais. A visibilidade dos módulos na interface não é autorização de backend.
4. As migrações existentes devem ser auditadas: a existência dos arquivos não prova aplicação no Supabase, compatibilidade, isolamento nem políticas RLS. Não aplicá-las automaticamente em um banco existente.
5. O produto possui fluxos demonstrativos. Fiscal, crédito e telemetria não estão homologados para uso real ou conformidade apenas por estarem na nuvem.

## Sequência e critérios de aceite

1. O projeto dedicado já foi indicado e está ativo. Definir ambiente separado para desenvolvimento, com região e custos aprovados; manter produção separada. Não enviar senhas ou chaves pela conversa; registrar segredos somente em armazenamento seguro. Confirmar plano e limites antes de criar recursos faturáveis.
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

## Correção do diagnóstico de migração

O adaptador lista arquivos locais, mas não consulta o histórico de migrações no banco. O status de cada arquivo é `NAO_VERIFICADO`, inclusive quando há conexão PostgreSQL. Não interpretar presença de arquivos, número de tabelas declarado pelo código ou status do adaptador como prova de persistência, isolamento ou aplicação das migrações. Teste: `node scripts/test_migrations_status.cjs`. O restante do diagnóstico legado também requer revisão.

## Fronteira provisória da API na Vercel

`vercel.json` encaminha `/api` e subcaminhos ao handler `api/indisponivel.js`, exceto a rota experimental fiscal detalhada abaixo; ela também está desativada por padrão. O bloqueio genérico responde 503 JSON sem cache para todos os métodos. Esse bloqueio é temporário e não usa `server.cjs`, banco, autenticação ou dados reais. A configuração afeta a implantação Vercel; o servidor Node local continua independente. O teste `node scripts/test_vercel_api_guard.mjs` verifica o handler e a configuração, mas não prova o roteamento nem a proteção em infraestrutura Vercel: testar uma prévia antes de considerar a fronteira efetiva. Não liberar rotas até implementar autenticação, persistência e isolamento testados. A aplicação continua incompleta e não está pronta para produção.

## Fundação de tenants — estrutura preliminar aplicada

A migração `supabase/migrations/20261112200130_agrotech_tenants_base.sql` cria apenas tenants e vínculos de usuários. Habilita RLS, nega acesso anônimo, permite a usuários autenticados consultar exclusivamente seus próprios vínculos e os tenants aos quais pertencem e não concede escrita a `anon` ou `authenticated`. Inserção e administração de vínculos dependerão de processo privilegiado a ser projetado e auditado; chaves privilegiadas nunca devem ir ao navegador. `service_role`, proprietários e outros papéis com bypass RLS exigem controles adicionais no backend. A migração não implementa login, provisionamento, módulos fiscais ou autorização por papel nas APIs.

O teste `node scripts/test_supabase_tenant_rls.cjs` executa a migração em PGlite com `auth.uid()` e papéis simulados; cobre dois tenants, ausência de vínculo e identidade, anônimo e tentativas de escrita. Não equivale a teste com JWT real, PostgREST ou Supabase hospedado. A estrutura foi aplicada em produção por autorização expressa, mas ainda faltam testes reais de JWT/RLS, concorrência, recuperação e contrato de autenticação. As migrações legadas não estão incluídas neste fluxo.

## Dependências e CI

O lockfile atualiza `body-parser` 2.3.0 para 2.4.0 e `qs` 6.16.0 para 6.17.1, corrigindo alertas GHSA-27r3-jxmh-p828 e GHSA-6pq8-jhm2-2vcw conhecidos à data da análise. `npm audit` é uma fotografia da base de avisos e não comprova ausência de falhas. O CI usa `npm ci` sem fallback para `npm install` e falha para alertas de severidade alta ou crítica; moderados devem ser triados separadamente. Atualizações futuras exigem testes e revisão.

## Estrutura fiscal inicial — preparada, não integrada

A migração `20261112200142_agrotech_lcdpr_base.sql` cria lançamentos preliminares com vínculo a tenant e autor, data, descrição, tipo e valores inteiros em centavos. A leitura é limitada a proprietário, gestor ou contador da fazenda; criação e edição a proprietário ou gestor. O autor e a fazenda não podem ser alterados pelo cliente, e não é concedida exclusão. Essas permissões são uma proposta técnica para teste, não uma política de negócio aprovada. Ainda não há trilha de auditoria, fluxo de correção, fechamento, conciliação OFX, validação fiscal ou geração de LCDPR. Não gravar dados reais.

O teste `node scripts/test_supabase_fiscal_rls.cjs` exercita a migração em PGlite e identidades simuladas, incluindo isolamento, papéis, autoria e validações. Ele não prova a segurança em Supabase hospedado, autenticação real, APIs existentes ou aplicação das migrações. Os papéis privilegiados que ignoram RLS requerem proteção no backend. Nenhuma migração foi aplicada remotamente.

## Verificador de identidade preparado — ainda sem rota

`src/services/supabaseIdentity.mjs` fornece componente isolado para consultar identidade no endpoint Auth do Supabase e, usando o mesmo JWT, verificar vínculo e papel no PostgREST. Exige URL HTTPS padrão do projeto, chave publicável moderna, regras de papel explícitas e responde com erros sanitizados; falhas são fechadas. Não aceita chave privilegiada no parâmetro de configuração. Ainda não é chamado por nenhuma rota, não cria sessão, não configura ambiente, não provisiona membros e não constitui integração pronta. Os testes de `scripts/test_supabase_identity.mjs` simulam HTTP e não verificam JWTs reais, rede ou RLS remota. A API permanece bloqueada.

## Serviço fiscal preparado — ainda sem rota

`src/services/supabaseFiscal.mjs` implementa listagem limitada a 100 registros e criação de lançamentos para integração futura, usando somente token do usuário e chave publicável; valida vínculo, papel, dados e resposta, e conserva RLS na chamada PostgREST. `haMais` indica resultado truncado: paginação ainda não foi implementada. Falhas de rede após envio de escrita podem deixar resultado indeterminado; não repetir automaticamente: falta idempotência e reconciliação. Há ligação experimental de leitura à interface e rota de prévia, ambas desativadas por padrão; não há integração real testada nem geração fiscal. Testes `node scripts/test_supabase_fiscal_service.mjs` usam respostas simuladas, sem comprovar RLS real. APIs permanecem bloqueadas e dados reais não devem ser enviados.

## Integração HTTP fiscal experimental

A rota serverless `GET /api/v1/fiscal/lancamentos?tenant_id=...` foi ligada ao serviço de leitura fiscal e valida token, vínculo e papel por meio do serviço preparado. Por desenho, ela retorna 503 em produção, mesmo se a flag for ativada; em preview também permanece desativada por padrão. A ativação excepcional exige `VERCEL_ENV=preview`, `AGROTECH_FISCAL_PREVIEW=1`, `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` e somente deve ocorrer com Supabase de desenvolvimento validado, RLS testada com JWT real e sem dados reais. Não foi configurada nenhuma variável nem ativada nenhuma rota. Escritas HTTP são bloqueadas; ainda faltam idempotência, auditoria, paginação e integração da interface.

`node scripts/test_fiscal_preview_http.mjs` verifica a cadeia HTTP local com Supabase simulado, proteção por padrão inclusive em produção, sanitização e POST negado. Não comprova o roteamento ou proteção de prévia na Vercel, nem autenticação e RLS com Supabase remoto. Não libera produção.

## Interface experimental de consulta fiscal

`FiscalConsultaExperimental` é um painel separado dos dados demonstrativos. O módulo fiscal o renderiza somente com `VITE_FISCAL_PREVIEW=true` no build. Recebe sessão Supabase e tenant por propriedade, sem recuperar ou tratar o JWT legado como credencial Supabase; atualmente o aplicativo não fornece essa propriedade e a consulta permanece indisponível. Não configurar a flag em produção. Com sessão fornecida por um futuro provedor seguro, usa a rota experimental de leitura, oculta dados ao trocar sessão/fazenda, cancela requisições pendentes e informa falhas e truncamento. Não grava ou integra lançamentos ao LCDPR.

O teste `node scripts/test_fiscal_consulta_ui.mjs` usa Chromium, Vite local e respostas simuladas, inclusive troca de fazenda e requisição pendente; não valida autenticação Supabase nem operação remota. Integração de login, sessão e seleção real de fazenda permanece pendente.

## Preparação de sessão Supabase (ainda não conectada à aplicação)

`src/services/supabaseSessaoPreview.mjs` usa o SDK oficial em modo somente memória, sem persistência, renovação automática ou detecção de sessão pela URL. Aceita apenas endpoint HTTPS padrão Supabase e chave publicável moderna. Autentica por senha e consulta vínculos próprios, rejeitando resposta inconsistente ou truncada; seleção fiscal não permite papel operador. Expiração, saída e tentativas canceladas limpam o estado. A API fiscal ainda verifica usuário, papel e RLS de forma independente: seleção no navegador não é autorização de segurança.

Esse código está conectado somente ao painel experimental de prévia, sem configuração real nesta etapa, e não deve ser ativado em produção. Sessões expiram sem renovação: é necessário entrar novamente. Testes com SDK simulado não substituem testes de Auth, RLS, revogação e roteamento com Supabase real. Provisionamento de vínculos e tratamento de MFA continuam pendentes.

## Fluxo de interface de acesso fiscal isolado

`FiscalAcessoExperimental` combina a interface de login, seleção de vínculo e consulta fiscal por meio de um gerenciador injetado. Ele pode ser montado na área fiscal demonstrativa apenas com flag de build e configuração de prévia autorizada pelo servidor; não é o login principal da aplicação. A senha é removida do campo ao enviar, a sessão não é persistida, vínculos de operador não habilitam leitura fiscal e mudança de vínculo ou saída oculta a consulta. O teste `node scripts/test_fiscal_acesso_ui.mjs` exercita o componente com o gerenciador real e SDK/HTTP simulados, incluindo erro de login, escolha de vínculo, consulta e limpeza de sessão. Não prova segurança do fluxo em produção; MFA, testes reais de Auth/RLS, provisionamento e validação de ponta a ponta continuam pendentes.

## Verificação de catálogo no Supabase real

Consulta somente leitura do catálogo no projeto de produção confirmou: RLS ligada nas quatro tabelas; `anon` sem SELECT nas tabelas públicas da aplicação e sem USAGE no esquema privado; `authenticated` sem USAGE no esquema privado, com SELECT nas três tabelas públicas sujeito à RLS, sem DELETE fiscal e sem permissão de definir autor ou alterar autor/tenant. Esse papel possui permissão de INSERT e UPDATE em colunas fiscais, sujeita às políticas. As quatro tabelas estavam vazias na verificação. Verificar permissões não prova que as políticas funcionem com JWT real ou que o PostgREST e a aplicação estejam integrados.

O histórico remoto e os nomes/versões locais foram alinhados pelos três registros observados. Os SQLs foram revisados contra os registros remotos, mas não foi feito diff automatizado de esquema nem teste de implantação com Supabase CLI. Não reaplicar migrações existentes sem verificar o histórico remoto. Não foi confirmada a existência de backup.

## Fluxo conectado de prévia fiscal

O endpoint `GET /api/v1/fiscal/preview-config` retorna somente URL Supabase e chave `sb_publishable_` para builds de prévia autorizados pelo ambiente do servidor; falha fechada para outros ambientes. Ambas as rotas fiscais seguem desativadas por padrão. Não configurar flags de preview ou apontar para produção para uso operacional. `node scripts/test_fiscal_fluxo_preview_ui.mjs` exercita o SDK oficial no navegador com rede/Auth/PostgREST simulados; `node scripts/test_fiscal_preview_config.mjs` verifica a guarda server-side, métodos e configuração inválida. Ainda é preciso teste remoto real, validação MFA, isolamento, provisionamento e auditoria. O login do painel experimental não autentica a aplicação legada.
