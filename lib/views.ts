import { q } from './db';
import {
  content, sessionMeta, publicStage, publicQuestion, computeResults, skillAnalytics, reflectionAnalytics,
  recommendations, RULES_TEXT, GRADED_KINDS, SINGLE_TRY_STAGES, personalRepeat,
} from './game';

export async function participantByToken(token: string | null) {
  if (!token || token.length < 20) return null;
  const r = await q('SELECT * FROM participants WHERE token=$1 AND removed=FALSE', [token]);
  return r[0] || null;
}

const ONLINE_MS = 12_000;

// ---------- Оқушы телефоны ----------
export async function playState(token: string) {
  const p = await participantByToken(token);
  if (!p) return { error: 'not_found' as const };
  await q('UPDATE participants SET last_seen=now() WHERE id=$1', [p.id]);
  const meta = await sessionMeta(p.session_id);
  if (!meta) return { error: 'not_found' as const };
  const { s, st, teams, session } = meta;
  const { questions } = await content();
  const team = teams.find((t: any) => t.id === p.team_id) || null;

  const myAtts = await q('SELECT question_id, correct, attempt_no, answer FROM attempts WHERE session_id=$1 AND participant_id=$2 ORDER BY id', [s.id, p.id]);
  const hints = await q('SELECT question_id FROM hint_views WHERE session_id=$1 AND participant_id=$2', [s.id, p.id]);
  const hintSet = new Set(hints.map((h: any) => h.question_id));

  let stageQs = questions.filter((x) => x.stage_key === st.key);
  if (st.mode === 'team') stageQs = stageQs.filter((x) => team && x.team_key === team.key);
  if (st.key === 'quiz') stageQs = stageQs.filter((x) => x.ord === Number(s.quiz_index) + 1);
  const quizShow = st.key === 'quiz' && s.quiz_open === false;
  const teamSubs = team ? await q('SELECT question_id, correct, attempt_no, answer FROM team_submissions WHERE session_id=$1 AND team_id=$2 ORDER BY id', [s.id, team.id]) : [];

  const qs = stageQs.map((qq) => {
    const mine = st.mode === 'team' ? teamSubs.filter((a: any) => a.question_id === qq.id) : myAtts.filter((a: any) => a.question_id === qq.id);
    const solved = mine.some((a: any) => a.correct);
    const last = mine[mine.length - 1];
    const single = SINGLE_TRY_STAGES.has(st.key);
    return {
      ...publicQuestion(qq, s.reveal || quizShow),
      hint: hintSet.has(qq.id) ? qq.hint : null,
      attempts: mine.length,
      solved,
      last: last ? { correct: last.correct, answer: last.answer } : null,
      locked: solved || (single && mine.length > 0),
    };
  });

  const [me] = await computeResults(s.id, p.id);
  const members = team ? await q('SELECT id, name FROM participants WHERE team_id=$1 AND removed=FALSE ORDER BY name', [team.id]) : [];
  const refl = await q('SELECT skills, difficulties, comment FROM reflections WHERE session_id=$1 AND participant_id=$2', [s.id, p.id]);

  return {
    session,
    stage: publicStage(st, s.reveal),
    me: { id: p.id, name: p.name, team: team ? { key: team.key, name: team.name } : null, isRep: !!team && team.representative_id === p.id,
      xp: me?.xp ?? 0, level: me?.level ?? 1, study: me?.study ?? 0, studyMax: me?.studyMax ?? 10, stageScores: me?.stageScores ?? {},
      achievements: me?.achievements ?? {} },
    team: team ? { key: team.key, name: team.name, representative: members.find((m: any) => m.id === team.representative_id)?.name || null,
      explanationOk: team.explanation_ok, size: members.length } : null,
    questions: qs,
    reflection: refl[0] || null,
    repeat: ['summary', 'grades', 'thanks'].includes(st.key) ? await personalRepeat(s.id, p.id) : null,
    cloudWord: st.key === 'cloud' ? ((await q('SELECT word FROM cloud_words WHERE session_id=$1 AND participant_id=$2', [s.id, p.id]))[0]?.word || null) : null,
  };
}

