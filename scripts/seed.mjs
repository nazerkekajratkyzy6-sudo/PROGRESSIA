import fs from 'node:fs';
import { client } from './db.mjs';
import { STAGES, QUESTIONS, LESSON, SKILLS, DIFFICULTIES, SELF_LEVELS, LIFE_STORY, STRATEGY_STORY, HOMEWORK, HW_STEPS } from '../db/seed/content.mjs';

const extras = {
  lobby: { lesson: LESSON },
  hw: { steps: HW_STEPS },
  life: { story: LIFE_STORY },
  strategy: { stories: STRATEGY_STORY },
  homework: { items: HOMEWORK.map(({ solution, ...rest }) => rest), solutions: HOMEWORK.map((h) => h.solution) },
  reflection: { skills: SKILLS, difficulties: DIFFICULTIES, levels: SELF_LEVELS },
  summary: { skills: SKILLS },
};

const c = client();
await c.connect();
await c.query('BEGIN');
for (const s of STAGES) {
  await c.query(
    `INSERT INTO stages(key, idx, title, minutes, mode, study_max, descriptor, assessment, extra)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT (key) DO UPDATE SET idx=EXCLUDED.idx, title=EXCLUDED.title, minutes=EXCLUDED.minutes, mode=EXCLUDED.mode,
       study_max=EXCLUDED.study_max, descriptor=EXCLUDED.descriptor, assessment=EXCLUDED.assessment, extra=EXCLUDED.extra`,
    [s.key, s.idx + 1000, s.title, s.minutes, s.mode, s.study_max, JSON.stringify(s.descriptor), JSON.stringify(s.assessment),
     JSON.stringify({ ...(extras[s.key] || {}), robot: s.robot })],
  );
}
// idx уақытша +1000 — UNIQUE қақтығысын болдырмау үшін; енді нақты мәнге қайтарамыз
for (const s of STAGES) await c.query('UPDATE stages SET idx=$1 WHERE key=$2', [s.idx, s.key]);

for (const q of QUESTIONS) {
  const answer = q.reveal ? { ...q.answer, full: q.reveal } : q.answer;
  await c.query(
    `INSERT INTO questions(id, stage_key, ord, kind, team_key, source, prompt, data, hint, solution, answer, skill)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (id) DO UPDATE SET stage_key=EXCLUDED.stage_key, ord=EXCLUDED.ord, kind=EXCLUDED.kind, team_key=EXCLUDED.team_key,
       source=EXCLUDED.source, prompt=EXCLUDED.prompt, data=EXCLUDED.data, hint=EXCLUDED.hint, solution=EXCLUDED.solution,
       answer=EXCLUDED.answer, skill=EXCLUDED.skill`,
    [q.id, q.stage, q.ord, q.kind, q.team_key || null, q.source || null, q.prompt, JSON.stringify(q.data || {}),
     q.hint || null, q.solution || null, JSON.stringify(answer), q.skill],
  );
}

// Сынып тізімі: CLASS_LIST айнымалысы немесе data/class-list.txt (GitHub-қа жүктелмейді)
let names = [];
if (process.env.CLASS_LIST) names = process.env.CLASS_LIST.split(/[;,\n]/);
else if (fs.existsSync('data/class-list.txt')) names = fs.readFileSync('data/class-list.txt', 'utf8').split(/\r?\n/);
names = names.map((n) => n.trim()).filter(Boolean);
for (const [i, n] of names.entries()) {
  await c.query(
    `INSERT INTO roster(name, sort_order) VALUES ($1,$2) ON CONFLICT (name) DO UPDATE SET sort_order=EXCLUDED.sort_order, active=TRUE`,
    [n, i + 1],
  );
}
await c.query('COMMIT');
console.log(`✓ ${STAGES.length} кезең, ${QUESTIONS.length} тапсырма, ${names.length} оқушы (тізім)`);
await c.end();
