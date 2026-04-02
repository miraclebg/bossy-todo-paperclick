import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import formbody from '@fastify/formbody';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { authPlugin } from './plugins/auth.js';
import { taskRoutes } from './routes/tasks.js';
import { settingsRoutes } from './routes/settings.js';

// Run migrations on startup
import './migrations/run.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const fastify = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
  },
});

// Register plugins
await fastify.register(cors, {
  origin: process.env.CORS_ORIGIN || true,
  credentials: true,
});
await fastify.register(cookie);
await fastify.register(formbody);

// Register auth
await fastify.register(authPlugin);

// Register routes
await fastify.register(taskRoutes);
await fastify.register(settingsRoutes);

// Serve frontend static files in production
const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  fastify.get('/*', async (request, reply) => {
    // Skip API routes
    if (request.url.startsWith('/api/')) return;

    const filePath = path.join(frontendDist, request.url === '/' ? 'index.html' : request.url);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      const mimeTypes = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
      };
      reply.type(mimeTypes[ext] || 'application/octet-stream');
      return reply.send(fs.createReadStream(filePath));
    }

    // SPA fallback
    reply.type('text/html');
    return reply.send(fs.createReadStream(path.join(frontendDist, 'index.html')));
  });
}

// Start server
const host = process.env.HOST || '0.0.0.0';
const port = parseInt(process.env.PORT || '3001', 10);

try {
  await fastify.listen({ host, port });
  fastify.log.info(`Bossy TODO backend running at http://${host}:${port}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
