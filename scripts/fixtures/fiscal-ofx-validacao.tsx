import React from 'react';
import {createRoot} from 'react-dom/client';
import {FiscalLCDPRModule} from '../../src/components/FiscalLCDPRModule';
import '../../src/index.css';
createRoot(document.getElementById('root')!).render(<FiscalLCDPRModule modo="demonstracao" />);
