# Paleta operacional

A interface usa base neutra suave, navegação em verde acinzentado, ações em verde sálvia profundo e cores semânticas dessaturadas para informação, atenção e erro. Os tons principais estão no `@theme` em `src/index.css`. A navegação e gradientes compartilhados também foram suavizados. A aplicação continua demonstrativa; cores não indicam habilitação de produção.

O teste `node scripts/test_paleta_contraste.mjs` verifica contrastes de pares selecionados (texto 700 em fundo 50, branco em fundo 500 e duas combinações estruturais) de pelo menos 4,5:1. Ele não garante contraste em todas as combinações, opacidades, gráficos, imagens, estados desabilitados ou telas legadas. Revisar interações, ícones, estados de foco e semântica ao acrescentar componentes; nunca usar cor como único indicador de erro ou status. A paleta precisa de verificação visual e de acessibilidade adicional com usuários em ambientes externos e dispositivos reais.
