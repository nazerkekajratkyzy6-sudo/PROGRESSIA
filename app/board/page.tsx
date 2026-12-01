'use client';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, fmtTime } from '@/lib/client';
import { Panels } from '@/components/Panels';
import { Robot } from '@/components/Robot';
import * as B from '@/components/BoardStages';

const STATUS: Record<string, string> = { waiting: 'Күтуде', running: 'Жүріп жатыр', paused: 'Кідіріс', finished: 'Аяқталды' };
const SCENES: Record<string, any> = {
  lobby: B.Lobby, hw: B.Hw, formula: B.Formula, arena: B.Arena, strategy: B.Strategy, life: B.Life, quiz: B.Quiz,
  homework: B.Homework, reflection: B.Reflection, cloud: B.Cloud, grades: B.Grades, summary: B.Summary, thanks: B.Thanks,
};

function toggleFs() {
  const d: any = document; const el: any = document.documentElement;
  try {
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
  } catch { /* толық экран міндетті емес */ }
}

function Controls({ d, act, busy, k }: { d: any; act: (a: string, extra?: any) => void; busy: boolean; k: number }) {
  const [min, setMin] = useState(false);
  const cs = { transform: `scale(${Math.max(0.5, Math.min(1, k * 1.3))})`, transformOrigin: '100% 100%' } as any;
  const s = d.session; const idx = s.stage;
  if (min) return <div className="ctrl min" style={cs}><button className="btn sm" onClick={() => setMin(false)}>Басқару ▴</button></div>;
  return (
    <div className="ctrl" style={cs} role="toolbar" aria-label="Мұғалімнің басқару тақтасы">
      <button className="btn sm" disabled={busy || idx === 0} onClick={() => act('goto', { idx: idx - 1 })}>← Алдыңғы</button>
      {s.status === 'waiting' && <button className="btn sm primary" disabled={busy} onClick={() => act('start')}>▶ Бастау</button>}
      {s.status === 'running' && <button className="btn sm warn" disabled={busy} onClick={() => act('pause')}>⏸ Кідірту</button>}
      {s.status === 'paused' && <button className="btn sm primary" disabled={busy} onClick={() => act('resume')}>▶ Жалғастыру</button>}
      {(s.status === 'running' || s.status === 'paused') && <button className="btn sm" disabled={busy} onClick={() => act('finish')}>■ Аяқтау</button>}
      {s.status === 'finished' && <button className="btn sm" disabled={busy} onClick={() => act('start')}>↺ Қайта ашу</button>}
      {d.stage.key !== 'quiz' && <button className={`btn sm ${s.reveal ? 'teal' : ''}`} disabled={busy} onClick={() => act(s.reveal ? 'hide' : 'reveal')}>{s.reveal ? 'Жауапты жасыру' : 'Жауапты көрсету'}</button>}
      {d.stage.key === 'quiz' && <button className="btn sm" disabled={busy} onClick={() => act('leaderboard')}>{s.showLeaderboard ? 'Рейтингті жасыру' : 'Рейтинг'}</button>}
      <button className="btn sm blue" disabled={busy || idx >= s.stageCount - 1} onClick={() => act('goto', { idx: idx + 1 })}>Келесі →</button>
      <button className="btn sm" onClick={toggleFs}>⛶ Толық экран</button>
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
  const [toast, setToast] = useState('');
  const [now, setNow] = useState(Date.now());
  const fetchedAt = useRef(Date.now());
  // Тақтаны кез келген экранға сыйдыру: 1600×900 макет пропорциямен масштабталады
  const [fit, setFit] = useState({ k: 1, x: 0, y: 0 });
  useEffect(() => {
    const onR = () => {
      const k = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
      setFit({ k, x: (window.innerWidth - 1600 * k) / 2, y: (window.innerHeight - 900 * k) / 2 });
    };
    onR(); window.addEventListener('resize', onR); window.addEventListener('orientationchange', onR);
    document.addEventListener('fullscreenchange', onR); document.addEventListener('webkitfullscreenchange', onR);
    return () => { window.removeEventListener('resize', onR); window.removeEventListener('orientationchange', onR); document.removeEventListener('fullscreenchange', onR); document.removeEventListener('webkitfullscreenchange', onR); };
  }, []);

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
    if (!r.ok) { setToast(r.data.message || 'Қате'); setTimeout(() => setToast(''), 3000); }
    load();
    return r.ok;
  }

  if (!code) return <main className="phone"><div className="card">Тақта үшін сілтеме: /board?s=КОД</div></main>;
  if (!d) return <main className="phone"><div className="wait">{err || 'Жүктелуде…'}</div></main>;
  const s = d.session; const st = d.stage;
  const remaining = s.status === 'running' ? s.timer.remainingMs - (now - fetchedAt.current) : s.timer.remainingMs;
  const Scene = SCENES[st.key] || B.Lobby;
  const showPanels = !['lobby', 'thanks'].includes(st.key);

  return (
    <main className="board2">
      <div className="s169 fit" style={{ transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.k})` }}>
        <div className="hdr">
          <div className="lg">P</div>
          <div className="tt"><small>PROGRESS · {st.idx + 1}/{s.stageCount}</small><h1>{st.title}</h1></div>
          <div className="rb">{st.key !== 'thanks' && <Robot line={st.extra?.robot} size={56} mood={['summary', 'grades'].includes(st.key) ? 'happy' : st.key === 'strategy' ? 'think' : 'calm'} />}</div>
          <div className="st">
            {showPanels && <Panels descriptor={st.descriptor} assessment={st.assessment} />}
            <span className={`status-pill ${s.status}`}>{STATUS[s.status]}</span>
            {s.minutes > 0 && <span className={`timer ${remaining < 0 ? 'over' : ''}`}>{fmtTime(remaining)}</span>}
            <span className="pill" title="Желіде / қосылғандар">👥 {d.counts.online}/{d.counts.joined}</span>
          </div>
        </div>
        <div className="prog" aria-hidden>{d.stages.map((x: any) => <i key={x.key} className={x.idx === st.idx ? 'cur' : x.idx < st.idx ? 'done' : ''} />)}</div>
        <Scene key={st.key} d={d} teacher={!!d.teacher} act={act} />
      </div>
      {d.teacher && <Controls d={d} act={act} busy={busy} k={fit.k} />}
      {toast && <div className="ctrl" style={{ bottom: 80, background: '#fff7ed' }}>{toast}</div>}
      {s.status === 'paused' && <div className="overlay" style={{ background: 'rgba(244,246,250,.55)', pointerEvents: 'none' }}><h1 style={{ fontSize: '3em' }}>⏸ Кідіріс</h1></div>}
    </main>
  );
}

export default function BoardPage() {
  return <Suspense><BoardInner /></Suspense>;
}
