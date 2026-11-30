import { q } from '@/lib/db';
import { json, err, body, wrap } from '@/lib/http';
import { participantByToken } from '@/lib/views';
import { content, getSession } from '@/lib/game';

export const dynamic = 'force-dynamic';

export const POST = wrap(async (req) => {
  const b = await body(req);
  const p = await participantByToken(req.headers.get('x-token') || b.token);
  if (!p) return err('not_found', 'Тіркелу табылмады', 404);
  const s = await getSession(p.session_id);
  const { stages } = await content();
  const st = stages.find((x) => x.idx === s.current_stage);
  if (!st || st.key !== 'cloud' || s.stage_status !== 'running') return err('stage', 'Сөз бұлты кезеңі белсенді емес', 409);
  const word = String(b.word || '').trim().replace(/\s+/g, ' ');
  if (word.length < 2 || word.length > 24 || word.split(' ').length > 2) return err('bad_word', 'Бір сөз жазыңыз (2–24 әріп)');
  await q(`INSERT INTO cloud_words(session_id, participant_id, word) VALUES ($1,$2,$3)
    ON CONFLICT (session_id, participant_id) DO UPDATE SET word=EXCLUDED.word, created_at=now()`, [s.id, p.id, word]);
  return json({ ok: true });
});
