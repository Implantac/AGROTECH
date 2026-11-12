import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FiscalConsultaExperimental, type SessaoFiscalPreview } from '../../src/components/FiscalConsultaExperimental';
function Harness() {
 const [sessao,setSessao]=useState<SessaoFiscalPreview|null>(null);
 return <><button onClick={()=>setSessao({accessToken:'header.payload.signature',tenantId:'10000000-0000-4000-8000-000000000001'})}>Fazenda A</button>
 <button onClick={()=>setSessao({accessToken:'header.payload.signature',tenantId:'10000000-0000-4000-8000-000000000002'})}>Fazenda B</button>
 <button onClick={()=>setSessao(null)}>Sair</button><FiscalConsultaExperimental sessao={sessao}/></>;
}
createRoot(document.getElementById('root')!).render(<Harness/>);
