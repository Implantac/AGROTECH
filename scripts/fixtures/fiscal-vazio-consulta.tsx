import React from 'react';
import { createRoot } from 'react-dom/client';
import { FiscalLCDPRModule } from '../../src/components/FiscalLCDPRModule';
createRoot(document.getElementById('root')!).render(<FiscalLCDPRModule sessaoFiscalPreview={{accessToken:'header.payload.signature',tenantId:'10000000-0000-4000-8000-000000000001'}} />);
