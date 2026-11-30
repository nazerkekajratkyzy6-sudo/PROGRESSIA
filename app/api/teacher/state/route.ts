import { q } from '@/lib/db';
import { json, err, wrap } from '@/lib/http';
import { guard } from '@/lib/teacher';
import { boardState } from '@/lib/views';
import { computeResults, content } from '@/lib/game';

export const dynamic = 'force-dynamic';

export const GET = wrap(async (req) => {
  const g = await guard(); if (g) return g;
  const sid = (new URL(req.url).searchParams.get('s') || '').toUpperCase();
  const board = await boardState(sid, true);
  if (!board) return err('no_session', 'Сессия табылмады', 404);
  const { questions } = await content();
  const results = await computeResults(sid);
  const why = await q(`SELECT p.name, a.answer FROM attempts a JOIN participants p ON p.id=a.participant_id
    WHERE a.session_id=$1 AND a.question_id='life-why' AND p.removed=FALSE ORDER BY a.id`, [sid]);
  const comments = await q(`SELECT p.name, r.comment FROM reflections r JOIN participants p ON p.id=r.participant_id
    WHERE r.session_id=$1 AND r.comment IS NOT NULL AND p.removed=FALSE ORDER BY r.id`, [sid]);
  const contributions = await q(`SELECT DISTINCT ON ((payload->>'participantId')::int) (payload->>'participantId')::int AS pid, (payload->>'score')::numeric AS score
    FROM teacher_actions WHERE session_id=$1 AND action='contribution' ORDER BY (payload->>'participantId')::int, id DESC`, [sid]);
  const parts = await q('SELECT id, name, team_id, rejoin_allowed, last_seen FROM participants WHERE session_id=$1 AND removed=FALSE ORDER BY name', [sid]);
  const teamSubs = await q(`SELECT t.key, ts.question_id, ts.answer, ts.correct, ts.attempt_no FROM team_submissions ts JOIN teams t ON t.id=ts.team_id WHERE ts.session_id=$1 ORDER BY ts.id`, [sid]);
  const keys = Object.fromEntries(questions.map((x) => [x.id, x.kind === 'numeric' ? x.answer.value : x.answer.id ?? null]));
  return json({ board, results, justifications: why, comments, contributions, participants: parts, teamSubs, keys });
});
