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
  const { questions, stages } = await content();
  const qq = questions.find((x) => x.id === b.questionId);
  const st = stages.find((x) => x.idx === s.current_stage);
  if (!qq || !st || qq.stage_key !== st.key || !qq.hint) return err('bad_question', 'Көмек қолжетімсіз');
  await q('INSERT INTO hint_views(session_id, participant_id, question_id) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [s.id, p.id, qq.id]);
  return json({ hint: qq.hint });
});
