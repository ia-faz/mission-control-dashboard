import pg from 'pg';

const pool = new pg.Pool({
  host: process.env.PGHOST || 'postgres-global',
  port: parseInt(process.env.PGPORT || '5432'),
  database: process.env.PGDATABASE || 'mc_dashboard',
  user: process.env.PGUSER || 'h7admin',
  password: process.env.PGPASSWORD,
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on('error', (err) => {
  console.error('PG pool error:', err);
});

export async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV === 'development') {
    console.log('query', { text: text.slice(0, 80), duration, rows: res.rowCount });
  }
  return res;
}

export default pool;
