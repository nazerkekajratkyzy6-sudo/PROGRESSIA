'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, fmtTime } from '@/lib/client';

const STATUS: Record<string, string> = { waiting: 'Күтуде', running: 'Жүріп жатыр', paused: 'Кідіріс', finished: 'Аяқталды' };
const n2 = (v: any) => (v === null || v === undefined ? '—' : String(v).replace('.', ','));

function Login({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState(''); const [msg, setMsg] = useState('');
  async function go() {
    const r = await api('/api/teacher/login', { body: { password: pw }, retries: 0 });
    if (r.ok) onOk(); else setMsg(r.data.message || 'Қате');
  }
  return (
    <main className="phone" style={{ paddingTop: 40 }}>
      <div className="card">
        <div className="brand" style={{ fontSize: 24 }}>PROGRESS · мұғалім</div>
        <p className="muted">Құпиясөз серверде (TEACHER_PASSWORD) сақталады.</p>
        <input className="field" type="password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="Құпиясөз" />
        {msg && <p className="err">{msg}</p>}
        <button className="btn primary" style={{ marginTop: 12 }} onClick={go}>Кіру</button>
      </div>
    </main>
  );
}

function Roster() {
  const [text, setText] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => { api('/api/teacher/roster').then((r) => r.ok && setText(r.data.roster.filter((x: any) => x.active).map((x: any) => x.name).join('\n'))); }, []);
  async function save() {
    const r = await api('/api/teacher/roster', { method: 'PUT', body: { text } });
    setMsg(r.ok ? `Сақталды: ${r.data.count} оқушы` : r.data.message);
  }
  return (
    <div className="card">
      <h3>Сынып тізімі (жабық)</h3>
      <p className="muted" style={{ marginTop: 0 }}>Әр жолға бір оқушы. Тізім тек дұрыс сессия кодымен кірген оқушыларға көрінеді.</p>
      <textarea className="field" rows={12} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row" style={{ marginTop: 10 }}><button className="btn primary" onClick={save}>Сақтау</button>{msg && <span>{msg}</span>}</div>
    </div>
  );
}

