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
