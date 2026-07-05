import { verify } from './jwt.js';

export async function authMiddleware(request, reply) {
  const auth = request.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Missing or invalid token' });
  }

  try {
    const payload = verify(auth.slice(7));
    request.user = payload;
  } catch (err) {
    return reply.status(401).send({ error: 'Invalid or expired token' });
  }
}
