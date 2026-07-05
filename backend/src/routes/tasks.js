import fs from 'fs';
import path from 'path';
import os from 'os';
import { createRequire } from 'module';
import { query } from '../db/pg.js';

const require = createRequire(import.meta.url);

const PROFILES_DIR = path.resolve(process.env.HERMES_PROFILES_DIR || path.join(os.homedir(), '.hermes', 'profiles'));

const PROFILE_NAMES = ['ti', 'comercial', 'marketing', 'gestor', 'faturamento', 'financeiro', 'estoque', 'dev'];

function readSessionsFromState(profileName) {
  const dbPath = path.join(PROFILES_DIR, profileName, 'state.db');
  try {
    const Database = require('better-sqlite3');
    const db = new Database(dbPath, { readonly: true });
    const rows = db.prepare(`
      SELECT id, title, created_at, updated_at
      FROM sessions
      ORDER BY updated_at DESC
      LIMIT 30
    `).all();
    db.close();
    return rows;
  } catch {
    return [];
  }
}

export default async function tasksRoutes(fastify) {
  // List all tasks (from PostgreSQL + synced from state.db)
  fastify.get('/api/tasks', async (request, reply) => {
    const { status, profile } = request.query;

    // 1. Get tasks from PostgreSQL
    let sql = 'SELECT id, profile, title, status, source_id, created_at, updated_at FROM mc_tasks';
    const params = [];
    const conditions = [];

    if (status) {
      conditions.push(`status = $${params.length + 1}`);
      params.push(status);
    }
    if (profile) {
      conditions.push(`profile = $${params.length + 1}`);
      params.push(profile);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY updated_at DESC LIMIT 100';

    let pgTasks = [];
    try {
      const { rows } = await query(sql, params);
      pgTasks = rows;
    } catch {
      // Table may not exist yet
    }

    // 2. Sync sessions from state.db as pending tasks (if not already synced)
    const sourceIds = new Set(pgTasks.filter(t => t.source_id).map(t => t.source_id));
    const newTasks = [];

    for (const name of PROFILE_NAMES) {
      const sessions = readSessionsFromState(name);
      for (const session of sessions) {
        const sid = `${name}:${session.id}`;
        if (!sourceIds.has(sid)) {
          newTasks.push({
            profile: name,
            title: session.title || `Session #${session.id}`,
            status: 'pending',
            source_id: sid,
            created_at: session.created_at,
            updated_at: session.updated_at,
          });
        }
      }
    }

    // Insert new tasks into PostgreSQL
    for (const task of newTasks) {
      try {
        await query(
          `INSERT INTO mc_tasks (profile, title, status, source_id, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [task.profile, task.title, task.status, task.source_id, task.created_at, task.updated_at]
        );
      } catch {
        // Skip conflicts
      }
    }

    // If we inserted new tasks, re-fetch
    if (newTasks.length > 0) {
      const { rows } = await query(sql, params);
      return { tasks: rows, synced: newTasks.length };
    }

    return { tasks: pgTasks, synced: 0 };
  });

  // Update task status
  fastify.patch('/api/tasks/:id', async (request, reply) => {
    const { id } = request.params;
    const { status: newStatus } = request.body || {};

    const validStatuses = ['pending', 'in_progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(newStatus)) {
      return reply.status(400).send({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    try {
      const { rows } = await query(
        `UPDATE mc_tasks SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
        [newStatus, id]
      );

      if (rows.length === 0) {
        return reply.status(404).send({ error: 'Task not found' });
      }

      return { task: rows[0] };
    } catch (err) {
      return reply.status(500).send({ error: 'Failed to update task', detail: err.message });
    }
  });

  // Create a new task
  fastify.post('/api/tasks', async (request, reply) => {
    const { profile, title, status: initialStatus } = request.body || {};

    if (!profile || !title) {
      return reply.status(400).send({ error: 'profile and title are required' });
    }

    const validProfiles = ['ti', 'comercial', 'marketing', 'gestor', 'faturamento', 'financeiro', 'estoque', 'dev'];
    if (!validProfiles.includes(profile)) {
      return reply.status(400).send({ error: `Invalid profile. Must be one of: ${validProfiles.join(', ')}` });
    }

    const status = initialStatus || 'pending';
    const validStatuses = ['pending', 'in_progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return reply.status(400).send({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    try {
      const { rows } = await query(
        `INSERT INTO mc_tasks (profile, title, status) VALUES ($1, $2, $3) RETURNING *`,
        [profile, title, status]
      );
      return reply.status(201).send({ task: rows[0] });
    } catch (err) {
      return reply.status(500).send({ error: 'Failed to create task', detail: err.message });
    }
  });
}
