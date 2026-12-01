import { q } from './db';

export type Stage = {
  key: string; idx: number; title: string; minutes: number; mode: string; study_max: number;
  descriptor: string[]; assessment: string[]; extra: any;
};
export type Question = {
  id: string; stage_key: string; ord: number; kind: string; team_key: string | null; source: string | null;
  prompt: string; data: any; hint: string | null; solution: string | null; answer: any; skill: string;
};

let cache: { at: number; stages: Stage[]; questions: Question[] } | null = null;

export async function content() {
  if (cache && Date.now() - cache.at < 60_000) return cache;
  const stages = (await q<Stage>('SELECT * FROM stages ORDER BY idx')).map((s) => ({ ...s, study_max: Number(s.study_max) }));
  const questions = await q<Question>('SELECT * FROM questions ORDER BY stage_key, ord');
  cache = { at: Date.now(), stages, questions };
  return cache;
}

export const GRADED_KINDS = new Set(['numeric', 'choice', 'slot']);
export const AUTO_STAGES = ['hw', 'formula', 'arena', 'life', 'quiz'];
export const SINGLE_TRY_STAGES = new Set(['quiz']);

export async function getSession(id: string) {
  const r = await q('SELECT *, (EXTRACT(EPOCH FROM now())*1000)::bigint AS now_ms FROM sessions WHERE id=$1', [id.toUpperCase()]);
  return r[0] || null;
}

export function timerOf(s: any, minutes: number) {
  const now = Number(s.now_ms);
  if (!s.stage_started_at) return { totalMs: minutes * 60_000, elapsedMs: 0, remainingMs: minutes * 60_000 };
  const start = new Date(s.stage_started_at).getTime();
  const pausedNow = s.paused_at ? now - new Date(s.paused_at).getTime() : 0;
  const elapsed = Math.max(0, now - start - Number(s.paused_ms) - pausedNow);
  return { totalMs: minutes * 60_000, elapsedMs: elapsed, remainingMs: minutes * 60_000 - elapsed };
}

export function publicStage(st: Stage, reveal: boolean) {
  const extra = { ...(st.extra || {}) };
  if (st.key === 'homework' && !reveal) delete extra.solutions;
  if (st.key === 'hw' && !reveal) delete extra.steps;
  return { key: st.key, idx: st.idx, title: st.title, minutes: st.minutes, mode: st.mode, study_max: st.study_max,
    descriptor: st.descriptor, assessment: st.assessment, extra };
}

export function publicQuestion(qq: Question, reveal: boolean) {
  return {
    id: qq.id, ord: qq.ord, kind: qq.kind, team_key: qq.team_key, source: qq.source, prompt: qq.prompt, data: qq.data,
    skill: qq.skill, hasHint: !!qq.hint,
    ...(reveal ? { solution: qq.solution, key: qq.kind === 'numeric' ? qq.answer.value : qq.answer.id ?? null, full: qq.answer.full ?? null } : {}),
  };
}

export async function sessionMeta(sessionId: string) {
  const s = await getSession(sessionId);
  if (!s) return null;
  const { stages } = await content();
  const st = stages.find((x) => x.idx === s.current_stage) || stages[0];
  const teams = await q('SELECT id, key, name, representative_id, explanation_ok FROM teams WHERE session_id=$1 ORDER BY key', [s.id]);
  return {
    s, st, teams,
    session: {
      id: s.id, title: s.title, stage: s.current_stage, stageKey: st.key, status: s.stage_status, reveal: s.reveal,
      showLeaderboard: s.show_leaderboard, closed: s.closed, quizIndex: Number(s.quiz_index || 0), quizOpen: s.quiz_open !== false, version: Number(s.version), timer: timerOf(s, Number(s.minutes_override?.[st.key] ?? st.minutes)), minutes: Number(s.minutes_override?.[st.key] ?? st.minutes),
      stageCount: stages.length,
    },
  };
}

// ---------- Есептеу: XP, оқу балдары, жетістіктер ----------
export type AttemptRow = { participant_id: number; question_id: string; correct: boolean; attempt_no: number; xp: number; ms_taken: number | null; hint_used: boolean; created_at: string };

