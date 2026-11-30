import { tx } from '@/lib/db';
import { json, err, body, wrap } from '@/lib/http';
import { participantByToken } from '@/lib/views';
import { content } from '@/lib/game';
import { checkAnswer, validAnswerShape } from '@/lib/check';

export const dynamic = 'force-dynamic';

export const POST = wrap(async (req) => {
  const b = await body(req);
  const p = await participantByToken(req.headers.get('x-token') || b.token);
  if (!p) return err('not_found', 'Тіркелу табылмады', 404);
  const reqId = String(b.reqId || '').slice(0, 64);
  if (reqId.length < 8) return err('bad_request', 'reqId қажет');
  const { questions, stages } = await content();
  const qq = questions.find((x) => x.id === b.questionId);
  if (!qq || !qq.team_key) return err('bad_question', 'Тапсырма табылмады');
  if (!validAnswerShape(qq.kind, b.answer)) return err('bad_answer', 'Жауап пішімі дұрыс емес');

  const result = await tx(async (c) => {
    const team = (await c.query('SELECT * FROM teams WHERE id=$1', [p.team_id])).rows[0];
    if (!team || team.key !== qq.team_key) return { error: 'team', message: 'Бұл басқа команданың тапсырмасы' };
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`team:${team.id}:${qq.id}`]);
    if (team.representative_id !== p.id) return { error: 'not_rep', message: 'Жауапты тек команда өкілі жібереді' };
    const s = (await c.query('SELECT * FROM sessions WHERE id=$1', [p.session_id])).rows[0];
    const st = stages.find((x) => x.idx === s.current_stage);
    const dup = (await c.query('SELECT correct, attempt_no FROM team_submissions WHERE session_id=$1 AND team_id=$2 AND client_req_id=$3', [s.id, team.id, reqId])).rows[0];
    if (dup) return { ok: true, duplicate: true, correct: dup.correct, attemptNo: dup.attempt_no };
    if (!st || st.key !== qq.stage_key) return { error: 'stage', message: 'Бұл кезең қазір белсенді емес' };
    if (s.stage_status === 'paused') return { error: 'paused', message: 'Ойын кідіртілді' };
    if (s.stage_status !== 'running') return { error: 'not_running', message: 'Кезең белсенді емес' };
    const prev = (await c.query('SELECT correct FROM team_submissions WHERE session_id=$1 AND team_id=$2 AND question_id=$3', [s.id, team.id, qq.id])).rows;
    if (prev.some((r: any) => r.correct)) return { ok: true, already: true, correct: true, attemptNo: prev.length };
    const correct = checkAnswer(qq.kind, qq.answer, b.answer);
    await c.query(
      `INSERT INTO team_submissions(session_id, team_id, question_id, field, submitted_by, answer, correct, attempt_no, client_req_id)
       VALUES ($1,$2,$3,'main',$4,$5,$6,$7,$8)`,
      [s.id, team.id, qq.id, p.id, JSON.stringify(b.answer), correct, prev.length + 1, reqId]);
    return { ok: true, correct, attemptNo: prev.length + 1 };
  });
  if ('error' in result) return err(result.error!, result.message!, 409);
  return json(result);
});
