import { query } from '../db/pg.js';

// Skip audit for these paths (too noisy)
const SKIP_PATHS = ['/api/health', '/api/auth/login', '/api/auth/me'];

export default async function auditMiddleware(fastify) {
  fastify.addHook('onResponse', async (request, reply) => {
    const url = request.url.split('?')[0];

    if (SKIP_PATHS.includes(url)) return;
    if (!url.startsWith('/api/')) return;

    const user = request.user || null;
    const statusCode = reply.statusCode;

    try {
      await query(
        `INSERT INTO mc_audit_log (user_id, username, action, resource, details, ip)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          user?.id || null,
          user?.username || 'anonymous',
          request.method,
          url,
          `${statusCode >= 400 ? 'Error: ' : ''}${statusCode}`,
          request.ip,
        ]
      );
    } catch {
      // Don't let audit logging crash the request
    }
  });
}

export async function auditRoutes(fastify) {
  fastify.get('/api/audit', async (request, reply) => {
    const { limit = 50 } = request.query;

    try {
      const { rows } = await query(
        'SELECT id, user_id, username, action, resource, details, ip, created_at FROM mc_audit_log ORDER BY created_at DESC LIMIT $1',
        [parseInt(limit)]
      );
      return { logs: rows, total: rows.length };
    } catch (err) {
      return { logs: [], total: 0, error: err.message };
    }
  });
}
