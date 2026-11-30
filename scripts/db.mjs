import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';

export function loadEnv() {
  for (const f of ['.env.local', '.env']) {
    const p = path.resolve(process.cwd(), f);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m || process.env[m[1]] !== undefined) continue;
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

export function client() {
  loadEnv();
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL жоқ. .env файлын толтырыңыз (.env.example қараңыз).');
    process.exit(1);
  }
  const url = process.env.DATABASE_URL;
  const ssl = /sslmode=require|neon\.tech/.test(url) ? { rejectUnauthorized: false } : undefined;
  return new pg.Client({ connectionString: url, ssl });
}
