'use client';
import { useEffect } from 'react';

// Қосымша іске қосылғанын белгілейді: жүктеу экранын жасырады, диагностиканы өшіреді.
export function BootReady() {
  useEffect(() => {
    (window as any).__PROGRESS_READY = true;
    const l = document.getElementById('pg-boot-loader'); if (l) l.style.display = 'none';
    const g = document.getElementById('pg-diag'); if (g) g.parentNode?.removeChild(g);
  }, []);
  return null;
}
