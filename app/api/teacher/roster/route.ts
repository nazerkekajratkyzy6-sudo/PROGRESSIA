import { q, tx } from '@/lib/db';
import { json, err, body, wrap } from '@/lib/http';
import { guard } from '@/lib/teacher';

export const dynamic = 'force-dynamic';

export const GET = wrap(async () => {
  const g = await guard(); if (g) return g;
  return json({ roster: await q('SELECT id, name, active FROM roster ORDER BY sort_order, name') });
});

// Тізімді толық ауыстыру: жоқ есімдер белсенді емес болады (тарих сақталады)
export const PUT = wrap(async (req) => {
  const g = await guard(); if (g) return g;
  const b = await body(req);
  const names: string[] = String(b.text || '').split(/\r?\n|;/).map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
  if (names.length > 60) return err('too_many', 'Тізім тым ұзын');
  if (new Set(names).size !== names.length) return err('dupe', 'Тізімде қайталанатын есім бар');
  await tx(async (c) => {
    await c.query('UPDATE roster SET active=FALSE');
    for (const [i, n] of names.entries())
      await c.query('INSERT INTO roster(name, sort_order, active) VALUES ($1,$2,TRUE) ON CONFLICT (name) DO UPDATE SET sort_order=EXCLUDED.sort_order, active=TRUE', [n, i + 1]);
    await c.query(`INSERT INTO teacher_actions(action, payload) VALUES ('roster_update', $1)`, [JSON.stringify({ count: names.length })]);
  });
  return json({ ok: true, count: names.length });
});
