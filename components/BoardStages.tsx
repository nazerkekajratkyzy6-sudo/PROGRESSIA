'use client';
import { useEffect, useMemo, useState } from 'react';
import { api, initials, shortName } from '@/lib/client';
import { Tex, MathTex } from '@/components/Tex';
import { Qr } from '@/components/Qr';
import { Robot } from '@/components/Robot';
import { RaceScene, CityScene, GardenBoard, useSplit, splitSums } from '@/components/Scenes';

const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
const n2 = (v: any) => (v === null || v === undefined ? '—' : String(v).replace('.', ','));
const SHAPES = ['▲', '◆', '●', '■'];
type P = { d: any; teacher: boolean; act: (a: string, x?: any) => Promise<boolean> };

function Bar({ v, max, kind }: { v: number; max: number; kind?: string }) {
  return <div className={`bar ${kind || ''}`}><i style={{ width: `${pct(v, max)}%` }} /></div>;
}
function Answered({ q, d }: { q: any; d: any }) {
  const show = q.firstCorrect !== undefined && (d.session.status === 'finished' || d.session.reveal);
  return (
    <div style={{ minWidth: '9em' }}>
      <div className="sm mut" style={{ fontWeight: 800 }}>Жауап берді: {q.answeredBy}/{q.denominator}</div>
      <Bar v={q.answeredBy} max={q.denominator} />
      {show && <><div className="sm mut" style={{ fontWeight: 800, marginTop: '.3em' }}>Бірден дұрыс: {q.firstCorrect}/{q.answeredBy}</div><Bar v={q.firstCorrect} max={q.answeredBy} kind="teal" /></>}
    </div>
  );
}

function toggleFs() {
  const dd: any = document; const el: any = document.documentElement;
  try {
    if (dd.fullscreenElement || dd.webkitFullscreenElement) (dd.exitFullscreen || dd.webkitExitFullscreen).call(dd);
    else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
  } catch { /* міндетті емес */ }
}

