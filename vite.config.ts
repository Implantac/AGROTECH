import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Plugin de Middleware da API REST / PostGIS / TimescaleDB
const apiMiddlewarePlugin = (): Plugin => ({
  name: 'agro-api-middleware',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      // 1. Endpoint de Saúde do Cluster Agro
      if (req.url === '/api/v1/health') {
        res.setHeader('Content-Type', 'application/json');
        res.end(
          // MOCK DE DESENVOLVIMENTO. Este endpoint NAO e a API real: o servidor
          // de producao responde /api/v1/health em server.cjs.
          // Antes da v0.1.0 este mock fabricava metricas de infraestrutura
          // (TimescaleDB, Redis com 98.4% de hit rate, uptime de 144200s) que
          // NAO correspondiam a nada rodando localmente - dado falso em tela de
          // produto. Agora reporta honestamente que e um mock.
          JSON.stringify({
            status: 'MOCK',
            aviso: 'Resposta mock do servidor de desenvolvimento do Vite. Nao reflete o estado real da infraestrutura. Use o servidor Node (npm start) ou Docker Compose.',
            versao: pkg.version,
            totalModulos: 135,
            infraestruturaReal: false,
            timestamp: new Date().toISOString(),
          })
        );
        return;
      }

      // 2. Endpoint PostGIS de Polígonos de Talhões (GeoJSON FeatureCollection)
      if (req.url === '/api/v1/talhoes') {
        if (req.method === 'POST') {
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 201;
          res.end(
            JSON.stringify({
              sucesso: true,
              mensagem: 'Talhão persistido com sucesso na tabela fazendas_talhoes (PostGIS GEOMETRY EPSG:4326)',
            })
          );
          return;
        }

        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            type: 'FeatureCollection',
            crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
            features: [
              {
                type: 'Feature',
                id: 'talhao-01',
                geometry: {
                  type: 'Polygon',
                  coordinates: [
                    [
                      [-55.72, -12.55],
                      [-55.71, -12.55],
                      [-55.71, -12.56],
                      [-55.72, -12.56],
                      [-55.72, -12.55],
                    ],
                  ],
                },
                properties: {
                  codigo: 'T-01',
                  nome: 'Talhão Sede',
                  areaHa: 420.5,
                  cultura: 'Soja Grão',
                  variedade: 'TMG 2381 IPRO',
                  dataPlantio: '12/10/2026',
                  status: 'PLANTADO',
                  custoTotalABC: 158400.0,
                  breakEvenScHa: 46.2,
                  ndviMedio: 0.84,
                  pragasDetectadas: 0,
                },
              },
            ],
          })
        );
        return;
      }

      // 3. Endpoint de Ingestão de Lotes Assíncronos do RabbitMQ (HTTP 202 Accepted)
      if (req.url === '/api/v1/sync/batch' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        res.statusCode = 202;
        res.end(
          JSON.stringify({
            sucesso: true,
            batchId: `batch-${Date.now()}`,
            recebidoEm: new Date().toISOString(),
            statusProcessamento: 'ACEITO_FILA_RABBITMQ',
            mensagem: 'Lote enfileirado com sucesso no RabbitMQ (Exchange: agro.sync.exchange)',
          })
        );
        return;
      }

      next();
    });
  },
});

export default defineConfig({
  base: './',
  // O server.cjs entrega o build versionado de app_static/; compilar direto lá
  // faz o preview ao vivo refletir as mudanças sem ajuste manual.
  build: {
    outDir: 'app_static',
    emptyOutDir: true,
    sourcemap: false,
  },
  plugins: [react(), tailwindcss(), apiMiddlewarePlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    cors: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization',
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    cors: true,
  },
});