function Session({ code }: { code: string }) {
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState('control');
  const [msg, setMsg] = useState('');
  const [adj, setAdj] = useState<any>({ participantId: '', stage: 'hw', value: '', reason: '' });
  const load = useCallback(async () => {
    const r = await api(`/api/teacher/state?s=${code}`);
    if (r.ok) setD(r.data); else setMsg(r.data.message);
  }, [code]);
  useEffect(() => { load(); const t = setInterval(load, 2000); return () => clearInterval(t); }, [load]);
  async function act(action: string, extra: any = {}) {
    const r = await api('/api/teacher/action', { body: { s: code, action, ...extra } });
    setMsg(r.ok ? '' : r.data.message); load();
    return r.ok;
  }
  if (!d) return <div className="card">{msg || 'Жүктелуде…'}</div>;
  const b = d.board; const s = b.session;
  const teamName = (id: number | null) => b.teams.find((t: any) => t.id === id)?.key || '';
  const contrib = (pid: number) => d.contributions.find((c: any) => c.pid === pid)?.score;
  const graded = ['hw', 'formula', 'arena', 'strategy', 'life', 'quiz'];
  const stageTitle = (k: string) => b.stages.find((x: any) => x.key === k)?.title || k;

  return (
    <>
      <div className="card row" style={{ justifyContent: 'space-between' }}>
        <div>
          <div className="muted" style={{ fontWeight: 700 }}>Сессия</div>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '.15em', color: 'var(--blue)' }}>{s.id}</div>
          <div className="muted">{s.title} · қосылды: {b.counts.joined} · желіде: {b.counts.online}{s.closed ? ' · ЖАБЫҚ' : ''}</div>
        </div>
        <div className="row">
          <a className="btn primary" href={`/board?s=${s.id}`} target="_blank" rel="noreferrer">Тақтаны ашу</a>
          <a className="btn" href={`/api/teacher/export?s=${s.id}&kind=results`}>CSV: бағалар</a>
          <a className="btn" href={`/api/teacher/export?s=${s.id}&kind=attempts`}>CSV: барлық жауаптар</a>
          <button className="btn warn" onClick={() => act('close')}>{s.closed ? 'Сессияны ашу' : 'Сессияны жабу'}</button>
        </div>
      </div>
      {msg && <div className="feedback bad">{msg}</div>}
      <div className="tabs">
        {[['control', 'Басқару'], ['people', 'Қатысушылар'], ['team', 'Командалық кезең'], ['texts', 'Негіздемелер'], ['grades', 'Бағалар']].map(([k, t]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>
        ))}
      </div>

      {tab === 'control' && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3>{b.stage.idx + 1}. {b.stage.title} — <span className="muted">{STATUS[s.status]}</span></h3>
            <span className="timer">{fmtTime(s.timer.remainingMs)}</span>
          </div>
          <div className="row" style={{ margin: '10px 0' }}>
            <button className="btn" disabled={s.stage === 0} onClick={() => act('goto', { idx: s.stage - 1 })}>← Алдыңғы</button>
            {s.status === 'waiting' && <button className="btn primary" onClick={() => act('start')}>▶ Бастау</button>}
            {s.status === 'running' && <button className="btn warn" onClick={() => act('pause')}>⏸ Кідірту</button>}
            {s.status === 'paused' && <button className="btn primary" onClick={() => act('resume')}>▶ Жалғастыру</button>}
            {(s.status === 'running' || s.status === 'paused') && <button className="btn" onClick={() => act('finish')}>■ Аяқтау</button>}
            {s.status === 'finished' && <button className="btn" onClick={() => act('start')}>↺ Қайта ашу</button>}
            <button className={`btn ${s.reveal ? 'teal' : ''}`} onClick={() => act(s.reveal ? 'hide' : 'reveal')}>{s.reveal ? 'Жауапты жасыру' : 'Жауапты көрсету'}</button>
            <button className="btn blue" disabled={s.stage >= s.stageCount - 1} onClick={() => act('goto', { idx: s.stage + 1 })}>Келесі →</button>
          </div>
          <div className="stage-list">
            {b.stages.map((x: any) => (
              <button key={x.key} className={x.idx === s.stage ? 'on' : ''} onClick={() => act('goto', { idx: x.idx })}>{x.idx + 1}. {x.title} · {x.key === b.stage.key ? s.minutes : x.minutes} мин</button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <span className="muted">Осы кезеңнің уақыты:</span>
            <input className="field" style={{ width: 90 }} type="number" min={0} max={45} defaultValue={s.minutes} key={b.stage.key}
              onBlur={(e) => act('minutes', { stageKey: b.stage.key, minutes: Number(e.target.value) })} /> мин
            <span className="muted" style={{ fontSize: 13 }}>Кезеңді өткізіп жіберу үшін тізімнен келесісін таңдаңыз.</span>
          </div>
        </div>
      )}

      {tab === 'people' && (
        <div className="card scroll-x">
          <div className="row" style={{ marginBottom: 10 }}>
            <button className="btn primary" onClick={() => act('assign_random')}>Кездейсоқ тең бөлу</button>
            {b.teams.map((t: any) => (
              <span key={t.id} className="row" style={{ gap: 6 }}>
                <input className="field" style={{ width: 150, fontSize: 14, padding: 8 }} defaultValue={t.name} onBlur={(e) => e.target.value !== t.name && act('rename_team', { teamKey: t.key, name: e.target.value })} />
                <button className="btn sm" onClick={() => act('set_rep', { teamKey: t.key, random: true })}>Кездейсоқ өкіл</button>
                <span className="muted" style={{ fontSize: 13 }}>{t.members.length} оқушы · өкіл: {t.representative || '—'}</span>
              </span>
            ))}
          </div>
          <table className="tbl">
            <thead><tr><th>Оқушы</th><th>Команда</th><th>Өкіл</th><th>Желіде</th><th>Әрекет</th></tr></thead>
            <tbody>
              {d.participants.map((p: any) => {
                const bp = b.participants.find((x: any) => x.id === p.id);
                const tk = teamName(p.team_id); const team = b.teams.find((t: any) => t.key === tk);
                return (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>
                      <select value={tk} onChange={(e) => act('move', { participantId: p.id, teamKey: e.target.value || null })}>
                        <option value="">—</option>{b.teams.map((t: any) => <option key={t.key} value={t.key}>{t.name}</option>)}
                      </select>
                    </td>
                    <td>{team && <input type="radio" checked={team.representative === p.name} onChange={() => act('set_rep', { teamKey: tk, participantId: p.id })} />}</td>
                    <td>{bp?.online ? <span className="chip ok">иә</span> : <span className="chip">жоқ</span>}</td>
                    <td className="row" style={{ gap: 6 }}>
                      <button className="btn sm" disabled={p.rejoin_allowed} onClick={() => act('allow_rejoin', { participantId: p.id })}>{p.rejoin_allowed ? 'Рұқсат берілді' : 'Қайта кіруге рұқсат'}</button>
                      <button className="btn sm warn" onClick={() => confirm(`${p.name} тіркелуін жою? (Қате атпен тіркелсе)`) && act('remove', { participantId: p.id })}>Тіркелуді жою</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="muted" style={{ fontSize: 13 }}>«Қайта кіруге рұқсат» — оқушы жаңа құрылғыдан өз атын қайта таңдап, прогресін сақтап кіреді. «Тіркелуді жою» — қате таңдалған есімді босатады.</p>
        </div>
      )}

      {tab === 'team' && (
        <div className="grid2">
          {b.teams.map((t: any) => (
            <div key={t.id} className={`card team-col ${t.key}`}>
              <h3>{t.name}</h3>
              <div className="muted">Өкіл: {t.representative || 'тағайындалмаған'}</div>
              <table className="tbl" style={{ margin: '10px 0' }}>
                <thead><tr><th>Тапсырма</th><th>Жауап</th><th>Нәтиже</th></tr></thead>
                <tbody>{d.teamSubs.filter((x: any) => x.key === t.key).map((x: any, i: number) => (
                  <tr key={i}><td>{x.question_id}</td><td>{String(x.answer)}</td><td>{x.correct ? <span className="chip ok">дұрыс</span> : <span className="chip bad">қате</span>} №{x.attempt_no}</td></tr>
                ))}</tbody>
              </table>
              <label className="row"><input type="checkbox" checked={t.explanationOk} onChange={(e) => act('explanation', { teamKey: t.key, ok: e.target.checked })} /> Тақтадағы түсіндірмені растаймын (көпір салынады)</label>
              <h4 style={{ margin: '14px 0 6px' }}>Жеке үлес (оқу балы, макс 1)</h4>
              {t.members.map((m: any) => (
                <div key={m.id} className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', padding: '6px 0' }}>
                  <span>{m.name}</span>
                  <span className="row" style={{ gap: 4 }}>
                    {[0, 0.5, 1].map((v) => <button key={v} className={`btn sm ${contrib(m.id) !== undefined && Number(contrib(m.id)) === v ? 'blue' : ''}`} onClick={() => act('contribution', { participantId: m.id, score: v })}>{n2(v)}</button>)}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {tab === 'texts' && (
        <div className="grid2">
          <div className="card"><h3>Өмірлік жағдаят: негіздемелер</h3>
            {d.justifications.length ? d.justifications.map((x: any, i: number) => <p key={i}><b>{x.name}:</b> {String(x.answer)}</p>) : <p className="muted">Әзірге жоқ</p>}</div>
          <div className="card"><h3>Рефлексия пікірлері (тек мұғалімге)</h3>
            {d.comments.length ? d.comments.map((x: any, i: number) => <p key={i}><b>{x.name}:</b> {x.comment}</p>) : <p className="muted">Әзірге жоқ</p>}</div>
        </div>
      )}

      {tab === 'grades' && (
        <>
          <div className="card scroll-x">
            <table className="tbl">
              <thead><tr><th>Оқушы</th>{graded.map((k) => <th key={k}>{stageTitle(k)}</th>)}<th>Барлығы /10</th><th>XP</th></tr></thead>
              <tbody>{d.results.map((r: any) => (
                <tr key={r.id}><td>{r.name} <span className="chip" style={{ fontSize: 11 }}>{teamName(r.team_id)}</span></td>
                  {graded.map((k) => { const v = r.stageScores[k]; return (
                    <td key={k} title={v?.adjusted ? `Түзетілді: ${v.adjusted.reason}` : v?.total ? `Бірден дұрыс ${v.firstCorrect}/${v.total}, жауап берді ${v.answered}` : ''}>
                      {v?.final === null ? <span className="muted">күтілуде</span> : n2(v?.final)}{v?.adjusted ? ' ✎' : ''}
                    </td>); })}
                  <td style={{ fontWeight: 800 }}>{n2(r.study)}</td><td>{r.xp}</td></tr>
              ))}</tbody>
            </table>
            <p className="muted" style={{ fontSize: 13 }}>Автоматты кезеңдер: бірінші жауаптардың үлесі. Көмек сұрау балды азайтпайды. Math Strategy — сіз растаған жеке үлес. ✎ — түзетілген баға.</p>
          </div>
          <div className="card">
            <h3>Бағаны түзету (себебі сақталады)</h3>
            <div className="row">
              <select value={adj.participantId} onChange={(e) => setAdj({ ...adj, participantId: e.target.value })}><option value="">Оқушы</option>{d.results.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
              <select value={adj.stage} onChange={(e) => setAdj({ ...adj, stage: e.target.value })}>{graded.map((k) => <option key={k} value={k}>{stageTitle(k)}</option>)}</select>
              <input className="field" style={{ width: 90 }} placeholder="балл" value={adj.value} onChange={(e) => setAdj({ ...adj, value: e.target.value })} />
              <input className="field" style={{ flex: 1, minWidth: 200 }} placeholder="Себебі" value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} />
              <button className="btn primary" disabled={!adj.participantId} onClick={async () => { if (await act('grade_adjust', adj)) setAdj({ ...adj, value: '', reason: '' }); }}>Сақтау</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function TeacherInner() {
  const sp = useSearchParams(); const router = useRouter();
  const [auth, setAuth] = useState<boolean | null>(null);
  const [list, setList] = useState<any[]>([]);
  const [showRoster, setShowRoster] = useState(false);
  const code = (sp.get('s') || '').toUpperCase();
  const loadList = useCallback(async () => {
    const r = await api('/api/teacher/sessions');
    if (r.status === 401) { setAuth(false); return; }
    setAuth(true); if (r.ok) setList(r.data.sessions);
  }, []);
  useEffect(() => { loadList(); }, [loadList]);
  async function create() {
    const r = await api('/api/teacher/sessions', { body: {} });
    if (r.ok) router.push(`/teacher?s=${r.data.id}`);
  }
  if (auth === null) return <main className="teacher"><div className="wait">Жүктелуде…</div></main>;
  if (!auth) return <Login onOk={loadList} />;
  return (
    <main className="teacher">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div><span className="brand" style={{ fontSize: 26 }}>PROGRESS</span> <span className="muted">· мұғалім панелі</span></div>
        <div className="row">
          <button className="btn" onClick={() => setShowRoster(!showRoster)}>Сынып тізімі</button>
          <button className="btn primary" onClick={create}>+ Жаңа сессия</button>
          <button className="btn ghost" onClick={async () => { await api('/api/teacher/logout', { body: {} }); setAuth(false); }}>Шығу</button>
        </div>
      </div>
      {showRoster && <Roster />}
      {code ? <Session code={code} /> : (
        <div className="card">
          <h3>Сессиялар</h3>
          {!list.length && <p className="muted">Әзірге сессия жоқ. «Жаңа сессия» батырмасын басыңыз.</p>}
          <table className="tbl"><tbody>{list.map((x) => (
            <tr key={x.id}><td style={{ fontWeight: 800, letterSpacing: '.1em' }}>{x.id}</td><td>{x.title}</td><td>{new Date(x.created_at).toLocaleString('ru-RU')}</td><td>{x.joined} оқушы</td><td>{x.closed ? 'жабық' : ''}</td>
              <td><button className="btn sm" onClick={() => router.push(`/teacher?s=${x.id}`)}>Ашу</button></td></tr>
          ))}</tbody></table>
        </div>
      )}
      {code && <div><button className="btn ghost" onClick={() => router.push('/teacher')}>← Барлық сессиялар</button></div>}
    </main>
  );
}

export default function TeacherPage() {
  return <Suspense><TeacherInner /></Suspense>;
}
