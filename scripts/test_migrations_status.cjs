'use strict';
const assert = require('node:assert/strict');
const { dbAdapter } = require('../src/services/dbAdapter.cjs');
const before = { engine: dbAdapter.engine, isConnected: dbAdapter.isConnected };
try {
  for (const state of [
    { engine: 'STANDALONE_ACID_LOCAL', isConnected: true },
    { engine: 'POSTGRESQL_16_RELATIONAL', isConnected: true },
    { engine: 'POSTGRESQL_16_RELATIONAL', isConnected: false },
  ]) {
    Object.assign(dbAdapter, state);
    const migrations = dbAdapter.getMigrationsList();
    assert.ok(migrations.length > 0, 'espera arquivos de migração');
    assert.ok(migrations.every(item => item.status === 'NAO_VERIFICADO'));
  }
  console.log('OK: arquivos e conexão não comprovam migração aplicada');
} finally { Object.assign(dbAdapter, before); }
