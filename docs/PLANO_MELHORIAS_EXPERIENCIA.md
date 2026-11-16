# Plano de melhorias da experiência — AGROTECH

Base: avaliação de navegação em desktop e celular, interface local demonstrativa. As entregas abaixo não representam homologação ou autorização para uso com dados reais.

## Etapa 1 — Confiança e primeiro contato (executada localmente)

- [x] Substituir a página pública extensa por uma entrada objetiva, acolhedora e concentrada nas três frentes em validação; remover dessa entrada promessas não verificadas de integração, segurança, tempo real e economia.
- [x] Separar o botão de entrada da exploração da demonstração e explicar que os dados e integrações ainda não são operacionais. O login continua em preparação.
- [x] Explicar no painel, junto dos indicadores, que os números e talhões são exemplos, e ajustar rótulos que sugeriam custo real ou monitoramento real.
- [x] Apresentar o Fiscal primeiro na visão de livro caixa e colocar as opções de tarefas antes dos dados do exemplo; identificar o botão selecionado de modo acessível.
- [x] Reduzir linguagem conclusiva do resumo comparativo de regimes fiscais e explicitar necessidade de revisão profissional. As demais descrições e hipóteses do módulo exigem revisão especializada antes de uso operacional.
- [x] Corrigir transbordamento horizontal observado no comparativo fiscal em 320 px.
- [x] Dar mensagens de falha de crédito e OFX que reconhecem possível indisponibilidade do serviço sem inventar a causa.
- [x] Criar regressão das jornadas de entrada e Fiscal em 320, 390 e 1440 px.

## Etapa 2 — Jornadas e linguagem (parcialmente executada localmente)

- [x] Tornar mais explícitos os rótulos da prévia de nota e de categorias do extrato. Limitar o tempo e o tamanho das respostas OFX no navegador; cobertura usa serviço simulado e não valida ambiente de produção.

- [x] Simplificar os nomes das atividades fiscais e retirar promessa de automação da conciliação.
- [x] Substituir o manual da interface, que apresentava procedimentos e integrações não homologados, por guia curto de navegação e limitações. Identificar os documentos legados como não homologados; mantidos apenas como referência histórica.

- [x] Abrir o Crédito na simulação ilustrativa, ordenar finalidade antes de valores e apresentar os valores formatados em reais sem mudar o contrato da API. O prazo é fixado pelo modelo; seleção de prazo pelo usuário permanece pendente.
- [x] Explicar a leitura dos indicadores de telemetria e os componentes do OEE; não apresentar horário ou conexão real inexistentes. Melhorar a leitura dos nomes dos equipamentos e os alvos de pausa.
- [x] Substituir CPFs dos condôminos e identificadores de emitente/destinatário dos exemplos fiscais por sequências deliberadamente inválidas; rotular essa limitação nas prévias. Isso não é um inventário completo de dados fictícios em todos os módulos.
- [x] Identificar a propriedade e o seletor de perfis como exemplos; retirar indicação de PostGIS no painel que poderia parecer confirmação de conexão.
- [x] Testar as jornadas de Crédito, Telemetria e OEE em 320, 390 e 1440 px; o serviço de crédito foi simulado, não validado remotamente.
- [ ] Fazer inventário de termos técnicos e avisos por tela nas três frentes; revisar nomenclatura com produtor e contador.
- [ ] Simplificar a jornada do Crédito: finalidade, valor e prazo, resultado com premissas e próximo passo; padronizar valores em pt-BR e validar erros do serviço.
- [ ] Reorganizar Telemetria/OEE em estados sem conexão, exemplo e conexão validada; explicar métricas e última atualização somente quando dados reais existirem.
- [ ] Revisar o conteúdo fiscal com especialista e ampliar o inventário de identificadores fictícios para os demais módulos e exemplos.
- [ ] Rever navegação, perfis simulados e ações rápidas para mostrar apenas caminhos relevantes ao contexto, sem confundir simulação com permissão real.

## Etapa 3 — Mobile, acessibilidade e validação humana (parcialmente executada localmente)

- [x] Adicionar identificação, foco e Escape aos quatro diálogos de detalhes fiscais; tornar o documento DANFE de exemplo rolável no celular e indicar que a fundamentação do regime é ilustrativa. Testes automatizados não substituem leitores de tela e avaliação humana.

- [x] Melhorar contraste de textos auxiliares no módulo fiscal e testar pontualmente o texto do identificador de exemplo. Testar foco, escape e retorno de foco no guia em três larguras. Não é auditoria WCAG completa.

- [x] Antecipar os lançamentos fiscais e colocar o resumo do produtor após a atividade; organizar ações em duas colunas no celular, com seleção identificada e alvos maiores.
- [x] Indicar rolagem lateral da tabela fiscal e torná-la focalizável por teclado. Compactar o cabeçalho e orientação de crédito no celular, e ocultar dicas de teclado físico no rodapé móvel.
- [ ] Continuar reduzindo rolagem nos demais fluxos e avaliar tabelas e formulário com teclado virtual em aparelhos reais.
- [ ] Padronizar paleta, foco, tipografia, estados e formatos; auditar contraste, zoom de 200%, navegação por teclado e leitor de tela, sem declarar conformidade antecipadamente.
- [ ] Testar tarefas com produtor, contador e operador, em aparelhos reais, inclusive sob luz externa. Registrar taxa de conclusão, tempo, dúvidas e melhorias.
- [ ] Verificar separadamente todas as telas e fluxos não cobertos pela inspeção inicial.

## Etapa 4 — Condições para cliente real (pendente)

- [ ] Integrar autenticação, MFA, convites, autorização no servidor e isolamento de fazendas; verificar com JWTs reais e perfis distintos.
- [ ] Validar persistência, recuperação e evidência de backup; revisar integrações, homologação fiscal e segurança operacional.
- [ ] Fazer QA em ambiente isolado antes de habilitar funcionalidades reais. Não importar usuários ou dados de produção para a demonstração.

## Verificação

As verificações automatizadas são regressões funcionais em ambiente local e não substituem pesquisa com usuários, homologação fiscal, auditoria de acessibilidade nem testes de segurança reais. Alterações de código devem passar por build, testes de interface e revisão do diff antes de publicação.
