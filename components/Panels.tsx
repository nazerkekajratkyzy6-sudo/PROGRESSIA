'use client';
import { useState } from 'react';

// «Дескриптор» және «Бағалау» — бір-біріне тәуелсіз ашылып-жабылады, жалғастыруға кедергі емес
export function Panels({ descriptor, assessment, compact }: { descriptor: string[]; assessment: string[]; compact?: boolean }) {
  const [d, setD] = useState(false);
  const [a, setA] = useState(false);
  return (
    <div className={`panels ${compact ? 'compact' : ''}`}>
      <div className={`panel ${d ? 'open' : ''}`}>
        <button className="panel-head" aria-expanded={d} onClick={() => setD(!d)}>
          <span>Дескриптор</span><span className="chev">{d ? '−' : '+'}</span>
        </button>
        {d && <ul className="panel-body">{descriptor.map((x, i) => <li key={i}>{x}</li>)}</ul>}
      </div>
      <div className={`panel ${a ? 'open' : ''}`}>
        <button className="panel-head" aria-expanded={a} onClick={() => setA(!a)}>
          <span>Бағалау</span><span className="chev">{a ? '−' : '+'}</span>
        </button>
        {a && <ul className="panel-body">{assessment.map((x, i) => <li key={i}>{x}</li>)}</ul>}
      </div>
    </div>
  );
}
