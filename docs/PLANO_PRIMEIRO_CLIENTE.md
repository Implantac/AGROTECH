# Preparação para o primeiro cliente — plano de execução

## Decisão e limites

Objetivo: preparar cadastro e operação segura do primeiro cliente, sem inserir dados reais antes da aprovação. Escopo inicial: Fiscal/LCDPR, Crédito Rural e Telemetria/OEE. Os demais módulos continuam demonstrativos ou indisponíveis até revisão própria. Este documento é planejamento, não prova de implementação nem autorização para mudar produção.

## Inventário do ponto de partida

- O frontend define papéis e módulos em `src/services/rbacService.ts`. Essa matriz controla apresentação e não prova autorização no servidor. Seus perfis legados não são equivalentes automáticos aos vínculos Supabase.
- A base de tenants e LCDPR e o bloqueio de escrita fiscal existem em migrações remotas; a migração de verificação de administrador com MFA permanece local e não aplicada.
- O login principal não usa o fluxo experimental Supabase; a prévia não fornece a API legada. O servidor local usa arquivo JSON.
- `admin@superagtech.com.br` existe no Auth, mas não tinha vínculos na última consulta; não é o administrador global solicitado. Não há segundo usuário nem duas fazendas para comprovação de isolamento.
- Validações de RLS e Auth descritas no repositório usam simulações. Roteamento real, MFA real, gravação e isolamento entre tenants ainda não foram homologados.
- O usuário relatou backup e restauração testada; evidências e abrangência não foram conferidas independentemente. O JSON local pode conter dados de testes e não deve ser migrado automaticamente.

## Fluxos que devem estar prontos antes do primeiro cliente

### 1. Provisionamento e acesso
- Cadastrar organização e fazendas, seus responsáveis e estado ativo/suspenso; preservar identidade e histórico.
- Convidar usuário sem expor senha; confirmação, recuperação, expiração, revogação e desligamento. Seleção de fazenda deve ser restrita aos vínculos ativos.
- Administrador global com bootstrap controlado, MFA obrigatório, concessão/revogação auditada e procedimento de recuperação; operações globais específicas, não confiar em papel ou e-mail enviado pelo navegador.
- Definir matriz por ação e fazenda, incluindo leitura, criação, alteração, exportação, parametrização e administração de usuários. Telas devem refletir a autorização do servidor; esconder telas não protege API.
- Decisão do usuário: tanto o responsável pela fazenda quanto o administrador global poderão convidar usuários e habilitar telas. A implementação deve restringir o responsável à sua própria fazenda e aos recursos autorizados para ela; validar cada ação no servidor, auditar e testar revogação e acesso cruzado. O administrador global precisa de MFA e autorização explícita para operações entre fazendas. Esta decisão não concede poderes automaticamente nem determina quais parâmetros fiscais cada perfil poderá alterar.
- Perfis legados são ponto de partida, não decisão final. Proprietário, gestor, contador e operador exigem regras e testes explícitos; concessões adicionais devem ter escopo, responsável e revogação. Confirmar quais perfis podem editar cada parâmetro sensível antes de habilitar a operação.

### 2. Parametrização
- Cadastro e validação de identificação do cliente e propriedades, responsabilidades, períodos e parâmetros aplicáveis. Campos fiscais, regras de obrigatoriedade, histórico e vigência devem ser definidos e homologados com contador antes de serem obrigatórios ou automatizados.
- Recursos habilitados por organização/fazenda e perfil; nenhum módulo não homologado deve ser habilitado por padrão para operação real.
- Parâmetros financeiros, unidades, máquinas, fontes e categorias precisam de versão, vigência, origem, permissão de alteração e auditoria. Não inserir taxas, integrações ou dados fictícios como se fossem oficiais.

### 3. Fiscal/LCDPR
- Cadastro, consulta, correção e exportação dos dados definidos para o piloto; validação de integridade, regras de autorização por ação, paginação, concorrência, idempotência e rastreabilidade.
- Escrita fiscal permanece bloqueada até existir caminho seguro e ser aprovado. Homologar regras e formatos com contador e validar exigências oficiais aplicáveis; não afirmar transmissão ou conformidade sem teste específico.

### 4. Crédito Rural
- Identificar e homologar entradas, fórmulas, taxas, datas, versões e relatórios suportados; diferenciar simulação de contratação e aprovação. Persistir cenários com autorização e auditoria. Integrações externas só após contrato e teste reais.

### 5. Telemetria/OEE
- Definir máquinas, fontes, unidades e janela de cálculo; credenciais guardadas no servidor, por tenant, nunca no navegador. Homologar ingestão, identidade do equipamento, duplicidade, eventos tardios, indisponibilidade e cálculo de indicadores com fonte real. Diferenciar simulação de dados operacionais.

## Arquitetura e operação

- Persistência PostgreSQL transacional, migrações revisadas e comparadas ao esquema; não copiar automaticamente o JSON local nem sobrescrever dados existentes. Plano de importação com inventário, reconciliação e rollback, se vier a ser autorizado.
- Autenticação validada em cada API; RLS e backend com menor privilégio, testes de leitura e escrita cruzada e revogação de sessão. Nenhuma chave privilegiada no cliente.
- Segredos por ambiente, rotação das credenciais expostas, logs sem dados sensíveis, auditoria protegida, monitoramento, alertas, limites e plano de resposta a incidentes.
- Backup com evidência de restauração, retenção, RPO/RTO e responsável; teste de rollback e procedimentos de implantação. Revisão de LGPD, contratos e responsabilidades com profissionais competentes.

## Sequência de implementação e evidências

1. **Contrato funcional e matriz de permissões:** ações permitidas/negadas por papel, fazenda e módulo; decidir privilégios de concessão e dados fiscais com responsáveis.
2. **Identidade e isolamento:** integrar login principal, vínculos e seleção de fazenda; testar dois usuários e duas fazendas sintéticas com JWT real, acesso anônimo, troca de tenant e revogação.
3. **Primeiro fluxo persistente:** construir parametrização mínima e consulta fiscal ponta a ponta; em seguida escrita segura e auditoria. Sem remover o bloqueio atual até os testes e aprovação da mudança.
4. **Administração de clientes e recursos:** convite, revogação, configuração de módulos e administração global com MFA, autorização server-side e testes negativos.
5. **Crédito e telemetria:** implementar e homologar fluxos escolhidos, integrações de verdade apenas quando fornecedor e credenciais adequadas estiverem disponíveis.
6. **Operação:** testar ambiente de implantação, falhas, restauração, rollback, acesso, desempenho apropriado ao piloto e aprovação explícita antes da liberação.

## Critérios de aceite para operação

- Fluxo do cliente funciona no ambiente de implantação com dados persistentes; cadastro, parametrização e gestão de acesso testados do início ao fim.
- Testes negativos comprovam isolamento e autorização de cada operação, inclusive API direta, papéis, revogação e administrador global com MFA.
- Fiscal, crédito e telemetria têm escopo e limitações aprovados por especialistas, sem dados simulados identificados como reais.
- Recuperação e rollback demonstrados; logs, alertas e responsáveis definidos; revisão de segurança e requisitos legais concluída.
- CI e testes do commit candidato aprovados, migrações verificadas, plano de implantação aprovado e liberação explícita registrada.

**Estado atual: nenhum desses critérios é considerado integralmente cumprido.** Prévia READY e testes simulados não equivalem à homologação de produção.
