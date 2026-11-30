import { json, err, wrap } from '@/lib/http';
import { boardState } from '@/lib/views';
import { isTeacher } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const GET = wrap(async (req) => {
  const code = new URL(req.url).searchParams.get('s') || '';
  const teacher = await isTeacher();
  const st = await boardState(code, teacher);
  if (!st) return err('no_session', 'Сессия табылмады', 404);
  return json({ ...st, teacher });
});
