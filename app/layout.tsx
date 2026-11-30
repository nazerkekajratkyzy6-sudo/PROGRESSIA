import 'katex/dist/katex.min.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'PROGRESS AI — математикалық турнир',
  description: '9-сынып · Арифметикалық және геометриялық прогрессиялар',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f4f6fa' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kk">
      <body>{children}</body>
    </html>
  );
}
