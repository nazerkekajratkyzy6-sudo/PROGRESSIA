import crypto from 'node:crypto';
import { q } from '@/lib/db';
import { json, err, body, wrap } from '@/lib/http';
import { getSession } from '@/lib/game';

export const dynamic = 'force-dynamic';

// Тізімді тек ашық сессия коды бар адам көреді
export const GET = wrap(async (req) => {
  const code = new URL(req.url).searchParams.get('s') || '';
  const s = await getSession(code);
  if (!s || s.closed) return err('no_session', 'Сессия табылмады немесе жабық', 404);
  const names = await q(
    `SELECT r.id, r.name, EXISTS(SELECT 1 FROM participants p WHERE p.session_id=$1 AND p.roster_id=r.id AND p.removed=FALSE AND NOT p.rejoin_allowed) AS taken
     FROM roster r WHERE r.active ORDER BY r.sort_order, r.name`, [s.id]);
  return json({ session: { id: s.id, title: s.title }, names });
});

export const POST = wrap(async (req) => {
  const b = await body(req);
  const s = await getSession(String(b.s || ''));
  if (!s || s.closed) return err('no_session', 'Сессия табылмады немесе жабық', 404);
  const r = await q('SELECT id, name FROM roster WHERE id=$1 AND active', [Number(b.rosterId)]);
  if (!r[0]) return err('no_name', 'Есім тізімде жоқ');
  const token = crypto.randomBytes(24).toString('base64url');
  // Мұғалім «қайта кіруге рұқсат» берген болса — прогресс сақталып, жаңа құрылғыға токен беріледі
  const re = await q('UPDATE participants SET token=$1, rejoin_allowed=FALSE, last_seen=now() WHERE session_id=$2 AND roster_id=$3 AND removed=FALSE AND rejoin_allowed RETURNING id', [token, s.id, r[0].id]);
  if (re.length) { await q('UPDATE sessions SET version=version+1 WHERE id=$1', [s.id]); return json({ token, session: s.id, restored: true }); }
  try {
    await q('INSERT INTO participants(session_id, roster_id, name, token) VALUES ($1,$2,$3,$4)', [s.id, r[0].id, r[0].name, token]);
  } catch (e: any) {
    if (e.code === '23505') return err('taken', 'Бұл есім бұрын таңдалған. Қате болса, мұғалімге айт.', 409);
    throw e;
  }
  await q('UPDATE sessions SET version=version+1 WHERE id=$1', [s.id]);
  return json({ token, session: s.id });
});
