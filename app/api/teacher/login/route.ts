import { NextResponse } from 'next/server';
import { body, err, wrap } from '@/lib/http';
import { checkPassword, makeTeacherCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const tries = new Map<string, { n: number; at: number }>();

export const POST = wrap(async (req) => {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'local';
  const t = tries.get(ip);
  if (t && t.n >= 8 && Date.now() - t.at < 60_000) return err('rate', 'Тым көп әрекет. 1 минуттан кейін көріңіз.', 429);
  const b = await body(req);
  if (!checkPassword(String(b.password || ''))) {
    tries.set(ip, { n: (t && Date.now() - t.at < 60_000 ? t.n : 0) + 1, at: Date.now() });
    return err('bad_password', 'Құпиясөз қате', 401);
  }
  tries.delete(ip);
  const c = makeTeacherCookie();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(c.name, c.value, { httpOnly: true, sameSite: 'lax', secure: (req.headers.get('x-forwarded-proto') || new URL(req.url).protocol.replace(':', '')) === 'https', path: '/', maxAge: c.maxAge });
  return res;
});
