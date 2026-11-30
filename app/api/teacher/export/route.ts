import { q } from '@/lib/db';
import { err, wrap } from '@/lib/http';
import { guard } from '@/lib/teacher';
import { computeResults, content } from '@/lib/game';

export const dynamic = 'force-dynamic';

const cell = (v: any) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[";\n,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET = wrap(async (req) => {
  const g = await guard(); if (g) return g;
  const url = new URL(req.url);
  const sid = (url.searchParams.get('s') || '').toUpperCase();
  const kind = url.searchParams.get('kind') || 'results';
  const s = (await q('SELECT * FROM sessions WHERE id=$1', [sid]))[0];
  if (!s) return err('no_session', 'Сессия табылмады', 404);
  const { stages } = await content();
  const graded = stages.filter((x) => x.study_max > 0);
  let rows: any[][] = [];
  if (kind === 'attempts') {
    rows.push(['Оқушы', 'Тапсырма', 'Жауап', 'Дұрыс', 'Әрекет №', 'Көмек', 'XP', 'Уақыты (мс)', 'Жіберілген']);
    const a = await q(`SELECT p.name, a.question_id, a.answer, a.correct, a.attempt_no, a.hint_used, a.xp, a.ms_taken, a.created_at
      FROM attempts a JOIN participants p ON p.id=a.participant_id WHERE a.session_id=$1 ORDER BY p.name, a.id`, [sid]);
    for (const r of a) rows.push([r.name, r.question_id, typeof r.answer === 'string' ? r.answer : JSON.stringify(r.answer), r.correct ? 'иә' : 'жоқ', r.attempt_no, r.hint_used ? 'иә' : 'жоқ', r.xp, r.ms_taken ?? '', new Date(r.created_at).toISOString()]);
  } else {
    const res = await computeResults(sid);
    const teams = await q('SELECT id, name FROM teams WHERE session_id=$1', [sid]);
    rows.push(['Оқушы', 'Команда', ...graded.map((x) => `${x.title} (макс ${x.study_max})`), 'Оқу балы (макс 10)', 'Ойын XP', 'Деңгей', 'Түзету себептері']);
    for (const r of res) {
      rows.push([r.name, teams.find((t: any) => t.id === r.team_id)?.name || '',
        ...graded.map((x) => { const v = r.stageScores[x.key]; return v?.final === null || v?.final === undefined ? 'бағаланбаған' : String(v.final).replace('.', ','); }),
        String(r.study).replace('.', ','), r.xp, r.level,
        graded.map((x) => r.stageScores[x.key]?.adjusted ? `${x.title}: ${r.stageScores[x.key].adjusted!.reason}` : '').filter(Boolean).join(' | ')]);
    }
  }
  const csv = '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
  return new Response(csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="progress-${sid}-${kind}.csv"`, 'Cache-Control': 'no-store' },
  });
});
