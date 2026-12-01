'use client';
// Желі үзілсе — бірдей reqId-мен қайта жіберу (сервер қайталанған жіберілімді елемейді)
export async function api(path: string, opts: { method?: string; body?: any; token?: string; retries?: number } = {}) {
  const { method = opts.body ? 'POST' : 'GET', body, token, retries = method === 'GET' ? 0 : 3 } = opts;
  let lastErr: any = null;
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(path, {
        method, cache: 'no-store',
        headers: { 'Content-Type': 'application/json', ...(token ? { 'x-token': token } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await r.json().catch(() => ({}));
      if (r.status >= 500 && i < retries) { await new Promise((res) => setTimeout(res, 600 * (i + 1))); continue; }
      return { ok: r.ok, status: r.status, data };
    } catch (e) {
      lastErr = e;
      if (i < retries) await new Promise((res) => setTimeout(res, 700 * (i + 1)));
    }
  }
  return { ok: false, status: 0, data: { error: 'network', message: 'Байланыс жоқ. Интернетті тексеріп, қайта көріңіз.' }, err: lastErr };
}

export function rid() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function fmtTime(ms: number) {
  const neg = ms < 0; const s = Math.floor(Math.abs(ms) / 1000);
  return `${neg ? '+' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function seededShuffle<T>(arr: T[], seedStr: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
}
export function shortName(name: string) {
  const p = name.split(/\s+/); return p.length > 1 ? `${p[1]} ${p[0][0]}.` : name;
}
