import fs from 'node:fs';
import path from 'node:path';
import { client } from './db.mjs';

const c = client();
await c.connect();
await c.query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
const dir = path.resolve('db/migrations');
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
  const done = await c.query('SELECT 1 FROM schema_migrations WHERE name=$1', [f]);
  if (done.rowCount) { console.log('✓', f, '(бұрын қолданылған)'); continue; }
  await c.query('BEGIN');
  try {
    await c.query(fs.readFileSync(path.join(dir, f), 'utf8'));
    await c.query('INSERT INTO schema_migrations(name) VALUES ($1)', [f]);
    await c.query('COMMIT');
    console.log('✓', f);
  } catch (e) {
    await c.query('ROLLBACK');
    console.error('✗', f, e.message);
    process.exit(1);
  }
}
await c.end();
