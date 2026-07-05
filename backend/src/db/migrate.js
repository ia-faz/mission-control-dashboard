import { query } from './pg.js';

export async function migrate() {
  // Users
  await query(`
    CREATE TABLE IF NOT EXISTS mc_users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(100) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) DEFAULT 'admin',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // Auth sessions
  await query(`
    CREATE TABLE IF NOT EXISTS mc_sessions (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES mc_users(id) ON DELETE CASCADE,
      token TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await query(`CREATE INDEX IF NOT EXISTS idx_sessions_token ON mc_sessions(token);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_sessions_expires ON mc_sessions(expires_at);`);

  // Tasks (Kanban)
  await query(`
    CREATE TABLE IF NOT EXISTS mc_tasks (
      id SERIAL PRIMARY KEY,
      profile VARCHAR(100) NOT NULL,
      title TEXT NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      source_id VARCHAR(255),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await query(`CREATE INDEX IF NOT EXISTS idx_tasks_status ON mc_tasks(status);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_tasks_profile ON mc_tasks(profile);`);

  // Audit log
  await query(`
    CREATE TABLE IF NOT EXISTS mc_audit_log (
      id SERIAL PRIMARY KEY,
      user_id INT,
      username VARCHAR(100),
      action VARCHAR(50),
      resource VARCHAR(255),
      details TEXT,
      ip VARCHAR(45),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await query(`CREATE INDEX IF NOT EXISTS idx_audit_created ON mc_audit_log(created_at DESC);`);

  // Seed default admin if not exists
  const { rows } = await query('SELECT id FROM mc_users WHERE username = $1', ['admin']);
  if (rows.length === 0) {
    const bcrypt = await import('bcrypt');
    const hash = await bcrypt.hash('admin', 10);
    await query(
      'INSERT INTO mc_users (username, password_hash, role) VALUES ($1, $2, $3)',
      ['admin', hash, 'admin']
    );
    console.log('Seeded default admin user (admin/admin) — CHANGE PASSWORD IN PRODUCTION');
  }

  // Add role column if missing (for upgrades from v1 schema)
  try {
    await query(`ALTER TABLE mc_users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'admin'`);
  } catch {
    // column may already exist
  }

  console.log('Migration complete');
}
