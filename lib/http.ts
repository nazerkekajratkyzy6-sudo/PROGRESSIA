import { NextResponse } from 'next/server';

export function json(data: any, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
export function err(code: string, message: string, status = 400) {
  return json({ error: code, message }, status);
}
export async function body(req: Request) {
  try { return await req.json(); } catch { return {}; }
}
export function wrap(fn: (req: Request, ctx: any) => Promise<Response>) {
  return async (req: Request, ctx: any) => {
    try { return await fn(req, ctx); }
    catch (e: any) { console.error(e); return err('server', 'Сервер қатесі. Қайта көріңіз.', 500); }
  };
}
