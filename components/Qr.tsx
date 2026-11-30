'use client';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

// QR нақты ашылған доменнен жасалады (деплойдан кейін — Vercel мекенжайы)
export function Qr({ path, size = 220 }: { path: string; size?: number }) {
  const [src, setSrc] = useState('');
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = `${window.location.origin}${path}`;
    setUrl(u);
    QRCode.toDataURL(u, { width: size * 2, margin: 1, color: { dark: '#0f2a5c', light: '#ffffff' } }).then(setSrc);
  }, [path, size]);
  return (
    <div className="qr">
      {src ? <img src={src} width={size} height={size} alt="Қосылу QR-коды" /> : <div style={{ width: size, height: size }} />}
      <div className="qr-url">{url.replace(/^https?:\/\//, '')}</div>
    </div>
  );
}
