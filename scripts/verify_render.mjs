import { createServer } from 'vite';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import path from 'path';

// Caminho base do repositorio, resolvido a partir deste arquivo.
// (antes o caminho '/home/user/agtech-platform' estava fixo no codigo,
//  o que impedia QUALQUER outra pessoa ou maquina de rodar a suite)
const BASE_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');


async function verifyAllModules() {
  console.log('Iniciando verificação de renderização de todos os módulos...');
  const server = await createServer({
    root: BASE_DIR + '',
    configFile: BASE_DIR + '/vite.config.ts',
    server: { middlewareMode: true },
    appType: 'custom',
  });

  const { ALL_MODULES } = await server.ssrLoadModule('/src/components/QuickAccessModal.tsx');
  console.log(`Carregados ${ALL_MODULES.length} módulos da definição ALL_MODULES.`);

  const _appModule = await server.ssrLoadModule('/src/App.tsx');
  console.log('App.tsx carregado no SSR.');

  let successCount = 0;
  const errors = [];

  // Lista de arquivos de componentes para testar
  const fs = await import('fs');
  const _path = await import('path');
  const files = fs.readdirSync(BASE_DIR + '/src/components')
    .filter(f => f.endsWith('.tsx') && !f.includes('QuickAccessModal') && !f.includes('AgroMap'));

  for (const file of files) {
    try {
      const mod = await server.ssrLoadModule(`/src/components/${file}`);
      const componentName = file.replace('.tsx', '');
      const Component = mod[componentName] || mod.default;

      if (!Component) {
        errors.push({ file, error: `Nenhum componente exportado com o nome ${componentName}` });
        continue;
      }

      // Renderiza o componente
      // Renderiza o componente com props padrão para modais caso aplicável
      const mockProps = {
        isOpen: true,
        toasts: [{ id: 'test-1', type: 'info', message: 'Notificação de Teste' }],
        onClose: () => {},
        onDismiss: () => {}
      };
      const element = React.createElement(Component, mockProps);
      const html = ReactDOMServer.renderToString(element);
      if (html && html.length > 0) {
        successCount++;
      } else {
        errors.push({ file, error: 'Renderizou HTML vazio' });
      }
    } catch (err) {
      errors.push({ file, error: err.message, stack: err.stack });
    }
  }

  await server.close();

  console.log(`\n========================================`);
  console.log(`RESULTADO: ${successCount} de ${files.length} componentes renderizados com sucesso.`);
  if (errors.length > 0) {
    console.log(`ERROS ENCONTRADOS (${errors.length}):`);
    errors.forEach(e => {
      console.log(`❌ ${e.file}: ${e.error}`);
    });
  } else {
    console.log(`✅ 100% dos componentes renderizaram sem exceções!`);
  }
}

verifyAllModules().catch(err => {
  console.error('Falha geral no teste:', err);
  process.exit(1);
});
