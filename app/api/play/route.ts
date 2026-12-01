import { json, err, wrap } from '@/lib/http';
import { playState } from '@/lib/views';

export const dynamic = 'force-dynamic';

export const GET = wrap(async (req) => {
  const token = req.headers.get('x-token') || new URL(req.url).searchParams.get('token') || '';
  const st = await playState(token);
  if ('error' in st) return err('not_found', 'Тіркелу табылмады. Қайта кіріңіз.', 404);
  return json(st);
});