export async function loadAttempts(sessionId: string, participantId?: number) {
  return q<AttemptRow>(
    `SELECT participant_id, question_id, correct, attempt_no, xp, ms_taken, hint_used, created_at FROM attempts
     WHERE session_id=$1 ${participantId ? 'AND participant_id=$2' : ''} ORDER BY id`,
    participantId ? [sessionId, participantId] : [sessionId],
  );
}

export async function loadTeacherActions(sessionId: string, actions: string[]) {
  return q<{ action: string; payload: any; created_at: string }>(
    'SELECT action, payload, created_at FROM teacher_actions WHERE session_id=$1 AND action = ANY($2) ORDER BY id',
    [sessionId, actions],
  );
}

export function round2(n: number) { return Math.round(n * 100) / 100; }

export async function computeResults(sessionId: string, onlyParticipant?: number) {
  const { stages, questions } = await content();
  const parts = await q<{ id: number; name: string; team_id: number | null; removed: boolean }>(
    `SELECT id, name, team_id, removed FROM participants WHERE session_id=$1 AND removed=FALSE ${onlyParticipant ? 'AND id=$2' : ''} ORDER BY name`,
    onlyParticipant ? [sessionId, onlyParticipant] : [sessionId],
  );
  const atts = await loadAttempts(sessionId, onlyParticipant);
  const acts = await loadTeacherActions(sessionId, ['contribution', 'grade_adjust']);
  const teamOk = await q<{ team_id: number; question_id: string; first: boolean }>(
    `SELECT team_id, question_id, bool_or(correct AND attempt_no=1) AS first FROM team_submissions
     WHERE session_id=$1 AND correct GROUP BY team_id, question_id`, [sessionId]);
  const refl = await q<{ participant_id: number }>('SELECT participant_id FROM reflections WHERE session_id=$1', [sessionId]);
  const reflSet = new Set(refl.map((r) => r.participant_id));
  const qById = new Map(questions.map((x) => [x.id, x]));

  const contribution = new Map<number, number>();
  const adjust = new Map<string, { value: number; reason: string }>();
  for (const a of acts) {
    if (a.action === 'contribution') contribution.set(Number(a.payload.participantId), Number(a.payload.score));
    if (a.action === 'grade_adjust') adjust.set(`${a.payload.participantId}:${a.payload.stage}`, { value: Number(a.payload.value), reason: a.payload.reason });
  }

  return parts.map((p) => {
    const mine = atts.filter((a) => a.participant_id === p.id);
    let xp = mine.reduce((s, a) => s + a.xp, 0) + teamOk.filter((t) => t.team_id === p.team_id).reduce((s, t) => s + (t.first ? 60 : 30), 0) + (reflSet.has(p.id) ? 50 : 0);
    const stageScores: Record<string, { auto: number | null; final: number | null; max: number; firstCorrect: number; total: number; answered: number; adjusted?: { value: number; reason: string } }> = {};
    for (const st of stages) {
      if (!st.study_max) continue;
      let auto: number | null = null; let firstCorrect = 0; let total = 0; let answered = 0;
      if (AUTO_STAGES.includes(st.key)) {
        const qs = questions.filter((x) => x.stage_key === st.key && GRADED_KINDS.has(x.kind));
        total = qs.length;
        for (const qq of qs) {
          const first = mine.find((a) => a.question_id === qq.id && a.attempt_no === 1);
          if (first) answered++;
          if (first?.correct) firstCorrect++;
        }
        auto = total ? round2((st.study_max * firstCorrect) / total) : 0;
      } else if (st.key === 'strategy') {
        auto = contribution.has(p.id) ? round2(st.study_max * contribution.get(p.id)!) : null;
      }
      const adj = adjust.get(`${p.id}:${st.key}`);
      stageScores[st.key] = { auto, final: adj ? adj.value : auto, max: st.study_max, firstCorrect, total, answered, ...(adj ? { adjusted: adj } : {}) };
    }
    const study = round2(Object.values(stageScores).reduce((s, v) => s + (v.final || 0), 0));
    const studyMax = Object.values(stageScores).reduce((s, v) => s + v.max, 0);

    // Жетістіктер (ойын ережелері, оқу бағасына әсер етпейді)
    const firsts = mine.filter((a) => a.attempt_no === 1 && GRADED_KINDS.has(qById.get(a.question_id)?.kind || ''));
    const fastCorrect = firsts.filter((a) => a.correct && a.ms_taken !== null && a.ms_taken <= 15_000 &&
      ['arena', 'quiz'].includes(qById.get(a.question_id)?.stage_key || '')).length;
    const acc = firsts.length ? firsts.filter((a) => a.correct).length / firsts.length : 0;
    const masterIds = questions.filter((x) => ['arena', 'quiz'].includes(x.stage_key)).map((x) => x.id);
    const master = masterIds.every((id) => firsts.find((a) => a.question_id === id)?.correct);
    const achievements = {
      fast: fastCorrect >= 3,
      accuracy: firsts.length >= 8 && acc >= 0.8,
      master,
    };
    return { id: p.id, name: p.name, team_id: p.team_id, xp, level: 1 + Math.floor(xp / 400), study, studyMax, stageScores, achievements, reflected: reflSet.has(p.id) };
  });
}

