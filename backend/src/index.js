import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import websocket from '@fastify/websocket';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import { migrate } from './db/migrate.js';
import { getAgentsWithStatus, isGatewayActive } from './lib/gateway.js';
import authRoutes from './routes/auth.js';
import agentsRoutes from './routes/agents.js';
import logsRoutes from './routes/logs.js';
import tasksRoutes from './routes/tasks.js';
import statsRoutes from './routes/stats.js';
import searchRoutes from './routes/search.js';
import usersRoutes from './routes/users.js';
import auditMiddleware, { auditRoutes } from './middleware/audit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || '3001');
const HOST = process.env.HOST || '0.0.0.0';
const PROFILES_DIR = path.resolve(process.env.HERMES_PROFILES_DIR || path.join(os.homedir(), '.hermes', 'profiles'));

async function main() {
  const app = Fastify({ 
    logger: process.env.NODE_ENV !== 'production'
  });

  // CORS
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN || true,
    credentials: true
  });

  // Run migrations
  console.log('Running database migrations...');
  await migrate();

  // WebSocket for real-time events
  await app.register(websocket);

  app.register(async function (fastify) {
    fastify.get('/ws', { websocket: true }, (socket, req) => {
      console.log('WS client connected');

      // Send initial agent status
      const initialStatus = getAgentStatus();
      socket.send(JSON.stringify({ event: 'init', data: initialStatus }));

      // Send status updates every 30s
      const interval = setInterval(() => {
        if (socket.readyState === 1) { // OPEN
          const status = getAgentStatus();
          socket.send(JSON.stringify({ event: 'agent_status', data: status }));
        } else {
          clearInterval(interval);
        }
      }, 30000);

      socket.on('close', () => {
        clearInterval(interval);
        console.log('WS client disconnected');
      });

      socket.on('message', (msg) => {
        try {
          const parsed = JSON.parse(msg.toString());
          if (parsed.action === 'ping') {
            socket.send(JSON.stringify({ event: 'pong' }));
          }
        } catch {}
      });
    });
  });

  // Audit middleware (logs all API calls)
  await app.register(auditMiddleware);

  // Register API routes
  await app.register(authRoutes);
  await app.register(agentsRoutes);
  await app.register(logsRoutes);
  await app.register(tasksRoutes);
  await app.register(statsRoutes);
  await app.register(searchRoutes);
  await app.register(usersRoutes);
  await app.register(auditRoutes);

  // Health check
  app.get('/api/health', async () => ({ status: 'ok', uptime: process.uptime() }));

  // Serve frontend static files
  const distPath = path.resolve(__dirname, '../frontend/dist');
  const hasFrontend = await fs.promises.access(distPath).then(() => true).catch(() => false);
  
  if (hasFrontend) {
    console.log(`Serving static from: ${distPath}`);
    await app.register(fastifyStatic, {
      root: distPath,
      prefix: '/',
      wildcard: false,
    });

    // SPA fallback
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/')) {
        return reply.status(404).send({ error: 'Not found' });
      }
      return reply.sendFile('index.html');
    });
  } else {
    console.log('No frontend dist found — API only mode');
  }

  // Start
  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(`Mission Control running on http://${HOST}:${PORT}`);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

function getAgentStatus() {
  const PROFILE_NAMES = ['ti', 'comercial', 'marketing', 'gestor', 'faturamento', 'financeiro', 'estoque', 'dev'];
  const agents = getAgentsWithStatus(PROFILE_NAMES).map(a => ({ name: a.name, online: a.online }));
  return { agents, timestamp: new Date().toISOString() };
}

main();