// ---------- Тақта ----------
export async function boardState(sessionId: string, teacher: boolean) {
  const meta = await sessionMeta(sessionId);
  if (!meta) return null;
  const { s, st, teams, session } = meta;
  const { questions, stages } = await content();
  const parts = await q<{ id: number; name: string; team_id: number | null; online: boolean }>(
    `SELECT id, name, team_id, (now()-last_seen) < ($2 || ' milliseconds')::interval AS online
     FROM participants WHERE session_id=$1 AND removed=FALSE ORDER BY joined_at`, [s.id, String(ONLINE_MS)]);
  const n = parts.length;
  const stageQs = questions.filter((x) => x.stage_key === st.key);
  const ids = stageQs.map((x) => x.id);
  const atts = ids.length
    ? await q<{ participant_id: number; question_id: string; correct: boolean; attempt_no: number }>(
        `SELECT a.participant_id, a.question_id, a.correct, a.attempt_no FROM attempts a JOIN participants p ON p.id=a.participant_id
         WHERE a.session_id=$1 AND a.question_id = ANY($2) AND p.removed=FALSE`, [s.id, ids])
    : [];
  const finishedOrReveal = s.stage_status === 'finished' || s.reveal;

  const perQuestion = stageQs.map((qq) => {
    const a = atts.filter((x) => x.question_id === qq.id);
    const answeredBy = new Set(a.map((x) => x.participant_id)).size;
    const firstCorrect = a.filter((x) => x.attempt_no === 1 && x.correct).length;
    const solvedBy = new Set(a.filter((x) => x.correct).map((x) => x.participant_id)).size;
    return { ...publicQuestion(qq, s.reveal), answeredBy, denominator: n,
      ...(finishedOrReveal || teacher ? { firstCorrect, solvedBy } : {}) };
  });

  const teamView = teams.map((t: any) => {
    const mem = parts.filter((p) => p.team_id === t.id);
    return { id: t.id, key: t.key, name: t.name, explanationOk: t.explanation_ok,
      representative: mem.find((m) => m.id === t.representative_id)?.name || null,
      members: mem.map((m) => ({ id: m.id, name: m.name, online: m.online })) };
  });

  const out: any = {
    session, stage: publicStage(st, s.reveal), stages: stages.map((x) => ({ key: x.key, idx: x.idx, title: x.title, minutes: x.minutes })),
    participants: parts.map((p) => ({ id: p.id, name: p.name, team_id: p.team_id, online: p.online })),
    counts: { joined: n, online: parts.filter((p) => p.online).length },
    teams: teamView, questions: perQuestion,
  };

  // Кезеңге тән агрегаттар
  if (st.key === 'arena' || st.key === 'life' || st.key === 'quiz' || st.key === 'formula' || st.key === 'hw') {
    const graded = stageQs.filter((x) => GRADED_KINDS.has(x.kind));
    const solvedCount = (pid: number) => graded.filter((qq) => atts.some((a) => a.participant_id === pid && a.question_id === qq.id && a.correct)).length;
    const answeredCount = (pid: number) => graded.filter((qq) => atts.some((a) => a.participant_id === pid && a.question_id === qq.id)).length;
    out.progress = {
      total: graded.length,
      finished: parts.filter((p) => answeredCount(p.id) === graded.length).length,
      solvedTotal: parts.reduce((s2, p) => s2 + solvedCount(p.id), 0),
      perParticipant: st.key === 'arena' ? parts.map((p) => ({ id: p.id, team_id: p.team_id, solved: solvedCount(p.id), answered: answeredCount(p.id) })) : undefined,
    };
  }
  if (st.key === 'strategy') {
    const subs = await q('SELECT team_id, question_id, correct, attempt_no FROM team_submissions WHERE session_id=$1 ORDER BY id', [s.id]);
    out.city = teams.map((t: any) => {
      const tq = stageQs.filter((x) => x.team_key === t.key);
      return { teamId: t.id, key: t.key, explanationOk: t.explanation_ok,
        parts: tq.map((qq) => ({ questionId: qq.id, build: qq.data.build, attempts: subs.filter((x: any) => x.team_id === t.id && x.question_id === qq.id).length,
          built: subs.some((x: any) => x.team_id === t.id && x.question_id === qq.id && x.correct) })) };
    });
  }
  if (st.key === 'quiz') {
    const qi = Number(s.quiz_index); const cq = stageQs.find((x) => x.ord === qi + 1);
    const closed = s.quiz_open === false;
    if (cq) {
      const a = atts.filter((x) => x.question_id === cq.id);
      const answers = await q<{ participant_id: number; answer: any }>(
        `SELECT participant_id, answer FROM attempts WHERE session_id=$1 AND question_id=$2 AND attempt_no=1`, [s.id, cq.id]);
      out.quiz = {
        index: qi, total: stageQs.length, open: !closed,
        question: publicQuestion(cq, closed || s.reveal),
        answered: parts.map((p) => {
          const at = a.find((x) => x.participant_id === p.id && x.attempt_no === 1);
          return { id: p.id, name: p.name, team_id: p.team_id, answered: !!at, ...(closed && at ? { correct: at.correct } : {}) };
        }),
        distribution: closed ? (cq.data.options || []).map((o: any) => ({ id: o.id, count: answers.filter((x) => x.answer === o.id).length })) : null,
      };
    }
  }
  if (st.key === 'cloud') {
    const w = await q<{ word: string }>(`SELECT c.word FROM cloud_words c JOIN participants p ON p.id=c.participant_id WHERE c.session_id=$1 AND p.removed=FALSE`, [s.id]);
    const m = new Map<string, number>();
    for (const x of w) { const k = x.word.trim().toLocaleLowerCase('kk'); m.set(k, (m.get(k) || 0) + 1); }
    out.cloud = { submitted: w.length, words: [...m.entries()].map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count) };
  }
  if (st.key === 'grades') {
    const res = await computeResults(s.id);
    out.grades = res.map((r) => ({ id: r.id, name: r.name, team_id: r.team_id, study: r.study, studyMax: r.studyMax, xp: r.xp, level: r.level, achievements: r.achievements,
      stages: Object.fromEntries(Object.entries(r.stageScores).map(([k, v]) => [k, { final: v.final, max: v.max, adjusted: !!v.adjusted }])) }));
  }
  if (st.key === 'quiz' && s.show_leaderboard) {
    const res = await computeResults(s.id);
    // Тек үздік бестік, төменгі орындар жарияланбайды
    out.leaderboard = res.map((r) => ({ name: r.name, xp: r.xp })).sort((a, b) => b.xp - a.xp).slice(0, 5);
  }
  if (st.key === 'reflection' || st.key === 'summary') {
    const sk = await skillAnalytics(s.id);
    const rf = await reflectionAnalytics(s.id);
    out.analytics = { skills: sk, reflection: rf };
    if (st.key === 'summary') {
      const res = await computeResults(s.id);
      const autoQs = questions.filter((x) => GRADED_KINDS.has(x.kind) && !x.team_key);
      const allFirst = await q<{ correct: boolean }>(
        `SELECT a.correct FROM attempts a JOIN participants p ON p.id=a.participant_id WHERE a.session_id=$1 AND a.attempt_no=1 AND p.removed=FALSE`, [s.id]);
      const completedAll = res.filter((r) => ['hw', 'formula', 'arena', 'life', 'quiz'].every((k) => (r.stageScores[k]?.answered || 0) === (r.stageScores[k]?.total || 0))).length;
      out.summary = {
        participants: n,
        completed: completedAll,
        answeredFirst: allFirst.length,
        expectedFirst: autoQs.length * n,
        accuracy: allFirst.length ? allFirst.filter((x) => x.correct).length / allFirst.length : null,
        needRepeat: sk.filter((x) => x.answered >= 3 && (x.accuracy ?? 1) < 0.7).map((x) => x.title),
        recommendations: recommendations(sk, rf),
        rules: RULES_TEXT,
      };
    }
  }
  return out;
}
