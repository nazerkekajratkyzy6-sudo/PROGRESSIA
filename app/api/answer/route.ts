import { tx } from '@/lib/db';
import { json, err, body, wrap } from '@/lib/http';
import { participantByToken } from '@/lib/views';
import { content, getSession, SINGLE_TRY_STAGES } from '@/lib/game';
import { checkAnswer, validAnswerShape } from '@/lib/check';

export const dynamic = 'force-dynamic';

function xpFor(stageKey: string, kind: string, correct: boolean, attemptNo: number, ms: number | null) {
  if (kind === 'text') return attemptNo === 1 ? 20 : 0;
  if (!correct) return 0;
  if (attemptNo > 1) return 30; // түзетілген жауап — бір рет, аз XP
  let xp = 100;
  if (stageKey === 'quiz' && ms !== null) xp += ms <= 10_000 ? 50 : ms <= 20_000 ? 30 : ms <= 30_000 ? 10 : 0;
  return xp;
}

export const POST = wrap(async (req) => {
  const b = await body(req);
  const p = await participantByToken(req.headers.get('x-token') || b.token);
  if (!p) return err('not_found', 'Тіркелу табылмады', 404);
  const reqId = String(b.reqId || '').slice(0, 64);
  if (reqId.length < 8) return err('bad_request', 'reqId қажет');
  const { questions, stages } = await content();
  const qq = questions.find((x) => x.id === b.questionId);
  if (!qq || qq.team_key) return err('bad_question', 'Тапсырма табылмады');
  if (!validAnswerShape(qq.kind, b.answer)) return err('bad_answer', 'Жауап пішімі дұрыс емес (мысалы: 12; −3,5; 1/4)');
  const ms = Number.isFinite(Number(b.msTaken)) ? Math.max(0, Math.min(600_000, Math.round(Number(b.msTaken)))) : null;

  const result = await tx(async (c) => {
    // Бір оқушы + бір тапсырма бойынша қатар сұраныстарды тізбектейміз (екі вкладка, қайта жіберу)
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${p.id}:${qq.id}`]);
    const s = (await c.query('SELECT * FROM sessions WHERE id=$1', [p.session_id])).rows[0];
    const st = stages.find((x) => x.idx === s.current_stage);
    const dup = (await c.query('SELECT correct, attempt_no, xp FROM attempts WHERE session_id=$1 AND participant_id=$2 AND client_req_id=$3', [s.id, p.id, reqId])).rows[0];
    if (dup) return { ok: true, duplicate: true, correct: qq.kind === 'text' ? null : dup.correct, attemptNo: dup.attempt_no, xp: 0 };
    if (!st || st.key !== qq.stage_key) return { error: 'stage', message: 'Бұл кезең қазір белсенді емес' };
    if (s.stage_status === 'paused') return { error: 'paused', message: 'Ойын кідіртілді. Күте тұр.' };
    if (s.stage_status !== 'running') return { error: 'not_running', message: 'Кезең әлі басталмаған немесе аяқталған' };
    if (st.key === 'quiz' && (qq.ord !== Number(s.quiz_index) + 1 || !s.quiz_open)) return { error: 'quiz_closed', message: 'Бұл сұрақ қазір ашық емес' };
    const prev = (await c.query('SELECT correct FROM attempts WHERE session_id=$1 AND participant_id=$2 AND question_id=$3', [s.id, p.id, qq.id])).rows;
    if (prev.some((r: any) => r.correct)) return { ok: true, already: true, correct: true, attemptNo: prev.length, xp: 0 };
    if (SINGLE_TRY_STAGES.has(st.key) && prev.length > 0) return { error: 'single_try', message: 'Бұл сұраққа жауап берілді' };
    if (qq.kind === 'text' && prev.length > 0) return { ok: true, already: true, correct: null, attemptNo: prev.length, xp: 0 };
    const correct = checkAnswer(qq.kind, qq.answer, b.answer);
    const attemptNo = prev.length + 1;
    const hint = (await c.query('SELECT 1 FROM hint_views WHERE session_id=$1 AND participant_id=$2 AND question_id=$3', [s.id, p.id, qq.id])).rowCount! > 0;
    const xp = xpFor(st.key, qq.kind, correct, attemptNo, ms);
    const answer = typeof b.answer === 'string' ? b.answer.slice(0, 400) : b.answer;
    await c.query(
      `INSERT INTO attempts(session_id, participant_id, question_id, answer, correct, attempt_no, hint_used, xp, ms_taken, client_req_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [s.id, p.id, qq.id, JSON.stringify(answer), qq.kind === 'text' ? true : correct, attemptNo, hint, xp, ms, reqId]);
    return { ok: true, correct: qq.kind === 'text' ? null : correct, attemptNo, xp, canRetry: !correct && !SINGLE_TRY_STAGES.has(st.key) };
  });
  if ('error' in result) return err(result.error!, result.message!, 409);
  return json(result);
});
