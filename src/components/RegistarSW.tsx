'use client';

import { useEffect } from 'react';

export default function RegistarSW() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    // Em desenvolvimento não regista (a cache de ficheiros estragaria o hot reload)
    // e remove qualquer service worker que tenha ficado de testes anteriores.
    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
      if ('caches' in window) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
      return;
    }

    navigator.serviceWorker.register('/sw.js').catch(() => {});

    // Navegadores em que o service worker não pode mudar a página sozinho (notificação tocada)
    const aoAbrir = (e: MessageEvent) => {
      if (e.data?.tipo === 'abrir' && typeof e.data.url === 'string' && e.data.url.startsWith(location.origin + '/')) location.assign(e.data.url);
    };
    navigator.serviceWorker.addEventListener('message', aoAbrir);
    return () => navigator.serviceWorker.removeEventListener('message', aoAbrir);
  }, []);
  return null;
}