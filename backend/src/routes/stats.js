import fs from 'fs';
import path from 'path';
import os from 'os';
import { createRequire } from 'module';
import { isGatewayActive, hasRecentActivity, profileExists } from '../lib/gateway.js';

const require = createRequire(import.meta.url);

const PROFILES_DIR = path.resolve(process.env.HERMES_PROFILES_DIR || path.join(os.homedir(), '.hermes', 'profiles'));

export default async function statsRoutes(fastify) {
  fastify.get('/api/stats', async (request, reply) => {
    const profiles = fs.readdirSync(PROFILES_DIR).filter(p => {
      try { return fs.statSync(path.join(PROFILES_DIR, p)).isDirectory(); } catch { return false; }
    });

    let totalSessions = 0;
    let totalLogSize = 0;
    const agents = [];
    const sessionsByAgent = [];
    const recentActivity = [];

    for (const p of profiles) {
      if (p.startsWith('.') || ['scripts', 'skills', 'cache', 'logs', 'audio_cache', 'image_cache'].includes(p)) continue;

      const stateDb = path.join(PROFILES_DIR, p, 'state.db');
      const configPath = path.join(PROFILES_DIR, p, 'config.yaml');
      const exists = fs.existsSync(configPath);

      // Check recent activity for online status (gateway centralized)
      const logDir = path.join(PROFILES_DIR, p, 'logs');

      let sessionCount = 0;
      let stateDbSize = 0;
      try {
        const Database = require('better-sqlite3');
        const db = new Database(stateDb, { readonly: true });
        const row = db.prepare('SELECT COUNT(*) as count FROM sessions').get();
        sessionCount = row?.count || 0;
        db.close();
        stateDbSize = fs.statSync(stateDb).size;
      } catch {
        try { stateDbSize = fs.statSync(stateDb).size; } catch {}
      }

      sessionsByAgent.push({ name: p, count: sessionCount });
      totalSessions += sessionCount;

      let logSize = 0;
      try {
        const files = fs.readdirSync(logDir);
        for (const f of files) {
          try { logSize += fs.statSync(path.join(logDir, f)).size; } catch {}
        }
        totalLogSize += logSize;
      } catch {}

      // Gateway centralized — check if profile exists and gateway is active
      const gatewayActive = isGatewayActive();
      const active = hasRecentActivity(p) || sessionCount > 0 || stateDbSize > 4096;
      const online = (gatewayActive || active) && exists;

      agents.push({ name: p, online, stateDbSize, logSize, sessionCount });

      // Recent log lines for activity feed
      try {
        const files = fs.readdirSync(logDir)
          .filter(f => f.endsWith('.log'))
          .sort()
          .slice(-1);
        if (files.length > 0) {
          const content = fs.readFileSync(path.join(logDir, files[0]), 'utf-8');
          const lines = content.split('\n').filter(Boolean).slice(-3);
          for (const line of lines) {
            recentActivity.push({
              profile: p,
              line: line.slice(0, 200),
              timestamp: line.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)?.[0] || null,
            });
          }
        }
      } catch {}
    }

    recentActivity.sort((a, b) => {
      if (!a.timestamp && !b.timestamp) return 0;
      if (!a.timestamp) return 1;
      if (!b.timestamp) return -1;
      return b.timestamp.localeCompare(a.timestamp);
    });

    return {
      agents,
      sessionsByAgent,
      recentActivity: recentActivity.slice(0, 10),
      totals: {
        agents: agents.length,
        online: agents.filter(a => a.online).length,
        totalSessions,
        totalLogSizeMB: Math.round(totalLogSize / 1024 / 1024 * 100) / 100,
      },
    };
  });
}
