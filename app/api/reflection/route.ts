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
  if (!st || st.key !== 'reflection') return err('stage', 'Рефлексия кезеңі белсенді емес', 409);
  if (s.stage_status !== 'running') return err('not_running', 'Кезең белсенді емес', 409);
  const ex = st.extra;
  const skillKeys = new Set(ex.skills.map((x: any) => x.key));
  const levelKeys = new Set(ex.levels.map((x: any) => x.key));
  const skills: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.skills || {})) if (skillKeys.has(k) && levelKeys.has(v as string)) skills[k] = v as string;
  if (Object.keys(skills).length !== skillKeys.size) return err('incomplete', 'Әр дағды бойынша бір нұсқа таңдаңыз');
  const diffKeys = new Set(ex.difficulties.map((x: any) => x.key));
  let diffs: string[] = Array.isArray(b.difficulties) ? [...new Set<string>(b.difficulties.filter((x: string) => diffKeys.has(x)))] : [];
  if (!diffs.length) return err('incomplete', 'Қиындықтар бөлімінен кемінде бір нұсқа таңдаңыз');
  if (diffs.includes('none') && diffs.length > 1) return err('exclusive', '«Қиындық болған жоқ» басқа нұсқалармен бірге таңдалмайды');
  const comment = typeof b.comment === 'string' ? b.comment.trim().slice(0, 300) : null;
  await q(
    `INSERT INTO reflections(session_id, participant_id, skills, difficulties, comment) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (session_id, participant_id) DO UPDATE SET skills=EXCLUDED.skills, difficulties=EXCLUDED.difficulties, comment=EXCLUDED.comment, created_at=now()`,
    [s.id, p.id, JSON.stringify(skills), JSON.stringify(diffs), comment || null]);
  return json({ ok: true });
});
