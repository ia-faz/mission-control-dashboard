import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'mc-dashboard-dev-secret-change-in-production';
const EXPIRES_IN = process.env.JWT_EXPIRES || '24h';

export function sign(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: EXPIRES_IN });
}

export function verify(token) {
  return jwt.verify(token, SECRET);
}

export { SECRET };
