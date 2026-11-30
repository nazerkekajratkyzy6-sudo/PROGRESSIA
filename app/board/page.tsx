'use client';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, fmtTime, initials, shortName } from '@/lib/client';
import { Tex, MathTex } from '@/components/Tex';
import { Panels } from '@/components/Panels';
import { Robot } from '@/components/Robot';
import { Qr } from '@/components/Qr';
import { ArenaScene, CityScene, GardenScene } from '@/components/Scenes';

const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
const STATUS: Record<string, string> = { waiting: 'Күтуде', running: 'Жүріп жатыр', paused: 'Кідіріс', finished: 'Аяқталды' };

function Teams({ d }: { d: any }) {
  const assigned = d.participants.some((p: any) => p.team_id);
  if (!assigned) {
    return (
      <div className="name-grid">
        {d.participants.map((p: any, i: number) => (
          <div key={p.id} className={`name-card ${p.online ? '' : 'off'}`} style={{ animationDelay: `${i * 40}ms` }}>
            <div className="av">{initials(p.name)}</div>{shortName(p.name)}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="row" style={{ alignItems: 'stretch', gap: 14 }}>
      {d.teams.map((t: any) => (
        <div key={t.id} className={`team-col ${t.key}`}>
          <h3>{t.name} · {t.members.length}</h3>
          <div className="team-cards">
            {t.members.map((m: any, i: number) => (
              <div key={m.id} className={`name-card ${t.key} ${m.online ? '' : 'off'}`} style={{ animationDelay: `${i * 120}ms` }}>
                <div className="av">{initials(m.name)}</div>{shortName(m.name)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Lobby({ d }: { d: any }) {
  const L = d.stage.extra.lesson;
  return (
    <div className="b-main">
      <div className="b-col" style={{ flex: 1.25 }}>
        <div className="card">
          <div className="muted" style={{ fontWeight: 700 }}>{L.grade} · {L.date}</div>
          <h2 style={{ fontSize: '1.7em', margin: '4px 0 10px' }}>{L.topic}</h2>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Сабақ мақсаттары ({L.objectiveCode}):</div>
          <ul className="goals">{L.goals.map((g: string, i: number) => <li key={i}>{g}</li>)}</ul>
          <div className="value-box" style={{ marginTop: 12 }}><b>Құндылық: {L.value}.</b> {L.valueText}</div>
        </div>
        <div className="card" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
            <div className="counter">Қатысушылар: <b>{d.counts.joined}</b></div>
            <span className="muted" style={{ fontSize: '.8em' }}>желіде: {d.counts.online}</span>
          </div>
          <Teams d={d} />
        </div>
      </div>
      <div className="b-col" style={{ flex: .62, alignItems: 'center', justifyContent: 'center' }}>
        <Qr path={`/join?s=${d.session.id}`} size={300} />
        <div className="card" style={{ textAlign: 'center', padding: '10px 18px' }}>
          <div className="muted" style={{ fontSize: '.8em', fontWeight: 700 }}>Сессия коды</div>
          <div style={{ fontSize: '2.2em', fontWeight: 800, letterSpacing: '.18em', color: 'var(--blue)' }}>{d.session.id}</div>
        </div>
      </div>
    </div>
  );
}

function Answered({ q, d }: { q: any; d: any }) {
  const showCorrect = q.firstCorrect !== undefined && (d.session.status === 'finished' || d.session.reveal);
  return (
    <div style={{ minWidth: '11em' }}>
      <div className="muted" style={{ fontSize: '.72em', fontWeight: 700 }}>Жауап берді: {q.answeredBy}/{q.denominator}</div>
      <div className="bar"><i style={{ width: `${pct(q.answeredBy, q.denominator)}%` }} /></div>
      {showCorrect && <>
        <div className="muted" style={{ fontSize: '.72em', fontWeight: 700, marginTop: 6 }}>Бірден дұрыс: {q.firstCorrect}/{q.answeredBy}</div>
        <div className="bar teal"><i style={{ width: `${pct(q.firstCorrect, q.answeredBy)}%` }} /></div>
      </>}
    </div>
  );
}

function Hw({ d }: { d: any }) {
  return (
    <div className="b-main" style={{ flexDirection: 'column' }}>
      {d.questions.map((q: any) => (
        <div key={q.id} className="card row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <div className="muted" style={{ fontWeight: 700, fontSize: '.8em' }}>{q.source}</div>
            <div className="problem"><Tex text={q.prompt} /></div>
            {q.solution && <div className="solution" style={{ marginTop: 10 }}><b>Шешуі: </b><Tex text={q.solution} /></div>}
          </div>
          <Answered q={q} d={d} />
        </div>
      ))}
    </div>
  );
}

function Formula({ d }: { d: any }) {
  return (
    <div className="b-main" style={{ flexDirection: 'column' }}>
      <div className="formula-grid">
        {d.questions.map((q: any) => (
          <div key={q.id} className={`formula-card ${q.full ? 'rev' : ''}`}>
            <div className="ft">{q.prompt}</div>
            <div className="fm"><MathTex tex={q.full || q.data.template} /></div>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div style={{ flex: 1 }}><Answered q={q} d={d} /></div>
              {!q.full && <div className="row" style={{ gap: 6 }}>{q.data.options.map((o: any) => <span key={o.id} className="chip" style={{ fontSize: '.9em', padding: '4px 12px' }}><MathTex tex={o.text} /></span>)}</div>}
            </div>
            {q.solution && <div style={{ fontSize: '.78em' }}><Tex text={q.solution} /></div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Arena({ d }: { d: any }) {
  return (
    <div className="b-main">
      <div className="b-col" style={{ flex: 1 }}>
        <div className="svgbox"><ArenaScene teams={d.teams} per={d.progress?.perParticipant || []} total={d.progress?.total || 4} running={d.session.status === 'running' || d.session.status === 'paused'} /></div>
      </div>
      <div className="b-col" style={{ width: '27%', overflow: 'auto' }}>
        {d.questions.map((q: any, i: number) => (
          <div key={q.id} className="card" style={{ padding: 12 }}>
            <div className="muted" style={{ fontWeight: 700, fontSize: '.72em' }}>{i + 1}. {q.source}</div>
            <div style={{ fontSize: '.85em', lineHeight: 1.45, margin: '4px 0 8px' }}><Tex text={q.prompt} /></div>
            <Answered q={q} d={d} />
            {q.solution && <div className="solution" style={{ marginTop: 8, fontSize: '.82em' }}><Tex text={q.solution} /></div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Strategy({ d }: { d: any }) {
  const stories = d.stage.extra.stories || {};
  return (
    <div className="b-main" style={{ flexDirection: 'column' }}>
      <div className="row" style={{ alignItems: 'stretch', gap: 14 }}>
        {d.teams.map((t: any) => (
          <div key={t.id} className={`team-col ${t.key}`} style={{ padding: '10px 14px' }}>
            <div style={{ fontSize: '.9em', lineHeight: 1.45 }}><b>{stories[t.key]?.title}.</b> {stories[t.key]?.text}</div>
            {d.questions.filter((q: any) => q.team_key === t.key && q.solution).map((q: any) => <div key={q.id} className="solution" style={{ marginTop: 6, fontSize: '.85em' }}><Tex text={q.solution} /></div>)}
          </div>
        ))}
      </div>
      <div className="svgbox"><CityScene city={d.city || []} teams={d.teams} /></div>
    </div>
  );
}

function Life({ d }: { d: any }) {
  const story = d.stage.extra.story;
  const p = d.progress || { solvedTotal: 0, total: 4 };
  const all = story.rows.reduce((a: number, b: number) => a + b, 0);
  const maxSolved = Math.max(1, d.counts.joined * p.total);
  const planted = Math.round((p.solvedTotal / maxSolved) * all);
  return (
    <div className="b-main">
      <div className="b-col" style={{ width: '30%', overflow: 'auto' }}>
        <div className="card" style={{ padding: 14 }}>
          <h3 style={{ fontSize: '1.05em' }}>{story.title}</h3>
          <div style={{ fontSize: '.88em', lineHeight: 1.5 }}>{story.text}</div>
        </div>
        {d.questions.filter((q: any) => q.kind !== 'text').map((q: any) => (
          <div key={q.id} className="card" style={{ padding: 10 }}>
            <div style={{ fontSize: '.8em', marginBottom: 6 }}><Tex text={q.prompt} /></div>
            <Answered q={q} d={d} />
            {q.solution && <div className="solution" style={{ marginTop: 6, fontSize: '.8em' }}><Tex text={q.solution} /></div>}
          </div>
        ))}
      </div>
      <div className="b-col" style={{ flex: 1 }}>
        <div className="svgbox"><GardenScene rows={story.rows} planted={planted} reveal={d.session.reveal} price={story.price} budget={story.budget} /></div>
      </div>
    </div>
  );
}

function Quiz({ d }: { d: any }) {
  const p = d.progress || { finished: 0 };
  return (
    <div className="b-main">
      <div className="b-col" style={{ flex: 1 }}>
        <div className="card">
          <div className="counter">Аяқтағандар: <b>{p.finished}</b> / {d.counts.joined}</div>
          <div className="bar" style={{ marginTop: 8, height: 18 }}><i style={{ width: `${pct(p.finished, d.counts.joined)}%` }} /></div>
          <p className="muted" style={{ marginBottom: 0 }}>Әркім өз телефонында шешеді. Жылдамдық тек ойын XP-іне әсер етеді.</p>
        </div>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {d.questions.map((q: any, i: number) => (
            <div key={q.id} className="card" style={{ padding: 12 }}>
              <div style={{ fontWeight: 800, color: 'var(--blue)' }}>{i + 1}-сұрақ</div>
              <div style={{ fontSize: '.95em', margin: '8px 0', lineHeight: 1.5 }}><Tex text={q.prompt} /></div>
              <Answered q={q} d={d} />
              {q.solution && <div className="solution" style={{ marginTop: 6, fontSize: '.75em' }}><Tex text={q.solution} /></div>}
            </div>
          ))}
        </div>
      </div>
      {d.leaderboard && (
        <div className="b-col" style={{ width: '24%' }}>
          <div className="card"><h3>Үздік бестік (XP)</h3>
            <div className="leader">{d.leaderboard.map((r: any, i: number) => <div key={i}><span>{i + 1}. {shortName(r.name)}</span><span>{r.xp}</span></div>)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function Homework({ d }: { d: any }) {
  const ex = d.stage.extra;
  return (
    <div className="b-main" style={{ flexDirection: 'column' }}>
      {ex.items.map((h: any, i: number) => (
        <div key={i} className="card">
          <div className="muted" style={{ fontWeight: 700 }}>{h.no}</div>
          <div className="problem"><Tex text={h.text} /></div>
          <ul style={{ margin: '6px 0 0', color: 'var(--muted)' }}>{h.descriptor.map((x: string, k: number) => <li key={k}>{x}</li>)}</ul>
          {ex.solutions?.[i] && <div className="solution" style={{ marginTop: 10 }}><b>Шешуі: </b><Tex text={ex.solutions[i]} /></div>}
        </div>
      ))}
    </div>
  );
}

function SkillCharts({ a, n }: { a: any; n: number }) {
  return (
    <div className="grid2" style={{ flex: 1, minHeight: 0 }}>
      <div className="card" style={{ overflow: 'auto' }}>
        <h3>Өзін-өзі бағалау <span className="muted" style={{ fontSize: '.7em' }}>(жіберді: {a.reflection.submitted}/{n})</span></h3>
        <div className="legend"><span style={{ ['--c' as any]: 'var(--teal2)' }}>Өзім орындай аламын</span><span style={{ ['--c' as any]: '#f2b544' }}>Көмек қажет</span><span style={{ ['--c' as any]: '#f08a5d' }}>Қайталау керек</span></div>
        <div className="hbars" style={{ marginTop: 10 }}>
          {a.reflection.skills.map((s: any) => {
            const tot = s.counts.can + s.counts.help + s.counts.repeat;
            return (
              <div key={s.key} className="hbar-row">
                <span>{s.title}</span>
                <div className="stack">{tot ? ['can', 'help', 'repeat'].map((k) => <i key={k} className={k} style={{ width: `${pct(s.counts[k], tot)}%` }} />) : null}</div>
                <span className="muted">{tot ? `${s.counts.can}/${s.counts.help}/${s.counts.repeat}` : 'Дерек жеткіліксіз'}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="card" style={{ overflow: 'auto' }}>
        <h3>Нақты нәтиже (бірінші жауаптар)</h3>
        <div className="muted" style={{ fontSize: '.72em' }}>дұрыс / жауап берілгені · жауап жоқ бөлек көрсетілген</div>
        <div className="hbars" style={{ marginTop: 10 }}>
          {a.skills.map((s: any) => (
            <div key={s.key} className="hbar-row">
              <span>{s.title}</span>
              <div className="bar teal" style={{ height: 16 }}>{s.answered ? <i style={{ width: `${pct(s.correct, s.answered)}%` }} /> : null}</div>
              <span className="muted">{s.answered ? `${s.correct}/${s.answered}${s.missing ? ` · жауапсыз ${s.missing}` : ''}` : 'Дерек жеткіліксіз'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Reflection({ d }: { d: any }) {
  const a = d.analytics;
  return (
    <div className="b-main" style={{ flexDirection: 'column' }}>
      <div className="card row" style={{ justifyContent: 'space-between' }}>
        <div className="counter">Рефлексия жіберді: <b>{a.reflection.submitted}</b> / {d.counts.joined}</div>
        <div style={{ width: '40%' }}><div className="bar" style={{ height: 18 }}><i style={{ width: `${pct(a.reflection.submitted, d.counts.joined)}%` }} /></div></div>
      </div>
      <SkillCharts a={a} n={d.counts.joined} />
    </div>
  );
}

function Summary({ d }: { d: any }) {
  const s = d.summary; const a = d.analytics;
  return (
    <div className="b-main" style={{ flexDirection: 'column' }}>
      <div className="card stats-row">
        <div className="big-stat"><b>{s.participants}</b><span>Қатысушылар</span></div>
        <div className="big-stat"><b>{s.participants ? `${pct(s.completed, s.participants)}%` : '—'}</b><span>Барлық жеке тапсырманы аяқтағандар ({s.completed}/{s.participants})</span></div>
        <div className="big-stat"><b>{s.accuracy === null ? '—' : `${Math.round(s.accuracy * 100)}%`}</b><span>Орташа дәлдік (бірінші жауап: {s.answeredFirst}/{s.expectedFirst})</span></div>
        <div className="big-stat" style={{ flex: 1 }}><span>Қайталауды қажет ететін дағдылар</span>
          <div style={{ fontWeight: 700, marginTop: 4 }}>{s.needRepeat.length ? s.needRepeat.join('; ') : (s.answeredFirst ? 'Жоқ (шектен төмен дағды табылмады)' : 'Дерек жеткіліксіз')}</div></div>
      </div>
      <div className="grid2" style={{ flex: 1, minHeight: 0 }}>
        <div className="card" style={{ overflow: 'auto' }}>
          <h3>Нақты нәтиже дағдылар бойынша</h3>
          <div className="hbars">{a.skills.map((x: any) => (
            <div key={x.key} className="hbar-row"><span>{x.title}</span>
              <div className="bar teal" style={{ height: 14 }}>{x.answered ? <i style={{ width: `${pct(x.correct, x.answered)}%` }} /> : null}</div>
              <span className="muted">{x.answered ? `${x.correct}/${x.answered}` : 'Дерек жеткіліксіз'}</span></div>))}</div>
        </div>
        <div className="card" style={{ overflow: 'auto' }}>
          <h3>Ұсыныстар</h3>
          {s.recommendations.length ? <ul style={{ margin: 0, lineHeight: 1.5 }}>{s.recommendations.map((r: string, i: number) => <li key={i}><Tex text={r} /></li>)}</ul>
            : <p className="muted">{s.answeredFirst ? 'Ережелер бойынша арнайы ұсыныс жоқ.' : 'Дерек жеткіліксіз'}</p>}
          <details style={{ marginTop: 10 }}><summary className="muted" style={{ fontWeight: 700 }}>Талдау ережелері</summary>
            <ul style={{ fontSize: '.8em', color: 'var(--muted)' }}>{s.rules.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul></details>
        </div>
      </div>
    </div>
  );
}

function Controls({ d, act, busy }: { d: any; act: (a: string, extra?: any) => void; busy: boolean }) {
  const [min, setMin] = useState(false);
  const s = d.session; const idx = s.stage;
  if (min) return <div className="ctrl min"><button className="btn sm" onClick={() => setMin(false)}>Басқару ▴</button></div>;
  return (
    <div className="ctrl" role="toolbar" aria-label="Мұғалімнің басқару тақтасы">
      <button className="btn sm" disabled={busy || idx === 0} onClick={() => act('goto', { idx: idx - 1 })}>← Алдыңғы</button>
      {s.status === 'waiting' && <button className="btn sm primary" disabled={busy} onClick={() => act('start')}>▶ Бастау</button>}
      {s.status === 'running' && <button className="btn sm warn" disabled={busy} onClick={() => act('pause')}>⏸ Кідірту</button>}
      {s.status === 'paused' && <button className="btn sm primary" disabled={busy} onClick={() => act('resume')}>▶ Жалғастыру</button>}
      {(s.status === 'running' || s.status === 'paused') && <button className="btn sm" disabled={busy} onClick={() => act('finish')}>■ Аяқтау</button>}
      {s.status === 'finished' && <button className="btn sm" disabled={busy} onClick={() => act('start')}>↺ Қайта ашу</button>}
      <button className={`btn sm ${s.reveal ? 'teal' : ''}`} disabled={busy} onClick={() => act(s.reveal ? 'hide' : 'reveal')}>{s.reveal ? 'Жауапты жасыру' : 'Жауапты көрсету'}</button>
      {d.stage.key === 'quiz' && <button className="btn sm" disabled={busy} onClick={() => act('leaderboard')}>{s.showLeaderboard ? 'Рейтингті жасыру' : 'Рейтинг'}</button>}
      <button className="btn sm blue" disabled={busy || idx >= s.stageCount - 1} onClick={() => act('goto', { idx: idx + 1 })}>Келесі →</button>
      <a className="btn sm" href={`/teacher?s=${s.id}`} target="_blank" rel="noreferrer">Панель</a>
      <button className="btn sm ghost" onClick={() => setMin(true)} aria-label="Жасыру">▾</button>
    </div>
  );
}

function BoardInner() {
  const sp = useSearchParams();
  const code = (sp.get('s') || '').toUpperCase();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const fetchedAt = useRef(Date.now());

  const load = useCallback(async () => {
    if (!code) return;
    const r = await api(`/api/board?s=${code}`);
    if (!r.ok) { setErr(r.data.message || 'Қате'); return; }
    setErr(''); fetchedAt.current = Date.now(); setD(r.data);
  }, [code]);
  useEffect(() => {
    load();
    const t = setInterval(load, 1500); const tk = setInterval(() => setNow(Date.now()), 500);
    return () => { clearInterval(t); clearInterval(tk); };
  }, [load]);

  async function act(action: string, extra: any = {}) {
    setBusy(true);
    const r = await api('/api/teacher/action', { body: { s: code, action, ...extra } });
    setBusy(false);
    if (!r.ok) alertMsg(r.data.message);
    load();
  }
  const [toast, setToast] = useState('');
  function alertMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }

  if (!code) return <main className="phone"><div className="card">Тақта үшін сілтеме: /board?s=КОД</div></main>;
  if (!d) return <main className="phone"><div className="wait">{err || 'Жүктелуде…'}</div></main>;
  const s = d.session; const st = d.stage;
  const remaining = s.status === 'running' ? s.timer.remainingMs - (now - fetchedAt.current) : s.timer.remainingMs;
  const scenes: Record<string, any> = { lobby: Lobby, hw: Hw, formula: Formula, arena: Arena, strategy: Strategy, life: Life, quiz: Quiz, homework: Homework, reflection: Reflection, summary: Summary };
  const Scene = scenes[st.key] || Lobby;

  return (
    <main className="board">
      <div className="stage169">
        <div className="b-top">
          <div className="b-title">
            <div className="b-logo">P</div>
            <div>
              <div className="b-stage-no"><span className="brand">PROGRESS</span> · {st.idx + 1}/{s.stageCount} кезең</div>
              <h1>{st.title}</h1>
            </div>
          </div>
          <div className="b-robot"><Robot line={st.extra?.robot} size={62} mood={st.key === 'summary' ? 'happy' : st.key === 'strategy' ? 'think' : 'calm'} /></div>
          <div className="b-status">
            {st.key !== 'lobby' && <Panels descriptor={st.descriptor} assessment={st.assessment} />}
            <span className={`status-pill ${s.status}`}>{STATUS[s.status]}</span>
            {s.minutes > 0 && <span className={`timer ${remaining < 0 ? 'over' : ''}`}>{fmtTime(remaining)}</span>}
            {st.key !== 'lobby' && <span className="chip" title="Қосылғандар">👥 {d.counts.online}/{d.counts.joined}</span>}
          </div>
        </div>
        <Scene d={d} />
      </div>
      {d.teacher && <Controls d={d} act={act} busy={busy} />}
      {toast && <div className="ctrl" style={{ bottom: 80, background: '#fff7ed' }}>{toast}</div>}
      {s.status === 'paused' && <div className="overlay" style={{ background: 'rgba(244,246,250,.6)', pointerEvents: 'none' }}><h1 style={{ fontSize: '3em' }}>⏸ Кідіріс</h1></div>}
    </main>
  );
}

export default function BoardPage() {
  return <Suspense><BoardInner /></Suspense>;
}
