'use client';
import { useEffect, useState } from 'react';

// PROGRESS AI — бело-серебристый робот (өзіміздің SVG): жыпылықтау, бас қозғалысы, жұмсақ мимика.
export function Robot({ line, size = 120, autoHideMs = 9000, mood = 'calm' }: { line?: string; size?: number; autoHideMs?: number; mood?: 'calm' | 'happy' | 'think' }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    setShow(true);
    if (!autoHideMs) return;
    const t = setTimeout(() => setShow(false), autoHideMs);
    return () => clearTimeout(t);
  }, [line, autoHideMs]);
  const mouth = mood === 'happy' ? 'M44 77 Q60 88 76 77' : mood === 'think' ? 'M48 80 Q60 78 72 81' : 'M47 78 Q60 85 73 78';
  return (
    <div className="robot-wrap">
      <button className="robot-btn" onClick={() => setShow((v) => !v)} aria-label="PROGRESS AI репликасы" title="PROGRESS AI">
        <svg className="robot" width={size} height={size * 1.15} viewBox="0 0 120 138" role="img" aria-label="PROGRESS AI робот">
          <defs>
            <linearGradient id="rb-shell" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#e6ebf2" /><stop offset="1" stopColor="#b9c3d1" />
            </linearGradient>
            <linearGradient id="rb-visor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#13284d" /><stop offset="1" stopColor="#0b1a33" />
            </linearGradient>
            <radialGradient id="rb-eye"><stop offset="0" stopColor="#bdfcff" /><stop offset=".6" stopColor="#2dd4e0" /><stop offset="1" stopColor="#0e7490" /></radialGradient>
            <filter id="rb-soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#64748b" floodOpacity=".35" /></filter>
          </defs>
          <g className="robot-body" filter="url(#rb-soft)">
            <path d="M30 112 Q60 98 90 112 L96 136 L24 136 Z" fill="url(#rb-shell)" stroke="#a9b4c4" />
            <circle cx="60" cy="121" r="5" fill="#2dd4e0" className="robot-core" />
            <rect x="52" y="96" width="16" height="10" rx="4" fill="#cfd7e2" />
          </g>
          <g className="robot-head">
            <line x1="60" y1="12" x2="60" y2="22" stroke="#9aa6b8" strokeWidth="2" />
            <circle cx="60" cy="10" r="4" fill="#2dd4e0" className="robot-antenna" />
            <rect x="18" y="20" width="84" height="80" rx="30" fill="url(#rb-shell)" stroke="#a9b4c4" filter="url(#rb-soft)" />
            <rect x="13" y="50" width="8" height="22" rx="4" fill="#cfd7e2" />
            <rect x="99" y="50" width="8" height="22" rx="4" fill="#cfd7e2" />
            <rect x="27" y="36" width="66" height="54" rx="22" fill="url(#rb-visor)" />
            <path d="M33 44 Q55 36 80 41" stroke="#ffffff" strokeOpacity=".18" strokeWidth="4" fill="none" strokeLinecap="round" />
            <g className="robot-eyes">
              <ellipse cx="47" cy="60" rx="7" ry="8" fill="url(#rb-eye)" />
              <ellipse cx="73" cy="60" rx="7" ry="8" fill="url(#rb-eye)" />
            </g>
            <path d={mouth} stroke="#5eead4" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      </button>
      {line && show && <div className="robot-bubble" role="status">{line}</div>}
    </div>
  );
}
