import bcrypt from 'bcrypt';
import { query } from '../db/pg.js';

export default async function usersRoutes(fastify) {
  // Require auth for all user routes
  fastify.addHook('preHandler', async (request, reply) => {
    const auth = request.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
      return reply.status(401).send({ error: 'Not authenticated' });
    }
    try {
      const { verify } = await import('../auth/jwt.js');
      request.user = verify(auth.slice(7));
    } catch {
      return reply.status(401).send({ error: 'Invalid or expired token' });
    }
  });

  // List all users (admin only)
  fastify.get('/api/users', async (request, reply) => {
    const { rows } = await query(
      'SELECT id, username, role, created_at FROM mc_users ORDER BY created_at'
    );
    return { users: rows };
  });

  // Create user (admin only)
  fastify.post('/api/users', async (request, reply) => {
    const { username, password, role } = request.body || {};

    if (!username || !password) {
      return reply.status(400).send({ error: 'username and password required' });
    }
    if (password.length < 4) {
      return reply.status(400).send({ error: 'Password must be at least 4 characters' });
    }

    const hash = await bcrypt.hash(password, 10);
    try {
      const { rows } = await query(
        'INSERT INTO mc_users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role, created_at',
        [username, hash, role || 'admin']
      );
      return { user: rows[0] };
    } catch (err) {
      if (err.code === '23505') { // unique violation
        return reply.status(409).send({ error: 'Username already exists' });
      }
      return reply.status(500).send({ error: 'Failed to create user', detail: err.message });
    }
  });

  // Delete user
  fastify.delete('/api/users/:id', async (request, reply) => {
    const { id } = request.params;

    // Cannot delete self
    if (parseInt(id) === request.user.id) {
      return reply.status(400).send({ error: 'Cannot delete yourself' });
    }

    const { rows } = await query(
      'DELETE FROM mc_users WHERE id = $1 RETURNING id, username',
      [id]
    );

    if (rows.length === 0) {
      return reply.status(404).send({ error: 'User not found' });
    }

    return { deleted: rows[0] };
  });

  // Change own password
  fastify.put('/api/auth/password', async (request, reply) => {
    const { currentPassword, newPassword } = request.body || {};

    if (!currentPassword || !newPassword) {
      return reply.status(400).send({ error: 'currentPassword and newPassword required' });
    }
    if (newPassword.length < 4) {
      return reply.status(400).send({ error: 'New password must be at least 4 characters' });
    }

    // Verify current password
    const { rows } = await query(
      'SELECT password_hash FROM mc_users WHERE id = $1',
      [request.user.id]
    );

    if (rows.length === 0) {
      return reply.status(404).send({ error: 'User not found' });
    }

    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) {
      return reply.status(401).send({ error: 'Current password is incorrect' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE mc_users SET password_hash = $1 WHERE id = $2', [hash, request.user.id]);

    return { success: true };
  });
}
