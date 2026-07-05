import fs from 'fs';
import path from 'path';
import os from 'os';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

const PROFILES_DIR = path.resolve(process.env.HERMES_PROFILES_DIR || path.join(os.homedir(), '.hermes', 'profiles'));

const PROFILE_NAMES = ['ti', 'comercial', 'marketing', 'gestor', 'faturamento', 'financeiro', 'estoque', 'dev'];

function searchInFile(filePath, query) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lowerContent = content.toLowerCase();
    const lowerQuery = query.toLowerCase();
    if (lowerContent.includes(lowerQuery)) {
      const lines = content.split('\n');
      const matches = [];
      lines.forEach((line, i) => {
        if (line.toLowerCase().includes(lowerQuery)) {
          matches.push({ line: i + 1, text: line.trim().slice(0, 150) });
        }
      });
      return matches;
    }
  } catch {
    // skip
  }
  return [];
}

function searchSessions(profileName, query) {
  const dbPath = path.join(PROFILES_DIR, profileName, 'state.db');
  try {
    const Database = require('better-sqlite3');
    const db = new Database(dbPath, { readonly: true });
    const lowerQuery = `%${query.toLowerCase()}%`;
    const rows = db.prepare(`
      SELECT id, title, created_at
      FROM sessions
      WHERE LOWER(title) LIKE ?
      ORDER BY updated_at DESC
      LIMIT 10
    `).all(lowerQuery);
    db.close();
    return rows;
  } catch {
    return [];
  }
}

export default async function searchRoutes(fastify) {
  fastify.get('/api/search', async (request, reply) => {
    const { q } = request.query;
    if (!q || q.trim().length < 2) {
      return reply.status(400).send({ error: 'Query must be at least 2 characters' });
    }

    const query = q.trim();
    const results = [];

    // 1. Search profile configs and SOUL.md
    for (const name of PROFILE_NAMES) {
      const profileDir = path.join(PROFILES_DIR, name);

      // Config matches
      const configPath = path.join(profileDir, 'config.yaml');
      const configMatches = searchInFile(configPath, query);
      for (const m of configMatches) {
        results.push({ type: 'config', profile: name, match: m.text, line: m.line, url: `/agents/${name}` });
      }

      // SOUL.md matches
      const soulPath = path.join(profileDir, 'SOUL.md');
      const soulMatches = searchInFile(soulPath, query);
      for (const m of soulMatches) {
        results.push({ type: 'personality', profile: name, match: m.text, line: m.line, url: `/agents/${name}` });
      }

      // Session title matches
      const sessions = searchSessions(name, query);
      for (const s of sessions) {
        results.push({
          type: 'session',
          profile: name,
          match: s.title || `Session #${s.id}`,
          id: s.id,
          created_at: s.created_at,
          url: `/agents/${name}`,
        });
      }
    }

    // 2. Search recent logs
    for (const name of PROFILE_NAMES) {
      const logDir = path.join(PROFILES_DIR, name, 'logs');
      try {
        const files = fs.readdirSync(logDir)
          .filter(f => f.endsWith('.log'))
          .sort()
          .slice(-2);

        for (const file of files) {
          const content = fs.readFileSync(path.join(logDir, file), 'utf-8');
          const lines = content.split('\n');
          lines.forEach((line, i) => {
            if (line.toLowerCase().includes(query.toLowerCase())) {
              results.push({
                type: 'log',
                profile: name,
                match: line.trim().slice(0, 200),
                line: i + 1,
                file,
                url: `/logs?profile=${name}`,
              });
            }
          });
        }
      } catch {
        // skip
      }
    }

    // Sort by relevance (config > personality > session > log)
    const typeOrder = { config: 0, personality: 1, session: 2, log: 3 };
    results.sort((a, b) => {
      const orderDiff = (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99);
      if (orderDiff !== 0) return orderDiff;
      return (a.profile || '').localeCompare(b.profile || '');
    });

    return { results: results.slice(0, 50), total: results.length };
  });
}
