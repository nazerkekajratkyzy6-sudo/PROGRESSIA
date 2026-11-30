'use client';
import { initials, shortName } from '@/lib/client';

const BLUE = '#2563eb', TEAL = '#14b8a6';

function Bg({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={`${id}-grid`} width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M40 0H0V40" fill="none" stroke="#dfe6f0" strokeWidth="1" />
      </pattern>
      <linearGradient id={`${id}-A`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#1d4ed8" /></linearGradient>
      <linearGradient id={`${id}-B`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5eead4" /><stop offset="1" stopColor="#0d9488" /></linearGradient>
      <linearGradient id={`${id}-silver`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#cfd8e3" /></linearGradient>
      <filter id={`${id}-sh`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#64748b" floodOpacity=".25" /></filter>
    </defs>
  );
}

// ---------------- Math Arena: прогрессия мұнаралары ----------------
export function ArenaScene({ teams, per, total, running }: { teams: any[]; per: any[]; total: number; running?: boolean }) {
  const W = 1600, H = 700;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Math Arena ойын әлемі">
      <Bg id="ar" />
      <rect width={W} height={H} fill="url(#ar-grid)" opacity=".7" />
      <text x={W / 2} y={46} textAnchor="middle" fontSize="26" fontWeight="800" fill="#0f1b33" letterSpacing="6">PROGRESS ARENA</text>
      <line x1={W / 2} y1={70} x2={W / 2} y2={H - 30} stroke="#cbd5e1" strokeDasharray="6 10" />
      {teams.slice(0, 2).map((t, ti) => {
        const x0 = ti === 0 ? 70 : W / 2 + 70; const color = t.key === 'A' ? BLUE : TEAL; const grad = `url(#ar-${t.key})`;
        const members = t.members.slice(0, 7);
        const solvedSum = members.reduce((s: number, m: any) => s + (per.find((p) => p.id === m.id)?.solved || 0), 0);
        const pct = members.length && total ? solvedSum / (members.length * total) : 0;
        const finished = members.filter((m: any) => (per.find((p) => p.id === m.id)?.answered || 0) === total).length;
        const colW = (W / 2 - 140) / Math.max(members.length, 5);
        const baseY = H - 70, blockH = 92;
        const r = 46, C = 2 * Math.PI * r;
        return (
          <g key={t.id}>
            <text x={x0} y={104} fontSize="30" fontWeight="800" fill={color} letterSpacing="3">{t.name}</text>
            <text x={x0} y={136} fontSize="19" fill="#5b6b82" fontWeight="600">Аяқтағандар: {finished}/{members.length}</text>
            <g transform={`translate(${x0 + W / 2 - 230}, 112)`}>
              <circle r={r} fill="#fff" stroke="#e2e8f0" strokeWidth="12" />
              <circle r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${C * pct} ${C}`} transform="rotate(-90)" style={{ transition: 'stroke-dasharray .8s ease' }} />
              <text y="9" textAnchor="middle" fontSize="26" fontWeight="800" fill="#0f1b33">{Math.round(pct * 100)}%</text>
              <text x={-r - 18} y="6" textAnchor="end" fontSize="16" fill="#5b6b82" fontWeight="700">энергия</text>
            </g>
            {members.map((m: any, mi: number) => {
              const p = per.find((x) => x.id === m.id) || { solved: 0, answered: 0 };
              const pending = running && (p.answered || 0) < total;
              const cx = x0 + mi * colW + colW / 2; const w = Math.min(96, colW - 18);
              return (
                <g key={m.id}>
                  <rect x={cx - w / 2 - 6} y={baseY} width={w + 12} height={14} rx={6} fill="#cbd5e1" />
                  {Array.from({ length: total }).map((_, k) => {
                    const on = k < p.solved; const y = baseY - (k + 1) * blockH;
                    return (
                      <g key={k}>
                        <rect x={cx - w / 2} y={y} width={w} height={blockH - 6} rx={10}
                          fill={on ? grad : '#f1f5f9'} stroke={on ? color : '#e2e8f0'} strokeWidth="2" className={on ? 'pop' : ''} filter={on ? 'url(#ar-sh)' : undefined} />
                        <text x={cx} y={y + 52} textAnchor="middle" fontSize="20" fontWeight="800" fill={on ? '#fff' : '#cbd5e1'}>{`a${['₁', '₂', '₃', '₄', '₅', '₆'][k] || ''}`}</text>
                      </g>
                    );
                  })}
                  <g className="move" style={{ transform: `translate(${cx}px, ${baseY - p.solved * blockH - 40}px)` }}>
                    <circle r="30" fill="url(#ar-silver)" stroke={color} strokeWidth="4" filter="url(#ar-sh)" />
                    <text y="8" textAnchor="middle" fontSize="20" fontWeight="800" fill={color}>{initials(m.name)}</text>
                    {p.solved === total && total > 0 && <circle r="38" fill="none" stroke={color} strokeWidth="3" className="glow" />}
                    {pending && <circle r="37" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="7 6" className="glow" />}
                  </g>
                  <text x={cx} y={H - 24} textAnchor="middle" fontSize="16" fontWeight="600" fill="#334155">{shortName(m.name)}</text>
                  <text x={cx} y={H - 4} textAnchor="middle" fontSize="15" fontWeight="800" fill={pending ? '#b45309' : '#0f9d58'}>{p.answered || 0}/{total}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

// ---------------- Math Strategy: қала құрылысы ----------------
export function CityScene({ city, teams }: { city: any[]; teams: any[] }) {
  const W = 1600, H = 700;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Прогрессия қаласы">
      <Bg id="ct" />
      <rect width={W} height={H} fill="#f6f9fc" />
      <rect x={W / 2 - 70} y={0} width={140} height={H} fill="#cfe9f7" />
      <path d={`M${W / 2 - 70} 0 Q${W / 2 - 40} ${H / 2} ${W / 2 - 70} ${H}`} fill="none" stroke="#a5d8f0" strokeWidth="4" />
      <path d={`M${W / 2 + 70} 0 Q${W / 2 + 40} ${H / 2} ${W / 2 + 70} ${H}`} fill="none" stroke="#a5d8f0" strokeWidth="4" />
      {city.map((z, zi) => {
        const t = teams.find((x) => x.key === z.key); const left = zi === 0;
        const x0 = left ? 40 : W / 2 + 90; const zw = W / 2 - 130; const color = z.key === 'A' ? BLUE : TEAL;
        const road = z.parts.find((p: any) => p.build === 'road'); const bld = z.parts.find((p: any) => p.build === 'buildings');
        const groundY = 560; const a1 = z.key === 'A' ? 5 : 7;
        return (
          <g key={z.key}>
            <text x={x0} y={50} fontSize="28" fontWeight="800" fill={color} letterSpacing="2">{t?.name || z.key}</text>
            <rect x={x0} y={groundY} width={zw} height={70} rx={18} fill="#e7eef6" stroke="#d3deea" />
            {road?.built ? (
              <g>
                <path d={`M${x0 + 20} ${groundY + 35} H${x0 + zw - 20}`} stroke="#475569" strokeWidth="26" strokeLinecap="round" className="draw" />
                <path d={`M${x0 + 30} ${groundY + 35} H${x0 + zw - 30}`} stroke="#fff" strokeWidth="3" strokeDasharray="18 16" className="draw" />
              </g>
            ) : <text x={x0 + zw / 2} y={groundY + 44} textAnchor="middle" fontSize="20" fill="#94a3b8" fontWeight="700">жол салынбаған · a₁₄ күтілуде</text>}
            {Array.from({ length: 14 }).map((_, k) => {
              const n = a1 + 3 * k; const h = 40 + n * 6.2; const bw = zw / 14 - 8; const bx = x0 + 6 + k * (zw / 14);
              return bld?.built ? (
                <g key={k} className="grow" style={{ animationDelay: `${k * 70}ms` }}>
                  <rect x={bx} y={groundY - h} width={bw} height={h} rx={5} fill={`url(#ct-${z.key})`} opacity={0.75 + (k / 14) * 0.25} filter="url(#ct-sh)" />
                  {Array.from({ length: Math.floor(h / 26) }).map((__, w) => <rect key={w} x={bx + bw / 2 - 5} y={groundY - h + 10 + w * 26} width={10} height={12} rx={2} fill="#ffffff" opacity=".65" />)}
                  <text x={bx + bw / 2} y={groundY - h - 8} textAnchor="middle" fontSize="13" fontWeight="700" fill="#334155">{n}</text>
                </g>
              ) : (
                <rect key={k} x={bx} y={groundY - 30} width={bw} height={30} rx={5} fill="none" stroke="#cbd5e1" strokeDasharray="5 5" />
              );
            })}
            {z.explanationOk && (
              <g className="pop">
                <path d={left ? `M${W / 2 - 90} ${groundY + 20} Q${W / 2 - 30} ${groundY - 60} ${W / 2} ${groundY - 40}` : `M${W / 2 + 90} ${groundY + 20} Q${W / 2 + 30} ${groundY - 60} ${W / 2} ${groundY - 40}`}
                  fill="none" stroke={color} strokeWidth="14" strokeLinecap="round" />
              </g>
            )}
            <g transform={`translate(${x0}, 82)`} fontSize="18" fontWeight="700">
              <text fill={road?.built ? '#0f9d58' : '#64748b'}>{road?.built ? '✓' : '○'} Жол: a₁₄ {road?.attempts ? `(${road.attempts} әрекет)` : ''}</text>
              <text y="28" fill={bld?.built ? '#0f9d58' : '#64748b'}>{bld?.built ? '✓' : '○'} Үйлер: S₁₄ {bld?.attempts ? `(${bld.attempts} әрекет)` : ''}</text>
              <text y="56" fill={z.explanationOk ? '#0f9d58' : '#64748b'}>{z.explanationOk ? '✓' : '○'} Көпір: тақтадағы түсіндірме</text>
              {t?.representative && <text y="84" fill="#5b6b82" fontWeight="600">Өкіл: {t.representative}</text>}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

// ---------------- Өмірлік жағдаят: мектептің жасыл аймағы ----------------
export function GardenScene({ rows, planted, reveal, price, budget }: { rows: number[]; planted: number; reveal: boolean; price: number; budget: number }) {
  const W = 1600, H = 700; const total = rows.reduce((a, b) => a + b, 0);
  let left = Math.max(0, Math.min(total, planted));
  const spent = (reveal ? total : Math.min(total, planted)) * price;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Мектептің жасыл аймағы">
      <Bg id="gd" />
      <rect width={W} height={H} fill="#f5fbf7" />
      <rect x="60" y="40" width="1080" height="600" rx="28" fill="#e3f4e8" stroke="#c6e7d0" />
      <text x="90" y="84" fontSize="24" fontWeight="800" fill="#166534">Мектеп ауласы</text>
      {rows.map((n, ri) => {
        const y = 140 + ri * 82; const gA = ri < 4;
        const here = Math.min(n, left); left -= here;
        return (
          <g key={ri}>
            {reveal && <rect x="80" y={y - 34} width="1040" height="66" rx="14" fill={gA ? '#dbeafe' : '#ccfbf1'} opacity=".8" />}
            <text x="92" y={y + 8} fontSize="18" fontWeight="700" fill="#14532d">{ri + 1}-қатар</text>
            {Array.from({ length: n }).map((_, k) => {
              const x = 210 + k * 66; const on = k < here || reveal;
              return on ? (
                <g key={k} className="grow" style={{ animationDelay: `${k * 40}ms` }}>
                  <rect x={x - 4} y={y + 2} width="8" height="22" rx="3" fill="#92400e" />
                  <circle cx={x} cy={y - 8} r="20" fill="#22c55e" /><circle cx={x - 8} cy={y - 14} r="9" fill="#4ade80" opacity=".9" />
                </g>
              ) : <circle key={k} cx={x} cy={y + 10} r="6" fill="#bbd9c4" />;
            })}
            <text x="1100" y={y + 8} textAnchor="end" fontSize="20" fontWeight="800" fill="#14532d">{reveal ? n : ''}</text>
          </g>
        );
      })}
      <g transform="translate(1180, 70)">
        <text fontSize="24" fontWeight="800" fill="#0f1b33">Бюджет</text>
        <rect y="20" width="360" height="30" rx="15" fill="#e2e8f0" />
        <rect y="20" width={Math.min(360, (360 * spent) / budget)} height="30" rx="15" fill={spent > budget ? '#f08a5d' : '#14b8a6'} style={{ transition: 'width .8s' }} />
        <text y="84" fontSize="20" fontWeight="700" fill="#334155">{spent.toLocaleString('ru-RU')} / {budget.toLocaleString('ru-RU')} ₸</text>
        <text y="130" fontSize="20" fontWeight="700" fill="#334155">Отырғызылды: {reveal ? total : Math.min(total, planted)}</text>
        {reveal && (
          <g className="pop">
            <text y="190" fontSize="22" fontWeight="800" fill="#1d4ed8">1-топ: 1–4 қатар = 24</text>
            <text y="226" fontSize="22" fontWeight="800" fill="#0f766e">2-топ: 5–6 қатар = 24</text>
            <text y="272" fontSize="20" fontWeight="700" fill="#0f9d58">Қалдық: {(budget - total * price).toLocaleString('ru-RU')} ₸</text>
            <text y="318" fontSize="18" fontWeight="600" fill="#5b6b82">Үлес тең → жауапкершілік тең</text>
          </g>
        )}
        {!reveal && <text y="190" fontSize="17" fontWeight="600" fill="#5b6b82">Әр дұрыс жауап — жаңа көшет</text>}
      </g>
    </svg>
  );
}
