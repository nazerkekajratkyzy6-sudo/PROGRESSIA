import Link from 'next/link';

export default function Home() {
  return (
    <main className="phone" style={{ paddingTop: 40 }}>
      <div className="card" style={{ textAlign: 'center' }}>
        <div className="brand" style={{ fontSize: 30 }}>PROGRESS</div>
        <p className="muted" style={{ marginTop: 4 }}>математикалық турнир · 9-сынып</p>
        <h2 style={{ fontSize: 20 }}>Арифметикалық және геометриялық прогрессиялар</h2>
        <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
          <Link className="btn primary" href="/join">Оқушы: сабаққа кіру</Link>
          <Link className="btn" href="/teacher">Мұғалім</Link>
        </div>
      </div>
    </main>
  );
}
