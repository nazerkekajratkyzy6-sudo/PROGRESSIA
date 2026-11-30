'use client';
import { useState } from 'react';
import { initials, shortName } from '@/lib/client';

const BLUE = '#2563eb', TEAL = '#14b8a6';

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2f7ff" /><stop offset="1" stopColor="#e6eef9" /></linearGradient>
      <linearGradient id={`${id}-A`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#1d4ed8" /></linearGradient>
      <linearGradient id={`${id}-B`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5eead4" /><stop offset="1" stopColor="#0d9488" /></linearGradient>
      <linearGradient id={`${id}-silver`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c8d2df" /></linearGradient>
      <linearGradient id={`${id}-trailA`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#93c5fd" stopOpacity="0" /><stop offset="1" stopColor="#3b82f6" stopOpacity=".55" /></linearGradient>
      <linearGradient id={`${id}-trailB`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#99f6e4" stopOpacity="0" /><stop offset="1" stopColor="#14b8a6" stopOpacity=".55" /></linearGradient>
      <pattern id={`${id}-check`} width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#0f1b33" /><rect x="8" y="8" width="8" height="8" fill="#0f1b33" /><rect x="8" width="8" height="8" fill="#fff" /><rect y="8" width="8" height="8" fill="#fff" /></pattern>
      <filter id={`${id}-sh`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#475569" floodOpacity=".28" /></filter>
    </defs>
  );
}

// ---------------- Math Arena: прогрессия жарысы ----------------
function Car({ team, id }: { team: string; id: string }) {
  const g = `url(#${id}-${team})`;
  return (
    <g>
      <path d="M-58 6 Q-60 -10 -40 -14 L-16 -16 Q-4 -30 18 -28 L34 -16 Q56 -12 58 2 L58 10 Q58 16 50 16 L-52 16 Q-58 16 -58 6 Z" fill={g} stroke="#ffffff" strokeWidth="2" />
      <path d="M-12 -15 Q-2 -26 16 -24 L28 -15 Z" fill="#e0f2fe" opacity=".9" />
      <rect x="40" y="-6" width="14" height="6" rx="3" fill="#fde68a" />
      <g className="wheel"><circle cx="-34" cy="16" r="11" fill="#1e293b" /><circle cx="-34" cy="16" r="4" fill="#cbd5e1" /><rect x="-35" y="6" width="2" height="20" fill="#475569" /></g>
      <g className="wheel"><circle cx="34" cy="16" r="11" fill="#1e293b" /><circle cx="34" cy="16" r="4" fill="#cbd5e1" /><rect x="33" y="6" width="2" height="20" fill="#475569" /></g>
    </g>
  );
}

export function RaceScene({ teams, per, total, running }: { teams: any[]; per: any[]; total: number; running?: boolean }) {
  const W = 1600, H = 760; const id = 'rc';
  const lanes: { m: any; team: any }[] = [];
  for (const t of teams.slice(0, 2)) for (const m of t.members.slice(0, 7)) lanes.push({ m, team: t });
  const n = Math.max(lanes.length, 1);
  const top = 92, laneH = Math.min(62, (H - top - 20) / n);
  const x0 = 250, x1 = W - 120;
  const xs = Array.from({ length: total + 1 }, (_, k) => x0 + ((x1 - x0) * k) / total);
  const teamPct = (t: any) => { const mm = t.members; if (!mm.length || !total) return 0; return mm.reduce((s: number, m: any) => s + (per.find((p) => p.id === m.id)?.solved || 0), 0) / (mm.length * total); };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Прогрессия жарысы">
      <Defs id={id} />
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <path d="M0 70 Q200 30 400 60 T800 55 T1200 50 T1600 60 L1600 0 L0 0 Z" fill="#e8f0fb" />
      {teams.slice(0, 2).map((t, i) => {
        const pct = teamPct(t); const c = t.key === 'A' ? BLUE : TEAL; const bx = i === 0 ? 40 : W / 2 + 20;
        return (
          <g key={t.id} transform={`translate(${bx}, 22)`}>
            <text x="0" y="22" fontSize="24" fontWeight="900" fill={c} letterSpacing="2">{t.name}</text>
            <rect x="200" y="6" width={W / 2 - 340} height="20" rx="10" fill="#dbe4f0" />
            <rect x="200" y="6" width={(W / 2 - 340) * pct} height="20" rx="10" fill={`url(#${id}-${t.key})`} style={{ transition: 'width 1s' }} />
            <text x={W / 2 - 128} y="23" fontSize="20" fontWeight="900" fill="#0f1b33">{Math.round(pct * 100)}%</text>
          </g>
        );
      })}
      <rect x="20" y={top - 8} width={W - 40} height={laneH * n + 16} rx="22" fill="#5b6474" />
      <rect x="20" y={top - 8} width={W - 40} height={laneH * n + 16} rx="22" fill="none" stroke="#e2e8f0" strokeWidth="4" />
      {xs.map((x, k) => (
        <g key={k}>
          <line x1={x} y1={top - 6} x2={x} y2={top + laneH * n + 6} stroke={k === total ? 'none' : '#cbd5e1'} strokeWidth="2" strokeDasharray="4 8" opacity=".7" />
          {k > 0 && k < total && <text x={x} y={top + laneH * n + 32} textAnchor="middle" fontSize="18" fontWeight="800" fill="#334155">{k}-есеп</text>}
        </g>
      ))}
      <rect x={x1 - 6} y={top - 6} width="26" height={laneH * n + 12} fill={`url(#${id}-check)`} />
      <text x={x1 + 7} y={top + laneH * n + 32} textAnchor="middle" fontSize="18" fontWeight="900" fill="#0f1b33">МӘРЕ</text>
      <text x={x0} y={top + laneH * n + 32} textAnchor="middle" fontSize="18" fontWeight="800" fill="#334155">СТАРТ</text>
      {lanes.map(({ m, team }, i) => {
        const p = per.find((x) => x.id === m.id) || { solved: 0, answered: 0 };
        const y = top + i * laneH + laneH / 2; const c = team.key === 'A' ? BLUE : TEAL;
        const cx = xs[Math.min(p.solved, total)] - (p.solved === 0 ? 0 : 30);
        const pending = running && (p.answered || 0) < total;
        const s = Math.min(1, laneH / 62) * 0.72;
        return (
          <g key={m.id}>
            {i > 0 && <line x1="30" x2={W - 30} y1={top + i * laneH} y2={top + i * laneH} stroke="#e2e8f0" strokeWidth="2" strokeDasharray="30 30" className={running ? 'lanefx' : ''} opacity=".6" />}
            <rect x="34" y={y - laneH / 2 + 6} width="196" height={laneH - 12} rx="12" fill="#fff" opacity=".95" />
            <circle cx="58" cy={y} r={Math.min(16, laneH / 2 - 9)} fill={c} />
            <text x="58" y={y + 5} textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff">{initials(m.name)}</text>
            <text x="82" y={y + 6} fontSize="17" fontWeight="700" fill="#0f1b33">{shortName(m.name)}</text>
            <text x="222" y={y + 6} textAnchor="end" fontSize="15" fontWeight="900" fill={pending ? '#b45309' : '#0f9d58'}>{p.answered || 0}/{total}</text>
            <rect className="trail" x={x0 - 40} y={y - 8} width={Math.max(0, cx - x0 + 10)} height="16" rx="8" fill={`url(#${id}-trail${team.key})`} />
            <g className="car" style={{ transform: `translate(${cx}px, ${y - 2}px) scale(${s})` }} filter={`url(#${id}-sh)`}>
              <Car team={team.key} id={id} />
              {p.solved >= total && total > 0 && <g transform="translate(0,-48)"><path d="M-2 0 V-34" stroke="#0f1b33" strokeWidth="3" /><path d="M0 -34 L28 -26 L0 -18 Z" fill="#f59e0b" /></g>}
            </g>
          </g>
        );
      })}
      {!lanes.length && <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="28" fill="#fff" fontWeight="800">Командалар бөлінгеннен кейін жарыс басталады</text>}
    </svg>
  );
}

// ---------------- Math Strategy: қала құрылысы ----------------
export function CityScene({ city, teams }: { city: any[]; teams: any[] }) {
  const W = 1600, H = 720; const id = 'ct';
  const allOk = city.length === 2 && city.every((z) => z.explanationOk);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Прогрессия қаласы">
      <Defs id={id} />
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <circle cx="1460" cy="90" r="46" fill="#fde68a" opacity=".8" />
      <path d="M0 470 Q300 400 600 450 T1200 440 T1600 460 L1600 720 L0 720 Z" fill="#e3f1e8" />
      <rect x={W / 2 - 80} y="380" width="160" height={H - 380} fill="#bfe3f5" />
      <g className="wave">{Array.from({ length: 12 }).map((_, k) => <path key={k} d={`M${W / 2 - 80 + k * 40} ${420 + (k % 3) * 70} q10 -8 20 0 t20 0`} stroke="#8ccbe8" strokeWidth="3" fill="none" />)}</g>
      {city.map((z, zi) => {
        const t = teams.find((x) => x.key === z.key); const left = zi === 0;
        const x0 = left ? 40 : W / 2 + 110; const zw = W / 2 - 150; const c = z.key === 'A' ? BLUE : TEAL;
        const road = z.parts.find((p: any) => p.build === 'road'); const bld = z.parts.find((p: any) => p.build === 'buildings');
        const gy = 600; const a1 = z.key === 'A' ? 5 : 7;
        return (
          <g key={z.key}>
            <rect x={x0 - 10} y="20" width="330" height="120" rx="16" fill="#fff" opacity=".92" />
            <text x={x0 + 6} y="54" fontSize="26" fontWeight="900" fill={c} letterSpacing="2">{t?.name || z.key}</text>
            <g fontSize="18" fontWeight="800" transform={`translate(${x0 + 6}, 84)`}>
              <text fill={road?.built ? '#0f9d58' : '#64748b'}>{road?.built ? '✓' : '○'} Жол — a₁₄{road?.attempts ? `  ·  ${road.attempts} әрекет` : ''}</text>
              <text y="26" fill={bld?.built ? '#0f9d58' : '#64748b'}>{bld?.built ? '✓' : '○'} Үйлер — S₁₄{bld?.attempts ? `  ·  ${bld.attempts} әрекет` : ''}</text>
              <text y="52" fill={z.explanationOk ? '#0f9d58' : '#64748b'}>{z.explanationOk ? '✓' : '○'} Көпір — тақтадағы түсіндірме</text>
            </g>
            <rect x={x0} y={gy} width={zw} height="64" rx="16" fill="#d7e3ee" />
            {road?.built ? (
              <g><path d={`M${x0 + 16} ${gy + 32} H${x0 + zw - 16}`} stroke="#475569" strokeWidth="30" strokeLinecap="round" className="draw" />
                <path d={`M${x0 + 26} ${gy + 32} H${x0 + zw - 26}`} stroke="#fff" strokeWidth="3" strokeDasharray="18 16" className="draw" /></g>
            ) : <text x={x0 + zw / 2} y={gy + 40} textAnchor="middle" fontSize="19" fill="#64748b" fontWeight="800">жол салынбаған — a₁₄ күтілуде</text>}
            {!bld?.built && (
              <g transform={`translate(${x0 + zw / 2 - 40}, ${gy - 250})`}>
                <rect x="0" y="0" width="10" height="250" fill="#f59e0b" />
                <g className="crane"><rect x="0" y="0" width="230" height="10" fill="#f59e0b" /><line x1="200" y1="10" x2="200" y2="90" stroke="#475569" strokeWidth="2" /><rect x="186" y="90" width="28" height="20" fill="#94a3b8" /></g>
              </g>
            )}
            {Array.from({ length: 14 }).map((_, k) => {
              const n = a1 + 3 * k; const h = 30 + n * 6.4; const bw = zw / 14 - 8; const bx = x0 + 6 + k * (zw / 14);
              return bld?.built ? (
                <g key={k} className="grow" style={{ animationDelay: `${k * 70}ms` }}>
                  <rect x={bx} y={gy - h} width={bw} height={h} rx="5" fill={`url(#${id}-${z.key})`} opacity={0.7 + (k / 14) * 0.3} filter={`url(#${id}-sh)`} />
                  {Array.from({ length: Math.floor(h / 24) }).map((__, w) => <rect key={w} x={bx + bw / 2 - 5} y={gy - h + 10 + w * 24} width="10" height="11" rx="2" fill="#fff" opacity=".7" />)}
                  <text x={bx + bw / 2} y={gy - h - 8} textAnchor="middle" fontSize="14" fontWeight="800" fill="#334155">{n}</text>
                </g>
              ) : <rect key={k} x={bx} y={gy - 24} width={bw} height="24" rx="5" fill="none" stroke="#b8c6d8" strokeDasharray="5 5" />;
            })}
            {z.explanationOk && <path className="pop" d={left ? `M${W / 2 - 110} ${gy + 10} Q${W / 2 - 50} ${gy - 60} ${W / 2} ${gy - 46}` : `M${W / 2 + 110} ${gy + 10} Q${W / 2 + 50} ${gy - 60} ${W / 2} ${gy - 46}`} fill="none" stroke={c} strokeWidth="16" strokeLinecap="round" />}
          </g>
        );
      })}
      {allOk && <text x={W / 2} y="520" textAnchor="middle" fontSize="24" fontWeight="900" fill="#0f9d58" className="pop">Көпір қосылды!</text>}
    </svg>
  );
}

// ---------------- Өмірлік жағдаят: интерактивті модель ----------------
export function GardenBoard({ story, planted, reveal, step, split, onToggleRow }: { story: any; planted: number; reveal: boolean; step: number; split: number[]; onToggleRow: (i: number) => void }) {
  const W = 1200, H = 640; const rows: number[] = story.rows; const id = 'gd';
  const total = rows.reduce((a, b) => a + b, 0);
  const known = reveal || step >= 1 ? rows.length : 3; // алдымен 3 қатар белгілі
  let left = Math.max(0, Math.min(total, planted));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Мектеп ауласы">
      <Defs id={id} />
      <rect width={W} height={H} fill="#f3fbf6" />
      <rect x="20" y="20" width={W - 40} height={H - 40} rx="26" fill="#e1f3e7" stroke="#c4e6cf" />
      <path d="M40 60 H300" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" />
      <text x="50" y="100" fontSize="22" fontWeight="900" fill="#166534">Мектеп ауласы · 6 қатар</text>
      {rows.map((n, ri) => {
        const y = 150 + ri * 78; const shown = ri < known; const here = Math.min(n, left); left -= here;
        const g = split[ri]; const fill = g === 1 ? '#dbeafe' : g === 2 ? '#ccfbf1' : 'transparent';
        return (
          <g key={ri} style={{ cursor: step >= 3 ? 'pointer' : 'default' }} onClick={() => step >= 3 && onToggleRow(ri)}>
            <rect x="40" y={y - 34} width={W - 80} height="66" rx="14" fill={fill} stroke={step >= 3 ? '#a7d7b8' : 'none'} strokeDasharray="6 6" />
            <text x="60" y={y + 8} fontSize="18" fontWeight="800" fill="#14532d">{ri + 1}-қатар</text>
            {shown ? Array.from({ length: n }).map((_, k) => {
              const x = 175 + k * 62; const on = k < here || step >= 2 || reveal;
              return on ? (
                <g key={k} className="grow" style={{ animationDelay: `${k * 35}ms` }}>
                  <rect x={x - 4} y={y + 2} width="8" height="22" rx="3" fill="#92400e" />
                  <circle cx={x} cy={y - 8} r="20" fill="#22c55e" /><circle cx={x - 8} cy={y - 14} r="9" fill="#4ade80" />
                </g>
              ) : <circle key={k} cx={x} cy={y + 10} r="7" fill="#a9d4b6" />;
            }) : <text x="175" y={y + 10} fontSize="24" fontWeight="900" fill="#64748b">? көшет</text>}
            <text x={W - 60} y={y + 9} textAnchor="end" fontSize="22" fontWeight="900" fill="#14532d">{shown ? n : '?'}</text>
            {g ? <text x={W - 110} y={y + 9} textAnchor="end" fontSize="16" fontWeight="900" fill={g === 1 ? '#1d4ed8' : '#0f766e'}>{g}-топ</text> : null}
          </g>
        );
      })}
    </svg>
  );
}

export function useSplit(n: number) {
  const [split, setSplit] = useState<number[]>(() => Array(n).fill(0));
  const toggle = (i: number) => setSplit((s) => s.map((v, k) => (k === i ? (v + 1) % 3 : v)));
  const reset = () => setSplit(Array(n).fill(0));
  return { split, toggle, reset, setSplit };
}

export function splitSums(rows: number[], split: number[]) {
  return [1, 2].map((g) => rows.reduce((s, r, i) => s + (split[i] === g ? r : 0), 0));
}
