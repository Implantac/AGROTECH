import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LoginScreen } from '../../src/components/LoginScreen';
function Teste() {
  const [estado, setEstado] = useState('não autenticado');
  return <><div data-testid="estado">{estado}</div><LoginScreen onLoginSuccess={p => setEstado(`autenticado:${p?.name}:${p?.role}:${p?.farm}`)} onBackToLanding={() => {}} /></>;
}
createRoot(document.getElementById('root')!).render(<Teste />);
