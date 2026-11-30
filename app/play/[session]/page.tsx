'use client';
import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, rid, seededShuffle, fmtTime } from '@/lib/client';
import { Tex, MathTex } from '@/components/Tex';
import { Panels } from '@/components/Panels';
import { Robot } from '@/components/Robot';

type Q = any;

function beep(on: boolean, ok: boolean) {
  if (!on) return;
  try {
    const C = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new C(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = ok ? 880 : 260; g.gain.value = 0.06; o.connect(g); g.connect(ctx.destination);
    o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25); o.stop(ctx.currentTime + 0.26);
  } catch { /* дыбыс міндетті емес */ }
}

function Burst({ k }: { k: number }) {
  if (!k) return null;
  const colors = ['#2563eb', '#14b8a6', '#f2b544', '#8b5cf6'];
  return (
    <div className="burst" key={k} aria-hidden>
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * 2 * Math.PI; const r = 90 + (i % 3) * 30;
        return <i key={i} style={{ background: colors[i % 4], ['--x' as any]: `${Math.cos(a) * r}px`, ['--y' as any]: `${Math.sin(a) * r}px` }} />;
      })}
    </div>
  );
}

function AchIcon({ kind, size = 30 }: { kind: 'fast' | 'accuracy' | 'master'; size?: number }) {
  if (kind === 'fast') return <svg width={size} height={size} viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="#f2b544" stroke="#b7791f" strokeWidth="1.2" strokeLinejoin="round" /></svg>;
  if (kind === 'accuracy') return <svg width={size} height={size} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="#2563eb" strokeWidth="2" /><circle cx="12" cy="12" r="6" fill="none" stroke="#2563eb" strokeWidth="2" /><circle cx="12" cy="12" r="2.4" fill="#2563eb" /></svg>;
  return <svg width={size} height={size} viewBox="0 0 24 24"><path d="M7 3h10v4a5 5 0 0 1-10 0z" fill="#14b8a6" /><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4" fill="none" stroke="#0d9488" strokeWidth="1.6" /><path d="M12 12v4M8 20h8l-1-4H9z" fill="#0d9488" stroke="#0d9488" strokeWidth="1.2" /></svg>;
}

function Profile({ me }: { me: any }) {
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div><div style={{ fontWeight: 800, fontSize: 18 }}>{me.name}</div>
          {me.team ? <span className={`chip ${me.team.key}`}>{me.team.name} командасы</span> : <span className="chip">Команда әлі бөлінбеген</span>}
        </div>
      </div>
      <div className="profile" style={{ marginTop: 14 }}>
        <div><b>{me.xp}</b><span>Ойын ұпайы (XP)</span></div>
        <div><b>{String(me.study).replace('.', ',')}/{me.studyMax}</b><span>Оқу балы</span></div>
        <div><b>{me.level}</b><span>Деңгей</span></div>
      </div>
      <div className="ach">
        <div className={me.achievements?.fast ? 'on' : ''}><AchIcon kind="fast" />Жылдам ой</div>
        <div className={me.achievements?.accuracy ? 'on' : ''}><AchIcon kind="accuracy" />Дәлдік</div>
        <div className={me.achievements?.master ? 'on' : ''}><AchIcon kind="master" />Шебер</div>
      </div>
    </div>
  );
}

function NumericInput({ value, onChange, disabled, label, onEnter }: any) {
  const ref = useRef<HTMLInputElement>(null);
  const ins = (t: string) => { const v = (value || '') + t; onChange(v); ref.current?.focus(); };
  return (
    <div>
      <div className="numrow">
        {label && <Tex text={label} className="lbl" />}
        <input ref={ref} className="field" inputMode="decimal" autoComplete="off" value={value || ''} disabled={disabled}
          placeholder="жауап" onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onEnter?.()} aria-label="Жауап" />
      </div>
      {!disabled && (
        <div className="keyhelp">
          <button type="button" onClick={() => { const v = value || ''; onChange(v.startsWith('-') || v.startsWith('−') ? v.slice(1) : '-' + v); }}>±</button>
          <button type="button" onClick={() => ins(',')}>,</button>
          <button type="button" onClick={() => ins('/')}>/</button>
          <button type="button" onClick={() => onChange((value || '').slice(0, -1))}>⌫</button>
        </div>
      )}
    </div>
  );
}

