# Política de Segurança — AGROTECH Enterprise

## Versão de referência
Política aplicável a partir da **v0.1.0**. Para versões anteriores, consulte a
seção "Histórico de correções" abaixo.

## Como reportar uma vulnerabilidade

**Não abra issue pública.** Issues e pull requests são públicos e podem
expor a vulnerabilidade antes da correção.

Reporte por canal privado:
- E-mail: `security@agrotech.com.br`
- Assunto: `SECURITY — <descrição curta> — <severidade estimada>`

Ou use o botão **Security → Report a vulnerability** da aba *Security* do
repositório no GitHub (ativa alertas privados).

### O que incluir

| Item | Descrição |
|---|---|
| Descrição | O que a vulnerabilidade permite fazer |
| Passos de reprodução | Requests/comandos mínimos que a demonstram |
| Impacto | Dados afetados, privilégios envolvidos, escopo (multi-tenant) |
| Ambiente | Versão, `NODE_ENV`, `STORAGE_ENGINE`, navegador/SO |
| Contato | E-mail para retorno |

**Não inclua** dados reais de produtores, certificados digitais, senhas ou
credenciais de tenant em nenhuma comunicação.

## Prazos de resposta

| Severidade | Classificação | Triagem | Correção |
|---|---|---|---|
| **Crítica** | Auth bypass, RCE, vazamento de credencial de tenant, injeção em banco | 24 h | 72 h |
| **Alta** | Escalada de privilégio, IDOR entre tenants, XSS armazenado | 48 h | 7 dias |
| **Média** | Vazamento de informação não sensível, CSRF, DoS controlado | 5 dias | 30 dias |
| **Baixa** | Hardening, headers ausentes, exposição mínima de informação | 15 dias | Próxima release |

Disclosure pública somente **após** a correção estar disponível e o
reportante tenha concordado com o prazo de divulgação.

## Escopo

**Em escopo**
- Aplicação web e API (`server.cjs`, `src/`)
- Motor de Regras Agro (`src/services/motorAgroRules.cjs`)
- Microsserviços (`services/core-erp`, `services/sync-gateway`)
- Scripts de instalação (`install.sh`, `install-windows.bat`)
- Configuração de infraestrutura (`docker-compose.yml`, `infra/`)
- Pipeline de CI (`.github/workflows/ci.yml`)

**Fora de escopo**
- Vulnerabilidades em dependências de terceiros sem caminho de exploração
  demonstrável no código do projeto
- Ausência de hardening de rede na infraestrutura do cliente
- Fraquezas em certificados ICP-Brasil mal configurados pelo cliente
- Denials of service volumétricos (o produto não é um serviço público)
- Findings que exigem acesso físico ou admin já comprometido no host

## Regras de segurança embutidas no código

Estas regras são verificadas automaticamente no CI (job `seguranca-basica`):

1. **Nenhuma credencial fixa no código-fonte.** Senhas de SUPERADMIN são
   geradas aleatoriamente a cada instalação (`scripts/init_clean_db.cjs`) e
   exibidas apenas no console do instalador.
2. **`JWT_SECRET` é obrigatório em produção.** O servidor **aborta na
   inicialização** se a variável estiver ausente, tiver menos de 32 caracteres
   ou for igual a um valor padrão conhecido. Não existe fallback hardcoded.
3. **CORS por allowlist.** `CORS_ORIGIN` aceita lista separada por vírgula.
   Ausente = somente mesma origem. O padrão `*` foi removido.
4. **Senha provisória obrigatória.** Toda conta criada pelo instalador recebe
   `senhaProvisoria: true`. O login responde
   `trocaDeSenhaObrigatoria: true` e a troca é feita em
   `POST /api/v1/auth/trocar-senha`.
5. **PBKDF2-SHA512 com 100.000 iterações** para hash de senha; comparação em
   tempo constante (`crypto.timingSafeEqual`) nas assinaturas JWT.
6. **Rate limiting** por e-mail e por IP nas tentativas de login.
7. **Headers de segurança** em todas as respostas: `X-Content-Type-Options`,
   `X-Frame-Options`, `Referrer-Policy`.
8. **Build e banco não versionados.** `app_static/assets/` e
   `data/agtech_db.json` estão no `.gitignore`.

## Prevenção de escalada de privilégio

- `POST /api/v1/auth/register` cria **apenas** usuários do tipo `PRODUTOR`
  em um tenant novo. Nunca cria `SUPERADMIN`.
- Concessão de `SUPERADMIN` e de módulos extras é feita por
  `POST /api/v1/rbac/grant`, que exige sessão `SUPERADMIN` válida.
- Um `SUPERADMIN` é instalado com **permissões limitadas** por padrão,
com escopo de tenant — não é `ALL` global automático.

## Histórico de correções de segurança

| Versão | Data | Correção |
|---|---|---|
| 0.1.0 | 2026-11-11 | Credenciais fixas removidas do código e da documentação; `JWT_SECRET` obrigatório em produção; CORS por allowlist; senha provisória com troca obrigatória no 1º login; `LICENSE` e `SECURITY.md` adicionados; CI com varredura de segredos; banco e build fora do versionamento. |
| 0.0.0 (legacy) | 2026-09-30 → 2026-10-26 | Credenciais de SUPERADMIN publicadas no README de repositório público; segredo JWT com fallback hardcoded; senhas do Postgres, RabbitMQ e Redis em texto claro no Compose; CORS `*`; banco de dados de tenant versionado no Git. **Todas as instalações anteriores a 0.1.0 devem ser consideradas comprometidas e requerem rotação imediata de segredos.** |

## Orientações para operadores

Após atualizar para a v0.1.0:

1. Gere segredos: `openssl rand -hex 32` (JWT), senha forte para Postgres,
   RabbitMQ e Redis.
2. Preencha o `.env` com esses valores (use `.env.example` como base).
3. **Troque** todas as senhas de usuário que existiam antes da atualização.
4. Se a instalação for exposta publicamente, reinicie o serviço — as sessões
   emitidos com o segredo antigo deixam de ser válidas.
5. Verifique `GET /api/v1/health`: o campo `versao` deve ser `0.1.0`.
