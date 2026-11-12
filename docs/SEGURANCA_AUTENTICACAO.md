# Correções de autenticação e cadastro

## O que mudou

- `POST /api/v1/auth/login` não autentica mais por `perfil` sozinho; exige e-mail e senha. Um seletor de visualização no frontend não concede permissões.
- `POST /api/v1/auth/register` exige senha informada de pelo menos oito caracteres e não cria senha padrão. Também rejeita cadastro com e-mail que colide com o e-mail ou alias de conta existente, ignorando maiúsculas e espaços externos.
- `POST /api/v1/auth/trocar-senha` exige a senha atual para qualquer conta, inclusive contas provisórias.
- Falha de rede no cadastro não cria uma sessão local fictícia. O cliente de seleção de perfil também não devolve token ou sucesso fictícios.

## Compatibilidade e resposta a incidente

Clientes que enviavam somente perfil devem passar a usar e-mail e senha; chamadas de troca de senha devem incluir `senhaAtual`. O novo cadastro exige senha com oito caracteres. Essas alterações podem quebrar integrações antigas.

**Tokens emitidos anteriormente continuam válidos até expirar:** as alterações acima não invalidam JWTs existentes nem encerram outras sessões ao trocar senha. Em instalações anteriores que possam ter sido expostas, trate o login sem senha como comprometimento potencial: rotacione o `JWT_SECRET` por canal seguro (isso encerra todas as sessões), revise logs e ações suspeitas e execute a resposta a incidentes apropriada. Não registrar o segredo em repositório ou logs. Sessões com tokens vazados após uma troca de senha ainda requerem revogação ou rotação até que revogação por usuário seja implementada.

As correções não são uma auditoria de autenticação ou de todas as rotas: ainda faltam revogação efetiva, identidade robusta, proteção completa por papel e tenant, limitação distribuída e proteção de credenciais, antes de uso em produção. O cadastro atual e sua persistência local não constituem isolamento por tenant ou uma implantação segura na nuvem.

## Contenção local de tentativas de login

O limitador verifica tanto a conta quanto o IP do peer TCP. Aliases e e-mail principal de uma conta compartilham o mesmo limite; não se confia no cabeçalho `X-Forwarded-For` fornecido pelo cliente. Após cinco falhas na conta ou trinta no IP, as tentativas seguintes recebem HTTP 429 por até 15 minutos e `Retry-After`. O sucesso limpa o contador da conta, mas não o de IP. Esse mecanismo pode bloquear usuários legítimos que compartilham o mesmo IP.

**Limitações:** os contadores são em memória por processo, reiniciam com ele e não são compartilhados entre instâncias. Atrás de proxy, todos os clientes podem parecer vir do mesmo IP; não configurar confiança em cabeçalhos sem uma lista explícita de proxies confiáveis e controle na borda. Este mecanismo não é suficiente para Vercel/serverless ou produção distribuída: é necessário rate limiting distribuído, limites na borda, monitoramento e estratégia contra bloqueio abusivo. Outros endpoints de autenticação e cadastro precisam de controles próprios. A troca de senha e sua exigência para credenciais provisórias ainda precisam de revisão de ponta a ponta.

## Troca obrigatória de senha provisória

Quando `senhaProvisoria` está ativa, o login retorna um token de escopo `troca_senha`, válido por 10 minutos e sem perfil/tenant. O verificador usado nas rotas autenticadas rejeita esse token; somente a rota de troca o aceita, exige a senha atual e não aceita nova senha igual à anterior. Após uma troca bem-sucedida, o mesmo token provisório deixa de funcionar nessa rota. Falha de gravação devolve erro em vez de sucesso.

A tela apresenta a troca obrigatória sem criar sessão; após confirmação, solicita novo login. O token provisório é mantido apenas no estado da tela, não no armazenamento da sessão. A funcionalidade foi testada na API com banco de teste e na interface com respostas simuladas; isso não significa que todas as APIs sejam protegidas: rotas públicas não consultam o verificador. JWTs normais previamente emitidos continuam válidos até expirar ou até rotação do segredo; trocar a senha não revoga outras sessões. Não usar como solução completa para produção distribuída.

## Falha de gravação de credenciais

O cadastro retorna HTTP 500 sem token se o banco local não for gravado; também não confirma troca de senha quando a gravação falha. A migração automática de hash legado no login retorna erro em caso de falha, em vez de emitir sessão com migração não salva. Arquivos temporários de gravação são removidos quando possível, e novos IDs de usuário, fazenda e tenant usam UUID aleatório em vez de horário. Um teste em instalação isolada injeta uma falha no rename e verifica que o banco permanece inalterado e não sobra arquivo temporário.

A gravação local ainda não oferece coordenação entre múltiplos processos, persistência serverless ou transações de banco de dados. Outras rotas que ignoram retorno de gravação não foram corrigidas por esta alteração. A confirmação de gravação também não garante backup ou recuperação após falhas do sistema.
