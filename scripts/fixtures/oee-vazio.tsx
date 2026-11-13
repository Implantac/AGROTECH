import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { OEEFrotasAgricolasModule } from '../../src/components/OEEFrotasAgricolasModule';
function Teste() {
  const [demo, setDemo] = useState(false);
  return <><button onClick={() => setDemo(!demo)}>Alternar modo de teste</button><OEEFrotasAgricolasModule modo={demo ? 'demonstracao' : 'vazio'} /></>;
}
createRoot(document.getElementById('root')!).render(<Teste />);
