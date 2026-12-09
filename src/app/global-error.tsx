'use client';

import { useEffect } from 'react';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    const id = setInterval(() => reset(), 10000);
    return () => clearInterval(id);
  }, [reset]);

  return (
    <html lang="pt">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
          <div>
            <div><svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', opacity: 0.6 }} aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 20 0 M5 12.5a10 10 0 0 1 14 0 M8.5 16a5 5 0 0 1 7 0 M12 20h.01" /></svg></div>
            <h1 style={{ fontSize: 26, margin: '12px 0 8px' }}>Sem ligação ao servidor</h1>
            <p style={{ opacity: 0.7, marginBottom: 24, maxWidth: 420 }}>
              Não foi possível contactar o sistema. Verifique o Wi-Fi e tente novamente.
            </p>
            <button
              onClick={() => reset()}
              style={{ padding: '16px 32px', fontSize: 20, borderRadius: 12, border: 0, background: '#16a34a', color: '#fff' }}
            >
              Tentar de novo
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}