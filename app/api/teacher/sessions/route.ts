import crypto from 'node:crypto';
import { q } from '@/lib/db';
import { json, body, wrap } from '@/lib/http';
import { guard } from '@/lib/teacher';
import { content } from '@/lib/game';

export const dynamic = 'force-dynamic';
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const GET = wrap(async () => {
  const g = await guard(); if (g) return g;
  const rows = await q(`SELECT s.id, s.title, s.created_at, s.current_stage, s.stage_status, s.closed,
    (SELECT count(*)::int FROM participants p WHERE p.session_id=s.id AND p.removed=FALSE) AS joined
    FROM sessions s ORDER BY created_at DESC LIMIT 30`);
  return json({ sessions: rows });
});

export const POST = wrap(async (req) => {
  const g = await guard(); if (g) return g;
  const b = await body(req);
  const { stages } = await content();
  const lesson = stages.find((s) => s.key === 'lobby')?.extra?.lesson;
  let id = '';
  for (let i = 0; i < 5; i++) {
    id = Array.from(crypto.randomBytes(5)).map((x) => ALPH[x % ALPH.length]).join('');
    const ex = await q('SELECT 1 FROM sessions WHERE id=$1', [id]);
    if (!ex.length) break;
  }
  const title = String(b.title || `${lesson?.grade || '9-сынып'} · ${lesson?.date || ''}`).slice(0, 80);
  await q('INSERT INTO sessions(id, title) VALUES ($1,$2)', [id, title]);
  await q(`INSERT INTO teams(session_id, key, name) VALUES ($1,'A','ARITHMETIC'), ($1,'B','GEOMETRIC')`, [id]);
  await q(`INSERT INTO teacher_actions(session_id, action, payload) VALUES ($1,'create_session',$2)`, [id, JSON.stringify({ title })]);
  return json({ id });
});
