import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS, LIFE_STORY, HOMEWORK } from '../db/seed/content.mjs';

// lib/check.ts логикасының көшірмесі емес — TS файлын тікелей импорттау үшін қарапайым транспиляция
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../lib/check.ts', import.meta.url), 'utf8')
  .replace(/export function (\w+)\(([^)]*)\): [^{]+\{/g, (m, n, a) => `export function ${n}(${a.replace(/: [^,)]+/g, '')}) {`);
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));

test('сан талдау: үтір, минус, бөлшек', () => {
  assert.equal(mod.parseNumber('−2,5'), -2.5);
  assert.equal(mod.parseNumber(' -26 '), -26);
  assert.equal(mod.parseNumber('1/4'), 0.25);
  assert.equal(mod.parseNumber('0.25'), 0.25);
  assert.equal(mod.parseNumber('abc'), null);
  assert.equal(mod.parseNumber('1/0'), null);
});

test('жауапты тексеру', () => {
  assert.equal(mod.checkAnswer('numeric', { value: 155 }, '155'), true);
  assert.equal(mod.checkAnswer('numeric', { value: 155 }, '155,0'), true);
  assert.equal(mod.checkAnswer('numeric', { value: 155 }, '154'), false);
  assert.equal(mod.checkAnswer('choice', { id: 'a' }, 'a'), true);
  assert.equal(mod.checkAnswer('choice', { id: 'a' }, 'b'), false);
});

const an = (a1, d, n) => a1 + (n - 1) * d;
const san = (a1, d, n) => ((2 * a1 + (n - 1) * d) * n) / 2;
const bn = (b1, q, n) => b1 * q ** (n - 1);
const sgn = (b1, q, n) => (b1 * (q ** n - 1)) / (q - 1);
const key = (id) => QUESTIONS.find((q) => q.id === id);
const optText = (id) => { const q = key(id); return q.data.options.find((o) => o.id === q.answer.id).text; };

test('математикалық жауаптар дұрыс (тәуелсіз қайта есептеу)', () => {
  assert.equal(bn(80, 0.5, key('hw-n').answer.value), 5);
  assert.equal(sgn(80, 0.5, 5), key('hw-s').answer.value);
  assert.equal(optText('ar-1'), String(an(-3, 2, 7)));
  assert.equal(optText('ar-2').replace('−', '-'), String(-8 - 6 * 3));
  const d = (63 - 8) / (21 - 10); assert.equal(optText('ar-3'), `d = ${d}; c₁ = −${-(8 - 9 * d)}`);
  assert.equal(optText('ar-4'), String(54 / 18));
  assert.equal(key('st-A-an').answer.value, an(5, 3, 14));
  assert.equal(key('st-A-sn').answer.value, san(5, 3, 14));
  assert.equal(key('st-B-an').answer.value, an(7, 3, 14));
  assert.equal(key('st-B-sn').answer.value, san(7, 3, 14));
  const rows = LIFE_STORY.rows; const total = rows.reduce((a, b) => a + b, 0);
  assert.deepEqual(rows, [1, 2, 3, 4, 5, 6].map((n) => an(3, 2, n)));
  assert.equal(key('life-a6').answer.value, an(3, 2, 6));
  assert.equal(key('life-s6').answer.value, total);
  assert.equal(LIFE_STORY.budget - total * LIFE_STORY.price, 2000);
  assert.equal(rows.slice(0, 4).reduce((a, b) => a + b, 0), rows.slice(4).reduce((a, b) => a + b, 0));
  assert.equal(Number(optText('qz-1').replace('−', '-').replace(',', '.')), Math.round(an(2.3, -1.2, 5) * 100) / 100);
  assert.equal(Number(optText('qz-2').replace('−', '-')), 7 - 13);
  assert.equal(Number(optText('qz-3')), san(2, 3, 10));
  assert.equal(optText('qz-4'), '1/4'); assert.equal(bn(64, 1 / 4, 5), 0.25);
  assert.equal(Number(optText('qz-5')), sgn(2, 2, 4));
  assert.equal(an(-55, 8, 32), 193); assert.equal(san(-55, 8, 32), 2208);
  assert.equal(bn(3, 3, 5), 243); assert.equal(sgn(3, 3, 5), 363);
  const hw = (no) => HOMEWORK.find((h) => h.no.startsWith(no)).solution;
  assert.ok(hw('№14.2(3)').includes('2208') && hw('№16.1(3)').includes('363'));
  assert.ok(Math.abs((7.3 - 9 * -0.2) - 9.1) < 1e-9 && hw('№13.6(2)').includes('9{,}1'));
  assert.equal(bn(0.5, 2, 10), 256); assert.equal(sgn(0.5, 2, 10), 511.5); assert.ok(hw('№16.1(1)').includes('511{,}5'));
});

test('әр таңдау сұрағында 4 нұсқа, бірегей, кілт бар', () => {
  for (const q of QUESTIONS.filter((x) => x.data?.options)) {
    assert.equal(q.data.options.length, 4, q.id);
    assert.equal(new Set(q.data.options.map((o) => o.text)).size, 4, q.id);
    assert.ok(q.data.options.some((o) => o.id === q.answer.id), q.id);
  }
});