// ---------- Аналитика: дағдылар бойынша нақты нәтиже ----------
export async function skillAnalytics(sessionId: string) {
  const { questions, stages } = await content();
  const skills: { key: string; title: string }[] = stages.find((s) => s.key === 'reflection')?.extra?.skills || [];
  const atts = await q<{ participant_id: number; question_id: string; correct: boolean }>(
    `SELECT a.participant_id, a.question_id, a.correct FROM attempts a JOIN participants p ON p.id=a.participant_id
     WHERE a.session_id=$1 AND a.attempt_no=1 AND p.removed=FALSE`, [sessionId]);
  const teamAtts = await q<{ question_id: string; correct: boolean }>(
    'SELECT question_id, correct FROM team_submissions WHERE session_id=$1 AND attempt_no=1', [sessionId]);
  const present = Number((await q('SELECT count(*)::int AS n FROM participants WHERE session_id=$1 AND removed=FALSE', [sessionId]))[0].n);
  return skills.map((sk) => {
    const qs = questions.filter((x) => x.skill === sk.key && GRADED_KINDS.has(x.kind));
    const ids = new Set(qs.filter((x) => !x.team_key).map((x) => x.id));
    const tids = new Set(qs.filter((x) => x.team_key).map((x) => x.id));
    const rel = atts.filter((a) => ids.has(a.question_id));
    const trel = teamAtts.filter((a) => tids.has(a.question_id));
    const answered = rel.length + trel.length;
    const correct = rel.filter((a) => a.correct).length + trel.filter((a) => a.correct).length;
    const expected = ids.size * present + tids.size; // командалық тапсырма бір команда үшін бір рет
    return { key: sk.key, title: sk.title, answered, correct, expected, missing: Math.max(0, expected - answered),
      accuracy: answered ? correct / answered : null };
  });
}

export async function reflectionAnalytics(sessionId: string) {
  const { stages } = await content();
  const ex = stages.find((s) => s.key === 'reflection')?.extra || {};
  const rows = await q<{ skills: any; difficulties: string[] }>(
    `SELECT r.skills, r.difficulties FROM reflections r JOIN participants p ON p.id=r.participant_id WHERE r.session_id=$1 AND p.removed=FALSE`, [sessionId]);
  const skills = (ex.skills || []).map((sk: any) => {
    const counts: Record<string, number> = { can: 0, help: 0, repeat: 0 };
    for (const r of rows) if (r.skills?.[sk.key]) counts[r.skills[sk.key]] = (counts[r.skills[sk.key]] || 0) + 1;
    return { key: sk.key, title: sk.title, counts };
  });
  const diff = (ex.difficulties || []).map((d: any) => ({ key: d.key, title: d.title, count: rows.filter((r) => (r.difficulties || []).includes(d.key)).length }));
  return { submitted: rows.length, skills, difficulties: diff };
}