// ---------- 1. Кіру ----------
export function Lobby({ d, teacher, act }: P) {
  const L = d.stage.extra.lesson; const assigned = d.participants.some((p: any) => p.team_id);
  return (
    <div className="body2">
      <div className="col" style={{ flex: 1.3 }}>
        <div className="gc" style={{ background: 'linear-gradient(135deg,#ffffff,#eef5ff)' }}>
          <div className="kick">{L.grade} · {L.date} · {L.objectiveCode}</div>
          <h2 style={{ fontSize: '2em', margin: '.2em 0 .4em', lineHeight: 1.1 }}>{L.topic}</h2>
          <div className="sm" style={{ fontWeight: 800, marginBottom: '.3em' }}>Сабақ мақсаттары</div>
          <ul className="goals mid" style={{ fontSize: '.92em' }}>{L.goals.map((g: string, i: number) => <li key={i}>{g}</li>)}</ul>
          <div className="value-box" style={{ marginTop: '.7em', fontSize: '.9em' }}><b>{L.value}.</b> {L.valueText}</div>
        </div>
        <div className="gc" style={{ flex: 1, overflow: 'auto' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><h3>Қатысушылар: <span style={{ color: '#2563eb' }}>{d.counts.joined}</span></h3>
            <div className="row">
              <span className="pill">желіде {d.counts.online}</span>
              {teacher && <button className="btn2 pr" disabled={d.counts.joined < 2} onClick={() => act('assign_random')}>{assigned ? '↻ Қайта бөлу' : 'Командаларға бөлу'}</button>}
              {teacher && <button className="btn2" onClick={toggleFs}>⛶ Толық экран</button>}
            </div>
          </div>
          {teacher && assigned && <div className="sm mut" style={{ marginBottom: '.4em' }}>★ — команда өкілі. Өкілді ауыстыру үшін оқушы карточкасын басыңыз.</div>}
          {!assigned ? (
            <div className="name-grid">{d.participants.map((p: any, i: number) => <div key={p.id} className={`name-card ${p.online ? '' : 'off'}`} style={{ animationDelay: `${i * 40}ms` }}><div className="av">{initials(p.name)}</div>{shortName(p.name)}</div>)}
              {!d.participants.length && <div className="mut">QR-кодты сканерлеп, атыңды таңда</div>}</div>
          ) : (
            <div className="row" style={{ alignItems: 'stretch', gap: '.8em' }}>
              {d.teams.map((t: any) => (
                <div key={t.id} className={`team-col ${t.key}`}>
                  <div className="row" style={{ justifyContent: 'space-between' }}><h3 style={{ margin: 0 }}>{t.name} · {t.members.length}</h3>
                    {teacher && <button className="btn2" onClick={() => act('set_rep', { teamKey: t.key, random: true })}>Кездейсоқ өкіл</button>}</div>
                  <div className="team-cards" style={{ marginTop: '.5em' }}>{t.members.map((m: any, i: number) => {
                    const rep = t.representative === m.name;
                    return (
                      <div key={m.id} className={`name-card ${t.key}`} onClick={() => teacher && act('set_rep', { teamKey: t.key, participantId: m.id })}
                        style={{ animationDelay: `${i * 130}ms`, cursor: teacher ? 'pointer' : 'default', outline: rep ? '3px solid #f59e0b' : 'none', position: 'relative' }}>
                        {rep && <span style={{ position: 'absolute', top: 4, right: 8, color: '#f59e0b', fontSize: '1.1em' }}>★</span>}
                        <div className="av">{initials(m.name)}</div>{shortName(m.name)}{rep && <div style={{ fontSize: '.8em', color: '#b45309', fontWeight: 800 }}>өкіл</div>}
                      </div>
                    );
                  })}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="col" style={{ flex: .6, alignItems: 'center', justifyContent: 'center' }}>
        <Qr path={`/join?s=${d.session.id}`} size={320} />
        <div className="gc" style={{ textAlign: 'center' }}><div className="kick">СЕССИЯ КОДЫ</div><div style={{ fontSize: '2.3em', fontWeight: 900, letterSpacing: '.18em', color: '#1d4ed8' }}>{d.session.id}</div></div>
      </div>
    </div>
  );
}

// ---------- 2. Үй тапсырмасы: қадамдық шешім ----------
export function Hw({ d, teacher }: P) {
  const [shown, setShown] = useState(0);
  const sols: string[] = d.stage.extra.steps || [];
  useEffect(() => { if (!d.session.reveal) setShown(0); }, [d.session.reveal]);
  return (
    <div className="body2">
      <div className="col" style={{ flex: 1.2 }}>
        <div className="gc"><div className="kick">{d.questions[0]?.source}</div>
          <div className="big" style={{ marginTop: '.3em' }}><Tex text="$(b_n)$ — геометриялық прогрессия: $b_1=80,\; b_n=5,\; q=0{,}5$. $n$ мен $S_n$-ді табыңдар." /></div></div>
        <div className="gc" style={{ flex: 1, overflow: 'auto' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><h3>Шешу жолы</h3>
            {teacher && d.session.reveal && <div className="row"><button className="btn2" disabled={shown === 0} onClick={() => setShown(shown - 1)}>← Артқа</button><button className="btn2 pr" disabled={shown >= sols.length} onClick={() => setShown(shown + 1)}>Келесі қадам →</button></div>}</div>
          {!d.session.reveal ? <p className="mut mid">Шешім оқушылар жауап бергеннен кейін ашылады («Жауапты көрсету»).</p> : (
            <div className="steps">{sols.slice(0, teacher ? shown : sols.length).map((x: string, i: number) => <div key={i} className="step done fade"><b className="n">{i + 1}</b><span className="mid"><Tex text={x} /></span></div>)}</div>
          )}
        </div>
      </div>
      <div className="col" style={{ flex: .5 }}>
        {d.questions.map((q: any) => <div key={q.id} className="gc"><div className="sm" style={{ fontWeight: 800, marginBottom: '.3em' }}><Tex text={q.data.label} /></div><Answered q={q} d={d} /></div>)}
        <div className="gc" style={{ display: 'grid', placeItems: 'center', flex: 1 }}>
          <svg viewBox="0 0 300 200" width="100%"><g fontWeight="900" fontSize="22" textAnchor="middle">{[80, 40, 20, 10, 5].map((v, i) => (
            <g key={i}><circle cx={30 + i * 60} cy={100 - i * 0} r={26 - i * 2.5} fill={['#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd'][i]} /><text x={30 + i * 60} y={107} fill="#fff" fontSize={18 - i}>{d.session.reveal ? v : '?'}</text></g>))}</g>
            <text x="150" y="170" textAnchor="middle" fontSize="16" fill="#5b6b82" fontWeight="700">әр қадамда × 0,5</text></svg>
        </div>
      </div>
    </div>
  );
}

// ---------- 3. Formula Lab: тақтада интерактивті ----------
function FormulaCard({ q, d, teacher }: { q: any; d: any; teacher: boolean }) {
  const [sel, setSel] = useState<string | null>(null);
  const [state, setState] = useState<{ ok: boolean; full?: string; sol?: string } | null>(null);
  const [shake, setShake] = useState(0); const [over, setOver] = useState(false);
  const opt = q.data.options.find((o: any) => o.id === sel);
  const tpl = state?.ok && state.full ? state.full : q.full || q.data.template.replace(/\\boxed\{[^}]*\}/, opt ? `\\boxed{${opt.text}}` : '\\boxed{\\;?\\;}');
  async function check() {
    if (!sel) return;
    const r = await api('/api/board/check', { body: { questionId: q.id, answer: sel } });
    if (r.ok) { setState({ ok: r.data.correct, full: r.data.full, sol: r.data.solution }); if (!r.data.correct) setShake(Date.now()); }
  }
  const done = state?.ok || !!q.full;
  return (
    <div className={`fcard ${done ? 'okc flash-ok' : ''} ${shake ? 'shake' : ''}`} key={shake}>
      <div className="ft">{q.prompt}</div>
      <div className={`fm ${over ? 'drop' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); setSel(e.dataTransfer.getData('text/plain')); setState(null); }}><MathTex tex={tpl} /></div>
      {!done && teacher && <>
        <div className="ch">{q.data.options.map((o: any) => <button key={o.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', o.id)} className={sel === o.id ? 'sel' : ''} onClick={() => { setSel(o.id); setState(null); }}><MathTex tex={o.text} /></button>)}</div>
        <button className="btn2 pr" disabled={!sel} onClick={check}>Тексеру</button>
      </>}
      {state && !state.ok && <div className="pill bad" style={{ alignSelf: 'center' }}>Қате — қайта көр</div>}
      {(state?.ok ? state.sol : q.solution) && done && <div className="sm"><Tex text={state?.sol || q.solution} /></div>}
      <div className="sm mut" style={{ fontWeight: 700 }}>Сынып: {q.answeredBy}/{q.denominator}{q.firstCorrect !== undefined && (d.session.status === 'finished' || d.session.reveal) ? ` · дұрыс ${q.firstCorrect}` : ''}</div>
    </div>
  );
}
export function Formula({ d, teacher }: P) {
  return (
    <div className="body2" style={{ flexDirection: 'column' }}>
      <div className="gc row" style={{ justifyContent: 'space-between', padding: '.5em 1em' }}>
        <span className="mid"><b>Тақтада:</b> бөлікті ұяшыққа сүйре немесе басып таңда → «Тексеру». <b>Телефонда:</b> әркім өзі толтырады.</span>
        <span className="pill A">{d.progress?.finished || 0}/{d.counts.joined} аяқтады</span>
      </div>
      <div className="fgrid" style={{ flex: 1, alignContent: 'start' }}>{d.questions.map((q: any) => <FormulaCard key={q.id} q={q} d={d} teacher={teacher} />)}</div>
    </div>
  );
}

// ---------- 4. Arena: жарыс ----------
export function Arena({ d }: P) {
  const running = d.session.status === 'running' || d.session.status === 'paused';
  return (
    <div className="body2">
      <div className="col" style={{ flex: 1 }}><div className="svgbox" style={{ border: 0, background: 'transparent', boxShadow: 'none' }}><RaceScene teams={d.teams} per={d.progress?.perParticipant || []} total={d.progress?.total || 4} running={running} /></div></div>
      <div className="col" style={{ width: '24%', overflow: 'auto' }}>
        {d.questions.map((q: any, i: number) => (
          <div key={q.id} className="gc" style={{ padding: '.6em .8em' }}>
            <div className="kick">{i + 1}-ЕСЕП · {q.source}</div>
            <div className="sm" style={{ lineHeight: 1.45, margin: '.3em 0 .4em', fontSize: '.85em' }}><Tex text={q.prompt} /></div>
            <Answered q={q} d={d} />
            {q.solution && <div className="solution sm" style={{ marginTop: '.4em' }}><Tex text={q.solution} /></div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- 5. Strategy ----------
export function Strategy({ d, teacher, act }: P) {
  const stories = d.stage.extra.stories || {};
  return (
    <div className="body2" style={{ flexDirection: 'column' }}>
      <div className="row" style={{ alignItems: 'stretch', gap: '.8em', flexWrap: 'nowrap' }}>
        {d.teams.map((t: any) => (
          <div key={t.id} className={`team-col ${t.key}`} style={{ padding: '.6em .9em' }}>
            <div className="mid" style={{ fontSize: '.95em' }}><b>{stories[t.key]?.title}.</b> {stories[t.key]?.text}</div>
            <div className="sm mut row" style={{ marginTop: '.3em' }}>Өкіл: <b>{t.representative || 'тағайындалмаған'}</b>
              {teacher && <button className="btn2" onClick={() => act('set_rep', { teamKey: t.key, random: true })}>{t.representative ? 'Ауыстыру' : 'Тағайындау'}</button>}</div>
            {d.questions.filter((q: any) => q.team_key === t.key && q.solution).map((q: any) => <div key={q.id} className="solution sm" style={{ marginTop: '.3em' }}><Tex text={q.solution} /></div>)}
          </div>
        ))}
      </div>
      <div className="svgbox" style={{ border: 0 }}><CityScene city={d.city || []} teams={d.teams} /></div>
    </div>
  );
}

// ---------- 6. Өмірлік жағдаят ----------
export function Life({ d, teacher }: P) {
  const story = d.stage.extra.story; const rows: number[] = story.rows;
  const [step, setStep] = useState(0);
  const { split, toggle, reset } = useSplit(rows.length);
  useEffect(() => { if (d.session.reveal) setStep((s) => Math.max(s, 3)); }, [d.session.reveal]);
  const p = d.progress || { solvedTotal: 0, total: 4 };
  const total = rows.reduce((a, b) => a + b, 0);
  const planted = Math.round((p.solvedTotal / Math.max(1, d.counts.joined * p.total)) * total);
  const [g1, g2] = splitSums(rows, split);
  const assigned = split.every((x) => x > 0);
  const S = [
    { t: 'Соңғы қатар', f: '$a_6=a_1+5d=3+5\\cdot2=13$' },
    { t: 'Барлық көшет', f: '$S_6=\\dfrac{3+13}{2}\\cdot6=48$' },
    { t: 'Бюджет', f: `$48\\cdot1000=48\\,000$ ₸ · қалдық $2\\,000$ ₸` },
  ];
  return (
    <div className="body2">
      <div className="col" style={{ width: '34%', overflow: 'auto' }}>
        <div className="gc"><div className="kick">ЖАҒДАЯТ</div><h3 style={{ marginTop: '.2em' }}>{story.title}</h3><div className="sm" style={{ lineHeight: 1.5, fontSize: '.9em' }}>{story.text}</div></div>
        <div className="gc">
          <div className="row" style={{ justifyContent: 'space-between' }}><h3>Модельдеу</h3>{teacher && <span className="row"><button className="btn2" disabled={step === 0} onClick={() => setStep(step - 1)}>←</button><button className="btn2 pr" disabled={step >= 3} onClick={() => setStep(step + 1)}>Келесі қадам →</button></span>}</div>
          <div className="steps">
            {S.map((x, i) => <div key={i} className={`step ${step > i ? 'done' : ''}`}><b className="n">{i + 1}</b><div><div className="sm" style={{ fontWeight: 800 }}>{x.t}</div>{step > i ? <div className="mid fade"><Tex text={x.f} /></div> : <div className="sm mut">жасырын</div>}</div></div>)}
            <div className={`step ${assigned && g1 === g2 ? 'done' : ''}`}><b className="n">4</b><div style={{ flex: 1 }}>
              <div className="sm" style={{ fontWeight: 800 }}>Әділ бөлу {step >= 3 && <span className="mut">— қатарды басып топқа бөл</span>}</div>
              {step >= 3 && <div className="row" style={{ marginTop: '.3em' }}><span className="pill A">1-топ: {g1}</span><span className="pill B">2-топ: {g2}</span>
                {assigned && <span className={`pill ${g1 === g2 ? 'ok' : 'bad'}`}>{g1 === g2 ? 'Әділ ✓' : 'Тең емес'}</span>}<button className="btn2" onClick={reset}>Тазарту</button></div>}
            </div></div>
          </div>
        </div>
        <div className="gc"><h3>Сынып жауаптары</h3>
          {d.questions.filter((q: any) => q.kind !== 'text').map((q: any) => <div key={q.id} style={{ marginBottom: '.4em' }}><div className="sm" style={{ marginBottom: '.2em' }}><Tex text={q.prompt} /></div><Answered q={q} d={d} /></div>)}</div>
      </div>
      <div className="col" style={{ flex: 1 }}>
        <div className="svgbox"><GardenBoard story={story} planted={planted} reveal={d.session.reveal} step={step} split={split} onToggleRow={toggle} /></div>
        {step >= 3 && <div className="gc row" style={{ justifyContent: 'space-between' }}>
          <span className="mid"><b>Бюджет:</b> 48 000 / 50 000 ₸</span><div style={{ width: '50%' }}><Bar v={48} max={50} kind="teal" /></div><span className="pill ok">2 000 ₸ қалады</span></div>}
      </div>
    </div>
  );
}

// ---------- 7. Quiz: сұрақтар кезекпен ----------
export function Quiz({ d, teacher, act }: P) {
  const z = d.quiz; const running = d.session.status === 'running';
  if (!z) return <div className="body2"><div className="gc">Сұрақ жоқ</div></div>;
  const q = z.question; const closed = !z.open;
  const answered = z.answered.filter((a: any) => a.answered).length;
  return (
    <div className="body2">
      <div className="col" style={{ flex: 1 }}>
        <div className="gc" style={{ background: 'linear-gradient(135deg,#ffffff,#f1f6ff)' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="kick">{z.index + 1} / {z.total} СҰРАҚ · {q.source}</span>
            <div className="dots" style={{ margin: 0 }}>{Array.from({ length: z.total }).map((_, k) => <i key={k} className={k === z.index ? 'cur' : k < z.index ? 'ok' : ''} />)}</div>
          </div>
          <div style={{ fontSize: '1.9em', fontWeight: 700, lineHeight: 1.35, margin: '.4em 0 .2em' }}><Tex text={q.prompt} /></div>
          {!running && d.session.status === 'waiting' && <div className="mut mid">«Бастау» басылғанда сұрақ телефондарда ашылады</div>}
        </div>
        <div className="qtiles">
          {q.data.options.map((o: any, i: number) => {
            const cnt = z.distribution?.find((x: any) => x.id === o.id)?.count;
            const win = closed && q.key === o.id;
            return (
              <div key={o.id} className={`qtile c${i} ${closed && !win ? 'dim' : ''} ${win ? 'win' : ''}`}>
                <span className="sh">{SHAPES[i]}</span><span><Tex text={/[\\^_]/.test(o.text) ? `$${o.text}$` : o.text} /></span>
                {closed && <span className="cnt">{cnt ?? 0}</span>}
              </div>
            );
          })}
        </div>
        {closed && q.solution && <div className="solution mid"><b>Шешуі: </b><Tex text={q.solution} /></div>}
      </div>
      <div className="col" style={{ width: '27%' }}>
        <div className="gc">
          <div className="row" style={{ justifyContent: 'space-between' }}><h3>Жауап берді</h3><span style={{ fontSize: '1.6em', fontWeight: 900, color: '#1d4ed8' }}>{answered}/{z.answered.length}</span></div>
          <Bar v={answered} max={z.answered.length} />
          <div className="namechips" style={{ marginTop: '.7em' }}>
            {z.answered.map((a: any) => <span key={a.id} className={`nchip ${a.correct === true ? 'ok' : a.correct === false ? 'bad' : a.answered ? 'on' : ''}`}>{shortName(a.name)}{a.correct === true ? ' ✓' : ''}</span>)}
          </div>
        </div>
        {teacher && (
          <div className="gc"><h3>Сұрақты басқару</h3>
            <div className="row">
              {z.open ? <button className="btn2 pr" disabled={!running} onClick={() => act('quiz_close')}>Жабу және жауапты көрсету</button>
                : <button className="btn2 pr" disabled={z.index + 1 >= z.total} onClick={() => act('quiz_next')}>Келесі сұрақ →</button>}
              {!z.open && <button className="btn2" onClick={() => act('quiz_open')}>Қайта ашу</button>}
              <button className="btn2" disabled={z.index === 0} onClick={() => act('quiz_prev')}>← Алдыңғы</button>
            </div>
          </div>
        )}
        {d.leaderboard && <div className="gc"><h3>Үздік бестік (XP)</h3><div className="leader">{d.leaderboard.map((r: any, i: number) => <div key={i}><span>{i + 1}. {shortName(r.name)}</span><span>{r.xp}</span></div>)}</div></div>}
      </div>
    </div>
  );
}

// ---------- 8. Үй тапсырмасы ----------
export function Homework({ d }: P) {
  const ex = d.stage.extra;
  return (
    <div className="body2" style={{ flexDirection: 'column' }}>
      <div className="hwcards">
        {ex.items.map((h: any, i: number) => (
          <div key={i} className="gc" style={{ borderTop: `.35em solid ${h.level === 'A' ? '#2563eb' : h.level === 'B' ? '#14b8a6' : '#7c3aed'}` }}>
            <div className="row" style={{ justifyContent: 'space-between' }}><span className={`pill ${h.level}`}>{h.level}-деңгей</span><span className="kick">{h.no}</span></div>
            <div className="mid" style={{ margin: '.5em 0', fontSize: '1em' }}><Tex text={h.text} /></div>
            <ul className="sm mut" style={{ margin: 0, paddingLeft: '1.2em' }}>{h.descriptor.map((x: string, k: number) => <li key={k}>{x}</li>)}</ul>
            {ex.solutions?.[i] && <div className="solution sm" style={{ marginTop: '.5em' }}><Tex text={ex.solutions[i]} /></div>}
          </div>
        ))}
      </div>
      <div className="gc sm row" style={{ gap: '1.5em' }}><span><span className="pill A">A</span> міндетті</span><span><span className="pill B">B</span> қосымша</span><span><span className="pill C">C</span> шығармашылық</span></div>
    </div>
  );
}

// ---------- 9. Рефлексия ----------
export function Reflection({ d }: P) {
  const a = d.analytics; const n = d.counts.joined;
  return (
    <div className="body2" style={{ flexDirection: 'column' }}>
      <div className="gc row" style={{ justifyContent: 'space-between' }}><h3 style={{ margin: 0 }}>Рефлексия жіберді: <span style={{ color: '#1d4ed8' }}>{a.reflection.submitted}</span> / {n}</h3><div style={{ width: '45%' }}><Bar v={a.reflection.submitted} max={n} /></div></div>
      <div className="grid2" style={{ flex: 1, minHeight: 0 }}>
        <div className="gc" style={{ overflow: 'auto' }}><h3>Өзін-өзі бағалау</h3>
          <div className="legend"><span style={{ ['--c' as any]: 'var(--teal2)' }}>Өзім орындай аламын</span><span style={{ ['--c' as any]: '#f2b544' }}>Көмек қажет</span><span style={{ ['--c' as any]: '#f08a5d' }}>Қайталау керек</span></div>
          <div className="hbars" style={{ marginTop: '.6em' }}>{a.reflection.skills.map((s: any) => { const tot = s.counts.can + s.counts.help + s.counts.repeat; return (
            <div key={s.key} className="hbar-row"><span>{s.title}</span><div className="stack">{tot ? ['can', 'help', 'repeat'].map((k) => <i key={k} className={k} style={{ width: `${pct(s.counts[k], tot)}%` }} />) : null}</div><span className="mut">{tot ? `${s.counts.can}/${s.counts.help}/${s.counts.repeat}` : 'Дерек жеткіліксіз'}</span></div>); })}</div>
        </div>
        <div className="gc" style={{ overflow: 'auto' }}><h3>Нақты нәтиже (бірінші жауаптар)</h3>
          <div className="hbars">{a.skills.map((s: any) => (
            <div key={s.key} className="hbar-row"><span>{s.title}</span><div className="bar teal" style={{ height: 16 }}>{s.answered ? <i style={{ width: `${pct(s.correct, s.answered)}%` }} /> : null}</div><span className="mut">{s.answered ? `${s.correct}/${s.answered}${s.missing ? ` · жауапсыз ${s.missing}` : ''}` : 'Дерек жеткіліксіз'}</span></div>))}</div>
          {a.reflection.difficulties.some((x: any) => x.count) && <><h3 style={{ marginTop: '.8em' }}>Қиындықтар</h3><div className="namechips">{a.reflection.difficulties.filter((x: any) => x.count).map((x: any) => <span key={x.key} className="nchip on">{x.title}: {x.count}</span>)}</div></>}
        </div>
      </div>
    </div>
  );
}

// ---------- 10. Сөз бұлты ----------
export function Cloud({ d }: P) {
  const c = d.cloud || { words: [], submitted: 0 };
  const max = Math.max(1, ...c.words.map((w: any) => w.count));
  const colors = ['#1d4ed8', '#0d9488', '#7c3aed', '#2563eb', '#0f766e', '#b45309', '#db2777'];
  const order = useMemo(() => [...c.words].sort((a: any, b: any) => (a.word > b.word ? 1 : -1)), [c.words]);
  return (
    <div className="body2" style={{ flexDirection: 'column' }}>
      <div className="gc row" style={{ justifyContent: 'space-between' }}><h3 style={{ margin: 0 }}>Бүгінгі сабақ бір сөзбен</h3><span className="pill A">{c.submitted}/{d.counts.joined} жіберді</span></div>
      <div className="gc cloudbox">
        {order.length ? order.map((w: any, i: number) => (
          <span key={w.word} style={{ fontSize: `${1.2 + (w.count / max) * 2.6}em`, color: colors[i % colors.length], transform: `rotate(${(i % 5 === 2 ? -6 : i % 7 === 3 ? 5 : 0)}deg)` }}>{w.word}</span>
        )) : <span className="mut" style={{ fontSize: '1.4em', fontWeight: 700 }}>Телефоннан бір сөз жазыңдар…</span>}
      </div>
    </div>
  );
}

// ---------- 11. Бағалау ----------
const GR = [['hw', 'Үй т.'], ['formula', 'Формула'], ['arena', 'Arena'], ['strategy', 'Strategy'], ['life', 'Жағдаят'], ['quiz', 'Quiz']];
export function Grades({ d, teacher, act }: P) {
  const [ed, setEd] = useState<any>(null); const [msg, setMsg] = useState('');
  const rows = d.grades || [];
  async function save() {
    const ok = await act('grade_adjust', { participantId: ed.id, stage: ed.stage, value: ed.value, reason: ed.reason });
    if (ok) { setEd(null); setMsg(''); } else setMsg('Балл мен себепті тексеріңіз');
  }
  return (
    <div className="body2" style={{ flexDirection: 'column' }}>
      <div className="gc" style={{ flex: 1, overflow: 'auto', padding: '.6em .9em' }}>
        <table className="gtable">
          <thead><tr><th>Оқушы</th>{GR.map(([k, t]) => <th key={k} style={{ textAlign: 'center' }}>{t}<div className="mut" style={{ fontWeight: 600 }}>/{n2(rows[0]?.stages[k]?.max)}</div></th>)}<th style={{ textAlign: 'center' }}>Барлығы /10</th><th style={{ textAlign: 'center' }}>XP</th></tr></thead>
          <tbody>{rows.map((r: any) => (
            <tr key={r.id}>
              <td><span className={`pill ${d.teams.find((t: any) => t.id === r.team_id)?.key || ''}`} style={{ marginRight: '.5em' }}>{initials(r.name)}</span>{r.name}</td>
              {GR.map(([k]) => { const v = r.stages[k]; return (
                <td key={k} className={`num ${teacher ? 'edit' : ''}`} onClick={() => teacher && setEd({ id: r.id, name: r.name, stage: k, value: v?.final ?? '', reason: '' })}>
                  {v?.final === null || v?.final === undefined ? <span className="mut">—</span> : n2(v.final)}{v?.adjusted ? <span title="түзетілді"> ✎</span> : ''}
                </td>); })}
              <td className="num tot">{n2(r.study)}</td>
              <td className="num">{r.xp}</td>
            </tr>
          ))}</tbody>
        </table>
        {!rows.length && <p className="mut">Дерек жеткіліксіз</p>}
      </div>
      {teacher && <div className="gc sm mut">Бағаны түзету үшін ұяшықты басыңыз. «—» — Math Strategy үшін жеке үлес әлі қойылмаған.</div>}
      {ed && (
        <div className="overlay" onClick={() => setEd(null)}>
          <div className="gc" onClick={(e) => e.stopPropagation()} style={{ width: '32em', fontSize: '1rem' }}>
            <h3>{ed.name} · {GR.find((x) => x[0] === ed.stage)?.[1]}</h3>
            <input className="field" placeholder="Балл" value={ed.value} onChange={(e) => setEd({ ...ed, value: e.target.value })} />
            <input className="field" style={{ marginTop: 8 }} placeholder="Себебі (міндетті)" value={ed.reason} onChange={(e) => setEd({ ...ed, reason: e.target.value })} />
            {msg && <p className="err">{msg}</p>}
            <div className="row" style={{ marginTop: 10, justifyContent: 'flex-end' }}><button className="btn2" onClick={() => setEd(null)}>Болдырмау</button><button className="btn2 pr" onClick={save}>Сақтау</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- 12. Қорытынды ----------
export function Summary({ d }: P) {
  const s = d.summary; const a = d.analytics;
  return (
    <div className="body2" style={{ flexDirection: 'column' }}>
      <div className="gc stats-row">
        <div className="big-stat"><b>{s.participants}</b><span>Қатысушылар</span></div>
        <div className="big-stat"><b>{s.participants ? `${pct(s.completed, s.participants)}%` : '—'}</b><span>Барлық жеке тапсырманы аяқтағандар ({s.completed}/{s.participants})</span></div>
        <div className="big-stat"><b>{s.accuracy === null ? '—' : `${Math.round(s.accuracy * 100)}%`}</b><span>Орташа дәлдік ({s.answeredFirst}/{s.expectedFirst} жауап)</span></div>
        <div className="big-stat" style={{ flex: 1 }}><span>Қайталауды қажет ететін дағдылар</span><div style={{ fontWeight: 800, marginTop: '.2em' }}>{s.needRepeat.length ? s.needRepeat.join('; ') : (s.answeredFirst ? 'Жоқ' : 'Дерек жеткіліксіз')}</div></div>
      </div>
      <div className="grid2" style={{ flex: 1, minHeight: 0 }}>
        <div className="gc" style={{ overflow: 'auto' }}><h3>Дағдылар бойынша нақты нәтиже</h3>
          <div className="hbars">{a.skills.map((x: any) => (<div key={x.key} className="hbar-row"><span>{x.title}</span><div className="bar teal" style={{ height: 14 }}>{x.answered ? <i style={{ width: `${pct(x.correct, x.answered)}%` }} /> : null}</div><span className="mut">{x.answered ? `${x.correct}/${x.answered}` : 'Дерек жеткіліксіз'}</span></div>))}</div></div>
        <div className="gc" style={{ overflow: 'auto' }}><h3>Ұсыныстар</h3>
          {s.recommendations.length ? <ul style={{ margin: 0, lineHeight: 1.5 }}>{s.recommendations.map((r: string, i: number) => <li key={i}><Tex text={r} /></li>)}</ul> : <p className="mut">{s.answeredFirst ? 'Ережелер бойынша арнайы ұсыныс жоқ.' : 'Дерек жеткіліксіз'}</p>}
          <details style={{ marginTop: '.6em' }}><summary className="mut" style={{ fontWeight: 700 }}>Талдау ережелері</summary><ul className="sm mut">{s.rules.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul></details></div>
      </div>
    </div>
  );
}

// ---------- 13. Рақмет ----------
export function Thanks({ d }: P) {
  const stars = Array.from({ length: 14 }, (_, i) => ({ l: (i * 37) % 100, t: (i * 53) % 90, s: 1 + (i % 3) * .6, c: ['#2563eb', '#14b8a6', '#7c3aed', '#f59e0b'][i % 4], dl: (i % 5) * .7 }));
  return (
    <div className="thanks gc">
      {stars.map((s, i) => <svg key={i} className="star" viewBox="0 0 24 24" style={{ left: `${s.l}%`, top: `${s.t}%`, width: `${s.s}em`, height: `${s.s}em`, animationDelay: `${s.dl}s` }}><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" fill={s.c} /></svg>)}
      <div>
        <Robot size={170} autoHideMs={0} mood="happy" />
        <h2>Назарларыңызға рақмет!</h2>
        <p className="mid mut" style={{ fontWeight: 700 }}>Арифметикалық және геометриялық прогрессиялар · 9-сынып</p>
        <p className="mid" style={{ fontWeight: 800, color: '#0f766e' }}>Әділдік және жауапкершілік — әр шешімде</p>
        <div className="row" style={{ justifyContent: 'center', gap: '2em', marginTop: '1em' }}>
          <div className="big-stat"><b>{d.counts.joined}</b><span>қатысушы</span></div>
          <div className="big-stat"><b>{d.teams.length}</b><span>команда</span></div>
          <div className="big-stat"><b>{d.session.stageCount}</b><span>кезең</span></div>
        </div>
      </div>
    </div>
  );
}
