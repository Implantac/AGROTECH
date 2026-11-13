# Crédito rural — limites atuais

O fluxo existente é uma **demonstração**: linhas e taxas são constantes ilustrativas sem vigência ou validação de instituição financeira. A API local de simulação exige entradas explícitas válidas, mas o resultado não comprova elegibilidade, oferta ou aprovação; não serve para decisão financeira. Não há parceria bancária comprovada. A resposta não lista instituições como credenciadas.

A função de dossiê legado ainda contém campos e premissas fictícios e gera um exemplo não homologado. Ela não verifica, anexa ou confere documentos e o resultado não pode ser enviado a banco. O botão de dossiê não está disponível na tela demonstrativa. A API legada e o JSON local não são backend de produção; as rotas não experimentais permanecem bloqueadas na Vercel. Não ligar essa função a dados de clientes.

Antes de uso operacional: definir fluxo, requisitos, campos, tipos, moedas e precisão, cálculo, regras por produto e vigência, origens e autorização por fazenda; persistir e versionar parâmetros com auditoria; definir integração contratual e validação com instituição financeira; criar testes com dados sintéticos, cenários extremos e conciliação; eliminar dados e projeções fictícias do caminho operacional. Não assumir que essas condições já existem.