function QuestionCard({ q, token, stage, session, sound, onAnswered, team, isRep }: any) {
  const [val, setVal] = useState<string>('');
  const [slot, setSlot] = useState<string | null>(null);
  const [fb, setFb] = useState<{ t: 'ok' | 'bad' | 'info'; m: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(q.hint);
  const [burst, setBurst] = useState(0);
  const [over, setOver] = useState(false);
  const shownAt = useRef(Date.now());
  const reqRef = useRef<string | null>(null);
  useEffect(() => { shownAt.current = Date.now(); }, [q.id]);
  useEffect(() => { if (q.hint) setHint(q.hint); }, [q.hint]);

  const isTeamQ = !!q.team_key;
  const running = session.status === 'running';
  const canAnswer = running && !q.locked && (!isTeamQ || isRep);
  const options: any[] = useMemo(() => q.data?.options ? seededShuffle<any>(q.data.options, `${token}:${q.id}`) : [], [q.id, q.data, token]);
  const lastAns = q.last?.answer;

  async function submit(answer: any) {
    if (busy) return;
    setBusy(true); setFb(null);
    reqRef.current = reqRef.current || rid(); // желі үзілсе де бір reqId қолданылады
    const r = await api(isTeamQ ? '/api/team-answer' : '/api/answer', {
      token, body: { questionId: q.id, answer, reqId: reqRef.current, msTaken: Date.now() - shownAt.current },
    });
    setBusy(false);
    if (r.status !== 0) reqRef.current = null;
    if (!r.ok) { setFb({ t: 'info', m: r.data.message || 'Қате' }); return; }
    const d = r.data;
    if (q.kind === 'text') setFb({ t: 'ok', m: 'Жіберілді. Рақмет!' });
    else if (d.correct) { setFb({ t: 'ok', m: d.xp ? `Дұрыс! +${d.xp} XP` : 'Дұрыс!' }); setBurst(Date.now()); beep(sound, true); }
    else {
      beep(sound, false);
      setFb({ t: 'bad', m: stage.key === 'quiz' ? 'Жауап қабылданды. Дұрыс жауап кейін көрсетіледі.' : 'Әзірге дұрыс емес. Тексеріп, қайта көр немесе көмек сұра.' });
    }
    onAnswered?.();
  }

  async function askHint() {
    const r = await api('/api/hint', { token, body: { questionId: q.id } });
    if (r.ok) setHint(r.data.hint);
  }

  const chosenTemplate = q.kind === 'slot' && q.data?.template
    ? q.data.template.replace(/\\boxed\{[^}]*\}/, slot ? `\\boxed{${options.find((o: any) => o.id === slot)?.text}}` : (q.solved && lastAns ? `\\boxed{${q.data.options.find((o: any) => o.id === lastAns)?.text}}` : '\\boxed{\\;?\\;}'))
    : '';

  return (
    <div className={`qcard ${q.solved ? 'solved' : ''}`}>
      <Burst k={burst} />
      {q.source && <div className="qsrc">{q.source}</div>}
      <div className="qprompt"><Tex text={q.prompt} /></div>

      {q.kind === 'choice' && (
        <div className="opts">
          {options.map((o: any, i: number) => {
            const mineLast = lastAns === o.id;
            const cls = q.key !== undefined ? (o.id === q.key ? 'right' : mineLast ? 'wrong' : '') : mineLast ? (q.last?.correct ? 'right' : (stage.key === 'quiz' ? 'sel' : 'wrong')) : '';
            return (
              <button key={o.id} className={`opt opt-c${i % 4} ${cls}`} disabled={!canAnswer || busy} onClick={() => submit(o.id)}>
                <Tex text={/[\\^_]/.test(o.text) ? `$${o.text}$` : o.text} />
              </button>
            );
          })}
        </div>
      )}

      {q.kind === 'slot' && (
        <>
          <div className={`slot-tpl dropzone ${over ? 'over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); const id = e.dataTransfer.getData('text/plain'); if (id && canAnswer) setSlot(id); }}>
            <MathTex tex={q.key !== undefined && q.full ? q.full : chosenTemplate} display />
          </div>
          {canAnswer && (
            <>
              <div className="chips">
                {options.map((o: any) => (
                  <button key={o.id} draggable className={`fchip ${slot === o.id ? 'sel' : ''}`}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', o.id)} onClick={() => setSlot(o.id)}>
                    <MathTex tex={o.text} />
                  </button>
                ))}
              </div>
              <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
                <button className="btn primary" disabled={!slot || busy} onClick={() => slot && submit(slot)}>Тексеру</button>
              </div>
            </>
          )}
        </>
      )}

      {q.kind === 'numeric' && (
        <>
          <NumericInput value={q.solved ? String(lastAns ?? '') : val} onChange={setVal} disabled={!canAnswer} label={q.data?.label} onEnter={() => val && submit(val)} />
          {canAnswer && <div className="row" style={{ marginTop: 10 }}><button className="btn primary" disabled={!val.trim() || busy} onClick={() => submit(val)}>{isTeamQ ? 'Команда атынан жіберу' : 'Жіберу'}</button></div>}
          {isTeamQ && !isRep && !q.solved && running && <p className="muted" style={{ marginBottom: 0 }}>Жауапты команда өкілі{team?.representative ? ` (${team.representative})` : ''} жібереді. Шешімді дәптерге жазып, талқылаңдар.</p>}
        </>
      )}

      {q.kind === 'text' && (
        <>
          <textarea className="field" rows={3} maxLength={400} disabled={!canAnswer} value={q.locked ? String(lastAns ?? '') : val} onChange={(e) => setVal(e.target.value)} placeholder="Мысалы: 1–4 қатарда 24, 5–6 қатарда 24 көшет, сондықтан…" />
          {canAnswer && <div className="row" style={{ marginTop: 10 }}><button className="btn primary" disabled={val.trim().length < 3 || busy} onClick={() => submit(val.trim())}>Жіберу</button></div>}
        </>
      )}

      {fb && <div className={`feedback ${fb.t}`}>{fb.m}</div>}
      {!fb && q.solved && <div className="feedback ok">{q.kind === 'text' ? 'Жіберілді' : 'Дұрыс жауап берілді'}</div>}
      {!fb && !q.solved && q.last && q.kind !== 'text' && stage.key !== 'quiz' && !isTeamQ && <div className="feedback bad">Соңғы жауап дұрыс емес{canAnswer ? ' — қайта көр' : ''}</div>}
      {!fb && !q.solved && q.last && isTeamQ && <div className="feedback bad">Команданың соңғы жауабы дұрыс емес — талқылап, түзетіңдер</div>}

      {q.hasHint && !q.solved && stage.key !== 'quiz' && (hint
        ? <div className="hintbox"><b>Көмек: </b><Tex text={hint} /></div>
        : (running && <button className="btn sm ghost" style={{ marginTop: 8 }} onClick={askHint}>Көмек сұрау</button>))}
      {q.solution && <div className="solution" style={{ marginTop: 10 }}><b>Шешуі: </b><Tex text={q.solution} /></div>}
    </div>
  );
}

function Stepper({ qs, render }: { qs: Q[]; render: (q: Q, next: () => void) => React.ReactNode }) {
  const firstOpen = Math.max(0, qs.findIndex((q) => !q.locked));
  const [i, setI] = useState(firstOpen === -1 ? 0 : firstOpen);
  const cur = Math.min(i, qs.length - 1);
  return (
    <>
      <div className="dots">{qs.map((q, k) => <i key={q.id} className={k === cur ? 'cur' : q.solved ? 'ok' : q.attempts ? 'bad' : ''} />)}</div>
      {render(qs[cur], () => setI((x) => Math.min(qs.length - 1, x + 1)))}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button className="btn" disabled={cur === 0} onClick={() => setI(cur - 1)}>← Алдыңғы</button>
        <span className="muted">{cur + 1} / {qs.length}</span>
        <button className="btn" disabled={cur === qs.length - 1} onClick={() => setI(cur + 1)}>Келесі →</button>
      </div>
    </>
  );
}

function Reflection({ st, token, existing, onDone, running }: any) {
  const ex = st.extra;
  const [skills, setSkills] = useState<Record<string, string>>(existing?.skills || {});
  const [diffs, setDiffs] = useState<string[]>(existing?.difficulties || []);
  const [comment, setComment] = useState(existing?.comment || '');
  const [msg, setMsg] = useState<{ t: string; m: string } | null>(existing ? { t: 'ok', m: 'Жіберілді. Қажет болса өзгертіп, қайта жібере аласың.' } : null);
  const [busy, setBusy] = useState(false);
  const toggle = (k: string) => {
    if (k === 'none') setDiffs((d) => (d.includes('none') ? [] : ['none']));
    else setDiffs((d) => (d.includes(k) ? d.filter((x) => x !== k) : [...d.filter((x) => x !== 'none'), k]));
  };
  const complete = ex.skills.every((s: any) => skills[s.key]) && diffs.length > 0;
  async function send() {
    setBusy(true);
    const r = await api('/api/reflection', { token, body: { skills, difficulties: diffs, comment } });
    setBusy(false);
    setMsg(r.ok ? { t: 'ok', m: 'Жіберілді. Рақмет!' } : { t: 'bad', m: r.data.message });
    if (r.ok) onDone();
  }
  return (
    <>
      <div className="qcard">
        <h3 style={{ fontSize: 17 }}>Әр дағды бойынша өзіңді бағала</h3>
        {ex.skills.map((s: any) => (
          <div key={s.key} style={{ marginBottom: 12 }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{s.title}</div>
            <div className="lvl3">
              {ex.levels.map((l: any) => (
                <button key={l.key} disabled={!running} className={`${l.key} ${skills[s.key] === l.key ? 'sel' : ''}`} onClick={() => setSkills({ ...skills, [s.key]: l.key })}>{l.title}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="qcard">
        <h3 style={{ fontSize: 17 }}>Қандай қиындық болды? (бірнешеуін таңдауға болады)</h3>
        <div className="checks">
          {ex.difficulties.map((d: any) => (
            <label key={d.key}><input type="checkbox" disabled={!running} checked={diffs.includes(d.key)} onChange={() => toggle(d.key)} />{d.title}</label>
          ))}
        </div>
        <textarea className="field" style={{ marginTop: 12 }} rows={2} maxLength={300} disabled={!running} placeholder="Қысқа пікір (міндетті емес, тек мұғалім көреді)" value={comment} onChange={(e) => setComment(e.target.value)} />
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn primary" disabled={!complete || busy || !running} onClick={send}>Жіберу</button>
          {!complete && <span className="muted" style={{ fontSize: 13 }}>Барлық дағдыны бағалап, кемінде бір қиындықты белгіле</span>}
        </div>
        {msg && <div className={`feedback ${msg.t}`}>{msg.m}</div>}
      </div>
    </>
  );
}

export default function Play({ params }: { params: Promise<{ session: string }> }) {
  const { session: code } = use(params);
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [st, setSt] = useState<any>(null);
  const [offline, setOffline] = useState(false);
  const [sound, setSound] = useState(false);
  const [now, setNow] = useState(Date.now());
  const fetchedAt = useRef(Date.now());

  useEffect(() => {
    const t = localStorage.getItem(`progress:${code.toUpperCase()}`);
    if (!t) { router.replace(`/join?s=${code}`); return; }
    setToken(t);
    setSound(localStorage.getItem('progress:sound') === '1');
  }, [code, router]);

  const load = useCallback(async () => {
    if (!token) return;
    const r = await api('/api/play', { token });
    if (r.status === 404) { localStorage.removeItem(`progress:${code.toUpperCase()}`); router.replace(`/join?s=${code}`); return; }
    if (!r.ok) { setOffline(true); return; }
    setOffline(false); fetchedAt.current = Date.now(); setSt(r.data);
  }, [token, code, router]);

  useEffect(() => {
    if (!token) return;
    load();
    const t = setInterval(load, 1500);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(t); clearInterval(tick); };
  }, [token, load]);

  if (!st) return <main className="phone"><div className="wait">{offline ? 'Байланыс жоқ. Қайта қосылуда…' : 'Жүктелуде…'}</div></main>;
  const { session, stage, me, questions, team } = st;
  const running = session.status === 'running';
  const remaining = session.status === 'running' ? session.timer.remainingMs - (now - fetchedAt.current) : session.timer.remainingMs;
  const card = (q: Q, next?: () => void) => (
    <QuestionCard key={q.id} q={q} token={token} stage={stage} session={session} sound={sound} team={team} isRep={me.isRep}
      onAnswered={() => { load(); if (next && stage.key === 'quiz') setTimeout(next, 1200); }} />
  );

  let body: React.ReactNode = null;
  if (stage.key === 'lobby' || (session.status === 'waiting' && !['homework', 'summary'].includes(stage.key))) {
    body = (
      <>
        <Profile me={me} />
        <div className="wait" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <Robot size={84} autoHideMs={0} line={stage.key === 'lobby' ? 'Қош келдіңіздер!' : 'Келесі кезеңге дайындал'} />
          <div>⏳ Мұғалімнің тапсырманы бастауын күтіңіз</div>
        </div>
      </>
    );
  } else if (stage.key === 'homework') {
    body = stage.extra.items.map((h: any, i: number) => (
      <div className="qcard" key={i}>
        <div className="qsrc">{h.no}</div>
        <div className="qprompt"><Tex text={h.text} /></div>
        <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--muted)', fontSize: 14 }}>{h.descriptor.map((d: string, k: number) => <li key={k}>{d}</li>)}</ul>
      </div>
    ));
  } else if (stage.key === 'reflection') {
    body = <Reflection st={stage} token={token} existing={st.reflection} running={running} onDone={load} />;
  } else if (stage.key === 'summary') {
    body = (
      <>
        <Profile me={me} />
        <div className="qcard">
          <h3 style={{ fontSize: 17 }}>Менің оқу балдарым</h3>
          <table className="tbl"><tbody>
            {Object.entries(me.stageScores).map(([k, v]: any) => (
              <tr key={k}><td>{({ hw: 'Үй тапсырмасы', formula: 'Formula Lab', arena: 'Math Arena', strategy: 'Math Strategy', life: 'Өмірлік жағдаят', quiz: 'Quiz' } as any)[k] || k}</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }}>{v.final === null ? 'бағалануда' : String(v.final).replace('.', ',')} / {String(v.max).replace('.', ',')}</td></tr>
            ))}
          </tbody></table>
        </div>
        {st.repeat && (
          <div className="qcard">
            <h3 style={{ fontSize: 17 }}>Нені қайталау керек</h3>
            {st.repeat.length === 0 ? <p className="okc" style={{ margin: 0 }}>Қайталауды қажет ететін дағды жоқ</p> : st.repeat.map((r: any) => (
              <div key={r.key} style={{ borderTop: '1px solid var(--line)', padding: '10px 0' }}>
                <div style={{ fontWeight: 700 }}>{r.title}</div>
                <div className="muted" style={{ fontSize: 13, margin: '2px 0 6px' }}>
                  Дұрыс: {r.correct}/{r.total}{r.wrong ? ` · қате: ${r.wrong}` : ''}{r.missing ? ` · жауапсыз: ${r.missing}` : ''}
                  {r.sources.length ? ` · ${[...new Set(r.sources)].join(', ')}` : ''}
                </div>
                <div className="hintbox" style={{ marginTop: 0 }}><Tex text={r.tip} /></div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  } else if (stage.key === 'arena' || stage.key === 'quiz') {
    body = <Stepper qs={questions} render={(q, next) => card(q, next)} />;
  } else {
    body = (
      <>
        {stage.key === 'life' && stage.extra?.story && (
          <div className="qcard" style={{ background: 'linear-gradient(180deg,#f3fffb,#fff)' }}>
            <h3 style={{ fontSize: 17 }}>{stage.extra.story.title}</h3>
            <div style={{ lineHeight: 1.55 }}>{stage.extra.story.text}</div>
          </div>
        )}
        {stage.key === 'strategy' && (
          <div className="qcard" style={{ background: 'linear-gradient(180deg,#f3f7ff,#fff)' }}>
            {me.team && stage.extra?.stories?.[me.team.key] ? (<>
              <h3 style={{ fontSize: 17 }}>{stage.extra.stories[me.team.key].title}</h3>
              <div style={{ lineHeight: 1.55 }}>{stage.extra.stories[me.team.key].text}</div>
              <p className="muted" style={{ marginBottom: 0 }}>Өкіл: <b>{team?.representative || 'мұғалім тағайындайды'}</b>{me.isRep && ' — сен'}. {team?.explanationOk && '✓ Түсіндірме қабылданды — көпір салынды!'}</p>
            </>) : <p className="muted">Сен әлі командаға бөлінбегенсің. Мұғалімге айт.</p>}
          </div>
        )}
        {questions.map((q: Q) => card(q))}
      </>
    );
  }

  return (
    <main className="phone">
      <header className="p-head">
        <div>
          <div className="p-name">{me.name}</div>
          {me.team && <span className={`chip ${me.team.key}`} style={{ fontSize: 11, padding: '2px 8px' }}>{me.team.name}</span>}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className="p-xp">{me.xp} XP</span>
          <button className="btn sm ghost" aria-label="Дыбыс" onClick={() => { const v = !sound; setSound(v); localStorage.setItem('progress:sound', v ? '1' : '0'); }}>{sound ? '🔊' : '🔇'}</button>
        </div>
      </header>
      {offline && <div className="feedback info" style={{ marginBottom: 10 }}>Байланыс үзілді. Қайта қосылуда…</div>}
      <div className="p-stage">
        <h2>{stage.title}</h2>
        {(running || session.status === 'paused') && stage.minutes > 0 && <span className={`timer ${remaining < 0 ? 'over' : ''}`} style={{ fontSize: 16 }}>{fmtTime(remaining)}</span>}
      </div>
      {stage.key !== 'lobby' && <div style={{ marginBottom: 12 }}><Panels descriptor={stage.descriptor} assessment={stage.assessment} compact /></div>}
      {session.status === 'finished' && !['homework', 'summary'].includes(stage.key) && <div className="feedback info" style={{ marginBottom: 12 }}>Кезең аяқталды. {session.reveal ? 'Шешімдер ашылды.' : 'Мұғалім нәтижені талдайды.'}</div>}
      {body}
      {session.status === 'paused' && <div className="overlay"><div><div style={{ fontSize: 40 }}>⏸</div><h2>Кідіріс</h2><p className="muted">Мұғалім ойынды уақытша тоқтатты</p></div></div>}
    </main>
  );
}
