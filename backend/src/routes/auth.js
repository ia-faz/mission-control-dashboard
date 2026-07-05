import bcrypt from 'bcrypt';
import { query } from '../db/pg.js';
import { sign } from '../auth/jwt.js';

export default async function authRoutes(fastify) {
  fastify.post('/api/auth/login', async (request, reply) => {
    const { username, password } = request.body || {};

    if (!username || !password) {
      return reply.status(400).send({ error: 'username and password required' });
    }

    const { rows } = await query('SELECT id, username, password_hash FROM mc_users WHERE username = $1', [username]);
    if (rows.length === 0) {
      return reply.status(401).send({ error: 'Invalid credentials' });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return reply.status(401).send({ error: 'Invalid credentials' });
    }

    const token = sign({ id: user.id, username: user.username });

    // Store session
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await query(
      'INSERT INTO mc_sessions (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, token, expiresAt]
    );

    return { token, username: user.username };
  });

  fastify.get('/api/auth/me', async (request, reply) => {
    const auth = request.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
      return reply.status(401).send({ error: 'Not authenticated' });
    }
    try {
      const { verify } = await import('../auth/jwt.js');
      const payload = verify(auth.slice(7));
      return { username: payload.username, id: payload.id };
    } catch {
      return reply.status(401).send({ error: 'Invalid token' });
    }
  });
}
