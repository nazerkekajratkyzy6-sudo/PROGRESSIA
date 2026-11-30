'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/client';

function JoinInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const [code, setCode] = useState((sp.get('s') || '').toUpperCase());
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<any>(null);

  useEffect(() => {
    if (!code || code.length < 5) return;
    // Осы құрылғы бұрын тіркелген болса — бірден ойынға
    const saved = localStorage.getItem(`progress:${code}`);
    if (saved) { router.replace(`/play/${code}`); return; }
    api(`/api/join?s=${encodeURIComponent(code)}`).then((r) => {
      if (r.ok) { setData(r.data); setMsg(''); } else { setData(null); setMsg(r.data.message || 'Қате'); }
    });
  }, [code, router]);

  async function pick(id: number) {
    setBusy(true);
    const r = await api('/api/join', { body: { s: code, rosterId: id } });
    setBusy(false);
    if (!r.ok) { setMsg(r.data.message); const g = await api(`/api/join?s=${code}`); if (g.ok) setData(g.data); return; }
    localStorage.setItem(`progress:${r.data.session}`, r.data.token);
    router.replace(`/play/${r.data.session}`);
  }

  return (
    <main className="phone">
      <div className="p-head"><span className="brand" style={{ fontSize: 20 }}>PROGRESS</span><span className="muted" style={{ fontSize: 13 }}>Сабаққа кіру</span></div>
      {!data && (
        <div className="card">
          <h2 style={{ fontSize: 18 }}>Сессия коды</h2>
          <p className="muted" style={{ marginTop: 0 }}>Кодты тақтадан қара немесе QR-кодты сканерле.</p>
          <input className="field" value={code} maxLength={5} autoCapitalize="characters" placeholder="Мысалы: K7P2Q"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
          {msg && <p className="err">{msg}</p>}
        </div>
      )}
      {data && (
        <div className="card">
          <h2 style={{ fontSize: 18 }}>Атыңды таңда</h2>
          <p className="muted" style={{ marginTop: 0 }}>Бір рет қана таңдайсың. Қате таңдасаң, мұғалімге айт.</p>
          {msg && <p className="err">{msg}</p>}
          <div className="checks">
            {data.names.map((n: any) => (
              <button key={n.id} className="btn" style={{ textAlign: 'left', justifyContent: 'space-between', display: 'flex' }}
                disabled={n.taken || busy} onClick={() => setSel(n)}>
                <span>{n.name}</span>{n.taken && <span className="chip">таңдалған</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {sel && (
        <div className="overlay" onClick={() => setSel(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <p className="muted" style={{ marginTop: 0 }}>Бұл сенсің бе?</p>
            <h2 style={{ fontSize: 22 }}>{sel.name}</h2>
            <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
              <button className="btn" onClick={() => setSel(null)}>Жоқ</button>
              <button className="btn primary" disabled={busy} onClick={() => { const id = sel.id; setSel(null); pick(id); }}>Иә, менмін</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function JoinPage() {
  return <Suspense><JoinInner /></Suspense>;
}
