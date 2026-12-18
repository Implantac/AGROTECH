import React from 'react';

// Mock Leaflet and browser globals in case of SSR
globalThis.window = {
  location: { protocol: 'http:' },
  addEventListener: () => {},
  removeEventListener: () => {},
  localStorage: {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  },
};
globalThis.document = {
  createElement: () => ({ setAttribute: () => {}, style: {} }),
  head: { appendChild: () => {} },
  body: { appendChild: () => {} },
};
globalThis.navigator = {
  userAgent: 'node',
  serviceWorker: { register: async () => {} },
};

async function _testAllModules() {
  const { ALL_MODULES: _ALL_MODULES } = await import('../src/components/QuickAccessModal.js').catch(async () => {
    // If not compiled to js, we can test via Vite SSR
    return null;
  }) || {};
}