export const SKILL_TIPS: Record<string, string> = {
  diff: 'Айырымды табуды қайталау: $d=a_{n+1}-a_n$, екі мүше арасы алыс болса $d=\\dfrac{a_m-a_k}{m-k}$.',
  an: '$a_n=a_1+(n-1)d$ формуласындағы $n-1$ қадамға 2–3 жаттығу орындау.',
  asum: 'Қосынды формуласын екі түрде салыстыру: $\\dfrac{a_1+a_n}{2}\\cdot n$ және $\\dfrac{2a_1+(n-1)d}{2}\\cdot n$.',
  q: 'Еселікті табу: $q=\\dfrac{b_{n+1}}{b_n}$; бөлшек еселікке мысал қарастыру.',
  bn: '$b_n=b_1q^{n-1}$ бойынша дәрежені есептеуге жаттығу (бөлшек $q$ үшін де).',
  gsum: 'Геометриялық қосындыны мүшелерін тікелей қосып тексеру, сосын формуламен есептеу.',
};

// Оқушының жеке «нені қайталау керек» карточкасы: өз бірінші жауаптары бойынша
export async function personalRepeat(sessionId: string, participantId: number) {
  const { questions, stages } = await content();
  const skills: { key: string; title: string }[] = stages.find((s) => s.key === 'reflection')?.extra?.skills || [];
  const atts = await q<{ question_id: string; correct: boolean }>(
    'SELECT question_id, correct FROM attempts WHERE session_id=$1 AND participant_id=$2 AND attempt_no=1', [sessionId, participantId]);
  return skills.map((sk) => {
    const qs = questions.filter((x) => x.skill === sk.key && GRADED_KINDS.has(x.kind) && !x.team_key);
    const wrong = qs.filter((x) => atts.some((a) => a.question_id === x.id && !a.correct));
    const missing = qs.filter((x) => !atts.some((a) => a.question_id === x.id));
    const correct = qs.length - wrong.length - missing.length;
    return { key: sk.key, title: sk.title, total: qs.length, correct, wrong: wrong.length, missing: missing.length,
      sources: wrong.map((x) => x.source).filter(Boolean), tip: SKILL_TIPS[sk.key] };
  }).filter((x) => x.wrong > 0 || x.missing > 0);
}

// Ашық ережелер бойынша ұсыныстар (жасанды интеллект емес — алгоритмдік талдау)
export function recommendations(skillStats: Awaited<ReturnType<typeof skillAnalytics>>, refl: Awaited<ReturnType<typeof reflectionAnalytics>>) {
  const out: string[] = [];
  const tips = SKILL_TIPS;
  for (const s of skillStats) {
    if (s.answered < 3) continue;
    if ((s.accuracy ?? 1) < 0.7) out.push(`«${s.title}» — дәлдік ${Math.round((s.accuracy || 0) * 100)}% (${s.correct}/${s.answered}). ${tips[s.key] || ''}`);
  }
  const top = [...refl.difficulties].filter((d) => d.key !== 'none' && d.count > 0).sort((a, b) => b.count - a.count)[0];
  if (top && refl.submitted >= 3 && top.count / refl.submitted >= 0.3) out.push(`Оқушылар жиі атаған қиындық: «${top.title}» (${top.count}/${refl.submitted}). Келесі сабақтың басында осыған 3–5 минут бөлу.`);
  return out;
}

export const RULES_TEXT = [
  'Нақты нәтиже — әр тапсырмаға берілген бірінші жауап; түзетілген жауап бөлек сақталады.',
  'Жауап бермеген оқушы «жауап жоқ» деп есептеледі, қате жауапқа қосылмайды.',
  'Ұсыныс шарты: кемінде 3 жауап бар дағдыда дәлдік 70%-дан төмен болса.',
  'Қиындық туралы ұсыныс: оны рефлексия жіберген оқушылардың кемінде 30%-ы атаса.',
  'Бұл — алдын ала берілген ережелер бойынша алгоритмдік талдау, жасанды интеллект қолданылмайды.',
];
