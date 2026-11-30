// Интеграциялық тест: іске қосылған серверге (BASE_URL) 10 клиентті симуляциялайды.
// Қолдану: npm run build && npm start (бөлек терминалда), содан кейін
//   BASE_URL=http://localhost:3000 TEACHER_PASSWORD=... npm run test:e2e
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const PW = process.env.TEACHER_PASSWORD;
if (!PW) { console.error('TEACHER_PASSWORD қажет'); process.exit(1); }
let cookie = '';
let passed = 0;
const ok = (name) => { passed++; console.log('  ✓', name); };

async function call(path, { method, body, token, teacher } = {}) {
  const r = await fetch(BASE + path, {
    method: method || (body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', ...(token ? { 'x-token': token } : {}), ...(teacher && cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const sc = r.headers.get('set-cookie'); if (sc && teacher) cookie = sc.split(';')[0];
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, data: ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()), headers: r.headers };
}
const T = (path, body, method) => call(path, { body, teacher: true, method });
const act = (s, action, extra = {}) => T('/api/teacher/action', { s, action, ...extra });
const rid = () => crypto.randomUUID();

console.log('1) Мұғалім құқықтары');
assert.equal((await call('/api/teacher/sessions')).status, 401); ok('кірмей тұрып — 401');
assert.equal((await call('/api/teacher/action', { body: { s: 'X', action: 'start' } })).status, 401); ok('оқушы әрекеті бұғатталды');
assert.equal((await T('/api/teacher/login', { password: 'wrong' })).status, 401); ok('қате құпиясөз');
assert.equal((await T('/api/teacher/login', { password: PW })).status, 200); ok('кіру');
const { data: { id: S } } = await T('/api/teacher/sessions', {});
assert.match(S, /^[A-Z0-9]{5}$/); ok(`сессия ${S}`);

console.log('2) 10 оқушы қатар қосылады');
const roster = (await call(`/api/join?s=${S}`)).data.names;
assert.ok(roster.length >= 10, 'тізімде кемінде 10 оқушы болуы керек');
const students = await Promise.all(roster.slice(0, 10).map(async (n) => {
  const r = await call('/api/join', { body: { s: S, rosterId: n.id } });
  assert.equal(r.status, 200); return { name: n.name, rosterId: n.id, token: r.data.token };
}));
ok('10 тіркелу');
assert.equal((await call('/api/join', { body: { s: S, rosterId: roster[0].id } })).status, 409); ok('қайталанған есім бұғатталды');
const dup = await Promise.all([1, 2].map(() => call('/api/join', { body: { s: S, rosterId: roster[0].id } })));
assert.ok(dup.every((r) => r.status === 409)); ok('бір есімді қатар таңдау — бәрі 409');
assert.equal((await call('/api/play', { token: 'x'.repeat(30) })).status, 404); ok('жалған токен');

console.log('3) Командаларға бөлу');
await act(S, 'assign_random');
let st = (await T(`/api/teacher/state?s=${S}`)).data;
const sizes = st.board.teams.map((t) => t.members.length);
assert.deepEqual(sizes.sort(), [5, 5]); ok('5/5 бөлінді');
const me0 = (await call('/api/play', { token: students[0].token })).data;
assert.ok(me0.me.team && ['ARITHMETIC', 'GEOMETRIC'].includes(me0.me.team.name)); ok('телефонда команда көрінеді');

console.log('4) Үй тапсырмасы: басталмай тұрып, қайталау, екі вкладка, кідіріс');
await act(S, 'goto', { idx: 1 });
let r = await call('/api/answer', { token: students[0].token, body: { questionId: 'hw-n', answer: '5', reqId: rid() } });
assert.equal(r.status, 409); ok('кезең басталмай жауап қабылданбайды');
const preData = (await call('/api/play', { token: students[0].token })).data;
const pre = JSON.stringify(preData.questions);
assert.ok(preData.questions.length === 2 && preData.questions.every((q) => !('key' in q) && !('solution' in q) && !('answer' in q)) && !pre.includes('155'), 'кілт клиентке кетпеуі керек'); ok('жауап кілттері клиентке жіберілмейді');
await act(S, 'start');
const req = rid();
const [a1, a2] = await Promise.all([1, 2].map(() => call('/api/answer', { token: students[0].token, body: { questionId: 'hw-n', answer: '5', reqId: req } })));
assert.equal([a1, a2].filter((x) => x.data.duplicate).length, 1); ok('бірдей reqId — бір рет есептелді');
const twoTabs = await Promise.all([1, 2].map(() => call('/api/answer', { token: students[1].token, body: { questionId: 'hw-n', answer: '5', reqId: rid() } })));
const xpSum = twoTabs.reduce((s, x) => s + (x.data.xp || 0), 0);
assert.equal(xpSum, 100); ok('екі вкладкадан бірдей жауап — XP бір рет');
r = await call('/api/answer', { token: students[2].token, body: { questionId: 'hw-n', answer: '4', reqId: rid() } });
assert.equal(r.data.correct, false);
r = await call('/api/hint', { token: students[2].token, body: { questionId: 'hw-n' } }); assert.ok(r.data.hint); ok('көмек');
r = await call('/api/answer', { token: students[2].token, body: { questionId: 'hw-n', answer: '5', reqId: rid() } });
assert.equal(r.data.correct, true); assert.equal(r.data.xp, 30); ok('түзетілген жауап: XP азырақ, бірінші жауап сақталды');
r = await call('/api/answer', { token: students[3].token, body: { questionId: 'hw-n', answer: 'abc', reqId: rid() } });
assert.equal(r.status, 400); ok('жарамсыз пішім');
await act(S, 'pause');
r = await call('/api/answer', { token: students[4].token, body: { questionId: 'hw-s', answer: '155', reqId: rid() } });
assert.equal(r.data.error, 'paused'); ok('кідіріс кезінде жауап қабылданбайды');
await act(S, 'resume');
await Promise.all(students.map((s, i) => call('/api/answer', { token: s.token, body: { questionId: 'hw-s', answer: i < 8 ? '155' : '150', reqId: rid() } })));
await Promise.all(students.slice(3).map((s) => call('/api/answer', { token: s.token, body: { questionId: 'hw-n', answer: '5', reqId: rid() } })));
await act(S, 'finish');
r = await call('/api/answer', { token: students[9].token, body: { questionId: 'hw-s', answer: '155', reqId: rid() } });
assert.equal(r.status, 409); ok('аяқталған кезеңге жауап жоқ');
await act(S, 'reveal');
const rev = (await call('/api/play', { token: students[0].token })).data;
assert.ok(rev.questions[0].solution); ok('reveal-дан кейін шешім көрінеді');

console.log('5) Formula Lab, Arena (10 клиент қатар)');
await act(S, 'goto', { idx: 2 }); await act(S, 'start');
r = await T('/api/board/check', { questionId: 'f-an', answer: 'a' }); assert.equal(r.data.correct, false);
r = await T('/api/board/check', { questionId: 'f-an', answer: 'c' }); assert.ok(r.data.correct && r.data.full);
assert.equal((await call('/api/board/check', { body: { questionId: 'f-an', answer: 'c' } })).status, 401); ok('тақтада формуланы тексеру (тек мұғалім)');
const fkeys = { 'f-d': 'a', 'f-q': 'b', 'f-an': 'c', 'f-bn': 'b', 'f-s1': 'c', 'f-s2': 'b', 'f-gs': 'a' };
await Promise.all(students.map((s, i) => Promise.all(Object.entries(fkeys).map(([q, k]) =>
  call('/api/answer', { token: s.token, body: { questionId: q, answer: i === 9 && q === 'f-gs' ? 'b' : k, reqId: rid() } })))));
await act(S, 'finish');
await act(S, 'goto', { idx: 3 }); await act(S, 'start');
const arena = { 'ar-1': 'a', 'ar-2': 'a', 'ar-3': 'a', 'ar-4': 'a' };
const t0 = Date.now();
await Promise.all(students.map((s, i) => Promise.all(Object.entries(arena).map(([q, k]) =>
  call('/api/answer', { token: s.token, body: { questionId: q, answer: i % 5 === 0 && q === 'ar-3' ? 'b' : k, reqId: rid(), msTaken: 9000 } })))));
ok(`40 жауап қатар өңделді (${Date.now() - t0} мс)`);
const board = (await call(`/api/board?s=${S}`)).data;
assert.ok(board.progress.perParticipant.every((p) => p.answered === 4)); ok('әр оқушының жауап саны тақтада');
assert.equal(board.progress.finished, 10); assert.equal(board.progress.solvedTotal, 38); ok('тақтадағы арена прогресі нақты');
await act(S, 'finish');

console.log('6) Math Strategy: тек өкіл жібереді');
await act(S, 'goto', { idx: 4 }); await act(S, 'start');
st = (await T(`/api/teacher/state?s=${S}`)).data;
const teamA = st.board.teams.find((t) => t.key === 'A');
const tokenOf = (pid) => students.find((s) => s.name === st.participants.find((p) => p.id === pid).name).token;
const memberA = tokenOf(teamA.members[0].id), otherA = tokenOf(teamA.members[1].id);
r = await call('/api/team-answer', { token: memberA, body: { questionId: 'st-A-an', answer: '44', reqId: rid() } });
assert.equal(r.data.error, 'not_rep'); ok('өкіл тағайындалмаса — бұғат');
await act(S, 'set_rep', { teamKey: 'A', participantId: teamA.members[0].id });
r = await call('/api/team-answer', { token: otherA, body: { questionId: 'st-A-an', answer: '44', reqId: rid() } });
assert.equal(r.data.error, 'not_rep'); ok('өкіл емес оқушы жібере алмайды');
r = await call('/api/team-answer', { token: memberA, body: { questionId: 'st-B-an', answer: '46', reqId: rid() } });
assert.equal(r.data.error, 'team'); ok('басқа команданың тапсырмасы бұғатталды');
r = await call('/api/team-answer', { token: memberA, body: { questionId: 'st-A-sn', answer: '340', reqId: rid() } });
assert.equal(r.data.correct, false);
r = await call('/api/team-answer', { token: memberA, body: { questionId: 'st-A-sn', answer: '343', reqId: rid() } });
r = await call('/api/team-answer', { token: memberA, body: { questionId: 'st-A-an', answer: '44', reqId: rid() } });
assert.equal(r.data.correct, true); ok('қате → түзету → құрылыс');
await act(S, 'explanation', { teamKey: 'A', ok: true });
await act(S, 'contribution', { participantId: teamA.members[0].id, score: 1 });
await act(S, 'contribution', { participantId: teamA.members[1].id, score: 0.5 });
const city = (await call(`/api/board?s=${S}`)).data.city.find((c) => c.key === 'A');
assert.ok(city.parts.every((p) => p.built) && city.explanationOk); ok('қала: жол, үйлер, көпір');
await act(S, 'finish');

console.log('7) Өмірлік жағдаят, Quiz (бір әрекет)');
await act(S, 'goto', { idx: 5 }); await act(S, 'start');
await Promise.all(students.map((s, i) => Promise.all([
  call('/api/answer', { token: s.token, body: { questionId: 'life-a6', answer: '13', reqId: rid() } }),
  call('/api/answer', { token: s.token, body: { questionId: 'life-s6', answer: i < 7 ? '48' : '54', reqId: rid() } }),
  call('/api/answer', { token: s.token, body: { questionId: 'life-budget', answer: 'a', reqId: rid() } }),
  call('/api/answer', { token: s.token, body: { questionId: 'life-split', answer: i < 9 ? 'b' : 'a', reqId: rid() } }),
  call('/api/answer', { token: s.token, body: { questionId: 'life-why', answer: '24 және 24 — тең үлес', reqId: rid() } }),
])));
await act(S, 'finish');
await act(S, 'goto', { idx: 6 }); await act(S, 'start');
r = await call('/api/answer', { token: students[0].token, body: { questionId: 'qz-2', answer: 'a', reqId: rid() } });
assert.equal(r.data.error, 'quiz_closed'); ok('квиз: ашылмаған сұраққа жауап жоқ');
r = await call('/api/answer', { token: students[0].token, body: { questionId: 'qz-1', answer: 'b', reqId: rid(), msTaken: 5000 } });
r = await call('/api/answer', { token: students[0].token, body: { questionId: 'qz-1', answer: 'a', reqId: rid() } });
assert.equal(r.data.error, 'single_try'); ok('квизде бір әрекет');
let pq = (await call('/api/play', { token: students[1].token })).data;
assert.equal(pq.questions.length, 1); assert.equal(pq.questions[0].id, 'qz-1'); assert.ok(!('key' in pq.questions[0])); ok('телефонда тек ағымдағы сұрақ, кілтсіз');
for (const [k, q] of ['qz-1', 'qz-2', 'qz-3', 'qz-4', 'qz-5'].entries()) {
  if (k > 0) { await act(S, 'quiz_next'); }
  await Promise.all(students.slice(k === 0 ? 1 : 0).map((s) => call('/api/answer', { token: s.token, body: { questionId: q, answer: 'a', reqId: rid(), msTaken: 8000 } })));
  const bq = (await call(`/api/board?s=${S}`)).data.quiz;
  assert.equal(bq.answered.filter((a) => a.answered).length, 10);
  assert.ok(bq.answered.every((a) => !('correct' in a)) && bq.distribution === null);
  await act(S, 'quiz_close');
  const bq2 = (await call(`/api/board?s=${S}`)).data.quiz;
  assert.ok(bq2.question.key === 'a' && bq2.distribution.find((x) => x.id === 'a').count >= 9);
}
ok('квиз: 5 сұрақ кезекпен, тақтада кім жауап бергені, жабылған соң дұрыс/қате');
await act(S, 'leaderboard');
const lb = (await call(`/api/board?s=${S}`)).data.leaderboard;
assert.ok(lb.length <= 5); ok('рейтинг тек үздік бестік');
await act(S, 'finish');

console.log('8) Рефлексия және қорытынды');
await act(S, 'goto', { idx: 8 }); await act(S, 'start');
const skills = { diff: 'can', an: 'can', asum: 'help', q: 'can', bn: 'repeat', gsum: 'help' };
r = await call('/api/reflection', { token: students[0].token, body: { skills, difficulties: ['none', 'calc'] } });
assert.equal(r.status, 400); ok('«қиындық болған жоқ» — басқасымен бірге болмайды');
r = await call('/api/reflection', { token: students[0].token, body: { skills: { diff: 'can' }, difficulties: ['calc'] } });
assert.equal(r.status, 400); ok('толық емес рефлексия қабылданбайды');
await Promise.all(students.slice(0, 8).map((s, i) => call('/api/reflection', { token: s.token, body: { skills, difficulties: i < 4 ? ['sum', 'power'] : ['none'], comment: i === 0 ? 'Жеке пікір' : '' } })));
const refl = (await call(`/api/board?s=${S}`)).data;
assert.equal(refl.analytics.reflection.submitted, 8);
assert.ok(!JSON.stringify(refl).includes('Жеке пікір')); ok('жеке пікірлер тақтада жарияланбайды');
await act(S, 'goto', { idx: 9 }); await act(S, 'start');
r = await call('/api/cloud', { token: students[0].token, body: { word: 'Қызықты' } });
assert.equal(r.status, 200);
await Promise.all(students.slice(1, 6).map((s) => call('/api/cloud', { token: s.token, body: { word: 'қызықты' } })));
await call('/api/cloud', { token: students[7].token, body: { word: 'пайдалы' } });
const cl = (await call(`/api/board?s=${S}`)).data.cloud;
assert.equal(cl.submitted, 7); assert.equal(cl.words[0].word, 'қызықты'); assert.equal(cl.words[0].count, 6); ok('сөз бұлты');
await act(S, 'goto', { idx: 10 });
const gr = (await call(`/api/board?s=${S}`)).data.grades;
assert.equal(gr.length, 10); assert.ok(gr.every((g) => typeof g.study === 'number')); ok('бағалау экраны');
await act(S, 'goto', { idx: 11 });
const sum = (await call(`/api/board?s=${S}`)).data.summary;
const rep = (await call('/api/play', { token: students[0].token })).data.repeat;
await act(S, 'goto', { idx: 12 }); assert.equal((await call(`/api/board?s=${S}`)).data.stage.key, 'thanks'); ok('рақмет экраны');
assert.ok(Array.isArray(rep) && rep.some((x) => x.key === 'an' && x.wrong === 1 && x.sources.includes('№13.3(2), 114-бет')) && !rep.some((x) => x.key === 'q')); ok('жеке «нені қайталау» карточкасы қатеден құрылды');
assert.equal(sum.participants, 10); assert.ok(sum.accuracy > 0.8 && sum.accuracy < 1); ok(`қорытынды: дәлдік ${Math.round(sum.accuracy * 100)}%`);

console.log('9) Бағалар, түзету, экспорт, қайта кіру');
st = (await T(`/api/teacher/state?s=${S}`)).data;
const s0 = st.results.find((x) => x.name === students[0].name);
assert.equal(s0.stageScores.hw.final, 1); assert.equal(s0.stageScores.formula.final, 1);
assert.equal(s0.stageScores.quiz.final, 2.4); ok('оқу балы бірінші жауаптардан: квиз 4/5 → 2,4');
const s2 = st.results.find((x) => x.name === students[2].name);
assert.equal(s2.stageScores.hw.final, 0.5); ok('түзетілген жауап балл бермейді, көмек айыппұлсыз');
r = await act(S, 'grade_adjust', { participantId: s2.id, stage: 'hw', value: '1', reason: '' });
assert.equal(r.status, 409); ok('себепсіз түзету бұғатталды');
await act(S, 'grade_adjust', { participantId: s2.id, stage: 'hw', value: '1', reason: 'Тақтада дұрыс түсіндірді' });
st = (await T(`/api/teacher/state?s=${S}`)).data;
assert.equal(st.results.find((x) => x.id === s2.id).stageScores.hw.final, 1); ok('түзету сақталды');
const own = (await call('/api/play', { token: students[0].token })).data;
assert.ok(!('results' in own) && own.me.name === students[0].name && typeof own.me.study === 'number'); ok('оқушы тек өз балын көреді');
const csv = await call(`/api/teacher/export?s=${S}`, { teacher: true });
assert.ok(csv.data[0] === 0xef && csv.data[1] === 0xbb && csv.data[2] === 0xbf && csv.data.toString('utf8').includes(students[0].name)); ok('CSV UTF-8 (BOM)');
assert.equal((await call(`/api/teacher/export?s=${S}`)).status, 401); ok('экспорт тек мұғалімге');
const victim = st.participants.find((p) => p.name === students[5].name);
await act(S, 'allow_rejoin', { participantId: victim.id });
r = await call('/api/join', { body: { s: S, rosterId: students[5].rosterId } });
assert.equal(r.data.restored, true);
assert.equal((await call('/api/play', { token: students[5].token })).status, 404);
const back = (await call('/api/play', { token: r.data.token })).data;
assert.ok(back.me.xp > 0); ok('қайта кіру: ескі токен өшті, прогресс сақталды');

console.log(`\nБарлығы: ${passed} тексеріс өтті ✓`);
