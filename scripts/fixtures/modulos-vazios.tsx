import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FiscalLCDPRModule } from '../../src/components/FiscalLCDPRModule';
import { CreditoRuralFinanciamentosModule } from '../../src/components/CreditoRuralFinanciamentosModule';
import { TelemetriaFrotaModule } from '../../src/components/TelemetriaFrotaModule';
function Teste() {
 const [demo,setDemo]=useState(false); const modo=demo?'demonstracao':'vazio';
 return <><button onClick={()=>setDemo(!demo)}>Alternar modo de teste</button>
 <div data-testid="fiscal"><FiscalLCDPRModule modo={modo}/></div>
 <div data-testid="credito"><CreditoRuralFinanciamentosModule modo={modo}/></div>
 <div data-testid="telemetria"><TelemetriaFrotaModule modo={modo}/></div></>;
}
createRoot(document.getElementById('root')!).render(<Teste />);
