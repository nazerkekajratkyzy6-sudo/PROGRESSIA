import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE = 'progress_teacher';
const MAX_AGE = 60 * 60 * 12; // 12 сағат

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('SESSION_SECRET орнатылмаған немесе тым қысқа');
  return s;
}

function sign(value: string) {
  return crypto.createHmac('sha256', secret()).update(value).digest('base64url');
}

export function checkPassword(pw: string) {
  const real = process.env.TEACHER_PASSWORD || '';
  if (!real) return false;
  const a = Buffer.from(crypto.createHash('sha256').update(pw).digest('hex'));
  const b = Buffer.from(crypto.createHash('sha256').update(real).digest('hex'));
  return crypto.timingSafeEqual(a, b);
}

export function makeTeacherCookie() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const v = `t.${exp}`;
  return { name: COOKIE, value: `${v}.${sign(v)}`, maxAge: MAX_AGE };
}

export async function isTeacher(): Promise<boolean> {
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return false;
  const parts = c.split('.');
  if (parts.length !== 3) return false;
  const v = `${parts[0]}.${parts[1]}`;
  const good = sign(v);
  if (good.length !== parts[2].length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(parts[2]))) return false;
  return Number(parts[1]) > Date.now() / 1000;
}

export const TEACHER_COOKIE = COOKIE;
