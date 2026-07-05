import fs from 'fs';
import path from 'path';
import os from 'os';

const PROFILES_DIR = path.resolve(process.env.HERMES_PROFILES_DIR || path.join(os.homedir(), '.hermes', 'profiles'));

const PROFILE_NAMES = ['ti', 'comercial', 'marketing', 'gestor', 'faturamento', 'financeiro', 'estoque', 'dev'];

export default async function logsRoutes(fastify) {
  fastify.get('/api/logs', async (request, reply) => {
    const { profile, limit = 50 } = request.query;
    const profiles = profile ? [profile] : PROFILE_NAMES;

    const allLogs = [];

    for (const p of profiles) {
      const logDir = path.join(PROFILES_DIR, p, 'logs');
      try {
        const files = fs.readdirSync(logDir)
          .filter(f => f.endsWith('.log'))
          .sort()
          .slice(-3); // last 3 log files

        for (const file of files) {
          const content = fs.readFileSync(path.join(logDir, file), 'utf-8');
          const lines = content.split('\n').filter(Boolean).slice(-parseInt(limit));
          
          for (const line of lines) {
            allLogs.push({
              profile: p,
              file,
              line,
              timestamp: line.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)?.[0] || null
            });
          }
        }
      } catch {
        // No logs for this profile
      }
    }

    // Sort by extracted timestamp descending
    allLogs.sort((a, b) => {
      if (!a.timestamp && !b.timestamp) return 0;
      if (!a.timestamp) return 1;
      if (!b.timestamp) return -1;
      return b.timestamp.localeCompare(a.timestamp);
    });

    return { logs: allLogs.slice(0, parseInt(limit)) };
  });

  fastify.get('/api/logs/:profile', async (request, reply) => {
    const { profile } = request.params;
    const { lines = 100 } = request.query;

    const logDir = path.join(PROFILES_DIR, profile, 'logs');
    try {
      const files = fs.readdirSync(logDir)
        .filter(f => f.endsWith('.log'))
        .sort()
        .slice(-1); // newest log file

      if (files.length === 0) {
        return { logs: [] };
      }

      const content = fs.readFileSync(path.join(logDir, files[0]), 'utf-8');
      const logLines = content.split('\n').filter(Boolean).slice(-parseInt(lines));

      return {
        profile,
        file: files[0],
        totalLines: content.split('\n').length,
        logs: logLines
      };
    } catch (err) {
      return reply.status(404).send({ error: `No logs for profile '${profile}'`, detail: err.message });
    }
  });
}
