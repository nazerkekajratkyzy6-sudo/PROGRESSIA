import 'katex/dist/katex.min.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { BOOT_SCRIPT } from '@/lib/boot';
import { BootReady } from '@/components/BootReady';

export const metadata: Metadata = {
  title: 'PROGRESS AI — математикалық турнир',
  description: '9-сынып · Арифметикалық және геометриялық прогрессиялар',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f4f6fa' };

const LOADER_CSS = `#pg-boot-loader{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f4f6fa;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#0f1b33}
#pg-boot-loader .m{width:64px;height:64px;border-radius:18px;background:linear-gradient(135deg,#2563eb,#14b8a6);color:#fff;font-weight:900;font-size:30px;display:flex;align-items:center;justify-content:center;margin-bottom:16px;-webkit-animation:pgp 1.4s ease-in-out infinite;animation:pgp 1.4s ease-in-out infinite}
#pg-boot-loader .t{font-weight:800;letter-spacing:.14em;color:#2563eb}#pg-boot-loader .s{margin-top:6px;color:#5b6b82;font-size:15px}
@-webkit-keyframes pgp{0%,100%{-webkit-transform:scale(1)}50%{-webkit-transform:scale(.9)}}@keyframes pgp{0%,100%{transform:scale(1)}50%{transform:scale(.9)}}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kk">
      <head>
        <script id="pg-boot" dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <style id="pg-boot-css" dangerouslySetInnerHTML={{ __html: LOADER_CSS }} />
      </head>
      <body>
        <div id="pg-boot-loader" aria-live="polite"><div className="m">P</div><div className="t">PROGRESS</div><div className="s">Жүктелуде…</div></div>
        {children}
        <BootReady />
      </body>
    </html>
  );
}
