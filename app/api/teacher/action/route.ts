import { tx } from '@/lib/db';
import { json, err, body, wrap } from '@/lib/http';
import { guard } from '@/lib/teacher';
import { content } from '@/lib/game';

export const dynamic = 'force-dynamic';

function shuffle<T>(a: T[]) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}

export const POST = wrap(async (req) => {
  const g = await guard(); if (g) return g;
  const b = await body(req);
  const sid = String(b.s || '').toUpperCase();
  const action = String(b.action || '');
  const { stages } = await content();

  const res = await tx(async (c) => {
    const s = (await c.query('SELECT * FROM sessions WHERE id=$1 FOR UPDATE', [sid])).rows[0];
    if (!s) return { error: 'Сессия табылмады' };
    const teams = (await c.query('SELECT * FROM teams WHERE session_id=$1 ORDER BY key', [sid])).rows;
    const teamByKey = (k: string) => teams.find((t: any) => t.key === k);
    const part = async (id: number) => (await c.query('SELECT * FROM participants WHERE id=$1 AND session_id=$2', [id, sid])).rows[0];
    let payload: any = { ...b }; delete payload.s; delete payload.action;

    switch (action) {
      case 'start':
        if (s.stage_status === 'paused') return { error: 'Кідіртілген — «Жалғастыру» басыңыз' };
        await c.query(`UPDATE sessions SET stage_status='running', stage_started_at=COALESCE(stage_started_at, now()), paused_at=NULL WHERE id=$1`, [sid]);
        // Командалық кезеңде өкілі жоқ командаға өкіл автоматты түрде тағайындалады
        await c.query(`UPDATE teams t SET representative_id = (SELECT p.id FROM participants p WHERE p.team_id=t.id AND p.removed=FALSE ORDER BY random() LIMIT 1)
          WHERE t.session_id=$1 AND (t.representative_id IS NULL OR NOT EXISTS (SELECT 1 FROM participants q WHERE q.id=t.representative_id AND q.team_id=t.id AND q.removed=FALSE))`, [sid]);
        break;
      case 'pause':
        if (s.stage_status !== 'running') return { error: 'Кезең жүріп жатқан жоқ' };
        await c.query(`UPDATE sessions SET stage_status='paused', paused_at=now() WHERE id=$1`, [sid]);
        break;
      case 'resume':
        if (s.stage_status !== 'paused') return { error: 'Кезең кідіртілмеген' };
        await c.query(`UPDATE sessions SET stage_status='running', paused_ms=paused_ms + (EXTRACT(EPOCH FROM now()-paused_at)*1000)::bigint, paused_at=NULL WHERE id=$1`, [sid]);
        break;
      case 'finish':
        await c.query(`UPDATE sessions SET stage_status='finished',
          paused_ms = paused_ms + CASE WHEN paused_at IS NULL THEN 0 ELSE (EXTRACT(EPOCH FROM now()-paused_at)*1000)::bigint END, paused_at=NULL WHERE id=$1`, [sid]);
        break;
      case 'reveal': await c.query('UPDATE sessions SET reveal=TRUE WHERE id=$1', [sid]); break;
      case 'hide': await c.query('UPDATE sessions SET reveal=FALSE WHERE id=$1', [sid]); break;
      case 'goto': {
        const idx = Number(b.idx);
        if (!stages.some((x) => x.idx === idx)) return { error: 'Кезең жоқ' };
        await c.query(`UPDATE sessions SET current_stage=$2, stage_status='waiting', reveal=FALSE, stage_started_at=NULL, paused_at=NULL, paused_ms=0, show_leaderboard=FALSE, quiz_index=0, quiz_open=TRUE WHERE id=$1`, [sid, idx]);
        payload = { from: s.current_stage, to: idx };
        break;
      }
      case 'quiz_next': {
        const n = (await c.query(`SELECT count(*)::int AS n FROM questions WHERE stage_key='quiz'`)).rows[0].n;
        if (s.quiz_index + 1 >= n) return { error: 'Бұл соңғы сұрақ' };
        await c.query('UPDATE sessions SET quiz_index=quiz_index+1, quiz_open=TRUE WHERE id=$1', [sid]);
        break;
      }
      case 'quiz_prev':
        if (s.quiz_index <= 0) return { error: 'Бұл бірінші сұрақ' };
        await c.query('UPDATE sessions SET quiz_index=quiz_index-1, quiz_open=FALSE WHERE id=$1', [sid]);
        break;
      case 'quiz_close': await c.query('UPDATE sessions SET quiz_open=FALSE WHERE id=$1', [sid]); break;
      case 'quiz_open': await c.query('UPDATE sessions SET quiz_open=TRUE WHERE id=$1', [sid]); break;
      case 'leaderboard': await c.query('UPDATE sessions SET show_leaderboard=NOT show_leaderboard WHERE id=$1', [sid]); break;
      case 'minutes': {
        const key = String(b.stageKey); const m = Math.round(Number(b.minutes));
        if (!stages.some((x) => x.key === key) || !(m >= 0 && m <= 45)) return { error: 'Уақыт 0–45 мин' };
        await c.query(`UPDATE sessions SET minutes_override = minutes_override || jsonb_build_object($2::text, $3::int) WHERE id=$1`, [sid, key, m]);
        break;
      }
      case 'assign_random': {
        const ps = (await c.query('SELECT id FROM participants WHERE session_id=$1 AND removed=FALSE', [sid])).rows;
        const order = shuffle(ps);
        const startWith = Math.random() < 0.5 ? 0 : 1; // тақ сан болса, артық орын кездейсоқ командаға
        for (const [i, p] of order.entries()) await c.query('UPDATE participants SET team_id=$1 WHERE id=$2', [teams[(i + startWith) % 2].id, p.id]);
        // Әр командаға өкіл бірден кездейсоқ тағайындалады (кейін тақтада ауыстыруға болады)
        await c.query(`UPDATE teams t SET representative_id = (SELECT p.id FROM participants p WHERE p.team_id=t.id AND p.removed=FALSE ORDER BY random() LIMIT 1) WHERE t.session_id=$1`, [sid]);
        payload = { count: ps.length };
        break;
      }
      case 'move': {
        const p = await part(Number(b.participantId)); if (!p) return { error: 'Оқушы табылмады' };
        const t = b.teamKey ? teamByKey(String(b.teamKey)) : null;
        await c.query('UPDATE participants SET team_id=$1 WHERE id=$2', [t ? t.id : null, p.id]);
        await c.query('UPDATE teams SET representative_id=NULL WHERE representative_id=$1 AND id<>COALESCE($2, -1)', [p.id, t ? t.id : null]);
        break;
      }
      case 'rename_team': {
        const t = teamByKey(String(b.teamKey)); const name = String(b.name || '').trim().slice(0, 24);
        if (!t || !name) return { error: 'Атау қажет' };
        await c.query('UPDATE teams SET name=$1 WHERE id=$2', [name, t.id]);
        break;
      }
      case 'set_rep': {
        const t = teamByKey(String(b.teamKey)); if (!t) return { error: 'Команда жоқ' };
        let pid: number | null = b.participantId ? Number(b.participantId) : null;
        if (b.random) {
          const mem = (await c.query('SELECT id FROM participants WHERE team_id=$1 AND removed=FALSE', [t.id])).rows;
          pid = mem.length ? mem[Math.floor(Math.random() * mem.length)].id : null;
        }
        if (pid) { const p = await part(pid); if (!p || p.team_id !== t.id) return { error: 'Өкіл осы команданың мүшесі болуы керек' }; }
        await c.query('UPDATE teams SET representative_id=$1 WHERE id=$2', [pid, t.id]);
        payload = { teamKey: t.key, participantId: pid };
        break;
      }
      case 'explanation': {
        const t = teamByKey(String(b.teamKey)); if (!t) return { error: 'Команда жоқ' };
        await c.query('UPDATE teams SET explanation_ok=$1 WHERE id=$2', [!!b.ok, t.id]);
        break;
      }
      case 'contribution': {
        const p = await part(Number(b.participantId)); if (!p) return { error: 'Оқушы табылмады' };
        if (![0, 0.5, 1].includes(Number(b.score))) return { error: 'Үлес: 0, 0,5 немесе 1' };
        payload = { participantId: p.id, score: Number(b.score) };
        break;
      }
      case 'grade_adjust': {
        const p = await part(Number(b.participantId)); if (!p) return { error: 'Оқушы табылмады' };
        const st = stages.find((x) => x.key === b.stage && x.study_max > 0); if (!st) return { error: 'Кезең жоқ' };
        const v = Number(String(b.value).replace(',', '.'));
        const reason = String(b.reason || '').trim();
        if (!(v >= 0 && v <= st.study_max)) return { error: `Балл 0…${st.study_max} аралығында` };
        if (reason.length < 3) return { error: 'Түзету себебін жазыңыз' };
        payload = { participantId: p.id, stage: st.key, value: v, reason: reason.slice(0, 200) };
        break;
      }
      case 'allow_rejoin': {
        const p = await part(Number(b.participantId)); if (!p) return { error: 'Оқушы табылмады' };
        await c.query('UPDATE participants SET rejoin_allowed=TRUE WHERE id=$1', [p.id]);
        break;
      }
      case 'remove': {
        const p = await part(Number(b.participantId)); if (!p) return { error: 'Оқушы табылмады' };
        await c.query('UPDATE participants SET removed=TRUE, team_id=NULL WHERE id=$1', [p.id]);
        await c.query('UPDATE teams SET representative_id=NULL WHERE representative_id=$1', [p.id]);
        break;
      }
      case 'close': await c.query('UPDATE sessions SET closed=NOT closed WHERE id=$1', [sid]); break;
      default: return { error: 'Белгісіз әрекет' };
    }
    await c.query('UPDATE sessions SET version=version+1 WHERE id=$1', [sid]);
    await c.query('INSERT INTO teacher_actions(session_id, action, payload) VALUES ($1,$2,$3)', [sid, action, JSON.stringify(payload)]);
    return { ok: true };
  });
  if ('error' in res) return err('action', res.error as string, 409);
  return json(res);
});
