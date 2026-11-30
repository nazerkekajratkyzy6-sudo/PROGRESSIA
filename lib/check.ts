// Сандық жауапты талдау: үтір/нүкте, юникод минус, бөлшек a/b, бос орындар.
export function parseNumber(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string') return null;
  let s = raw.trim().replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/,/g, '.');
  if (!s) return null;
  const frac = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
  if (frac) {
    const d = Number(frac[2]);
    if (d === 0) return null;
    return Number(frac[1]) / d;
  }
  if (!/^-?\d+(?:\.\d+)?$/.test(s)) return null;
  return Number(s);
}

export function checkAnswer(kind: string, key: any, given: any): boolean {
  if (kind === 'text') return typeof given === 'string' && given.trim().length >= 3;
  if (kind === 'numeric') {
    const n = parseNumber(given);
    return n !== null && Math.abs(n - Number(key.value)) < 1e-9;
  }
  if (kind === 'choice' || kind === 'slot') return typeof given === 'string' && given === key.id;
  return false;
}

export function validAnswerShape(kind: string, given: any): boolean {
  if (kind === 'numeric') return parseNumber(given) !== null;
  if (kind === 'text') return typeof given === 'string' && given.trim().length > 0 && given.length <= 400;
  return typeof given === 'string' && given.length <= 10;
}
