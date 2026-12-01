'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Confirma com o servidor o que esta pessoa pode ver. Se mudou, o menu muda sem ter de voltar a entrar. */
export default function ActualizarAcessos() {
  const router = useRouter();

  useEffect(() => {
    let vivo = true;
    async function ver() {
      if (document.visibilityState !== 'visible') return;
      try {
        const r = await fetch('/api/laravel/eu', { headers: { Accept: 'application/json' }, cache: 'no-store' });
        if (!r.ok || !vivo) return; // sem rede, sessão expirada ou servidor sem esta função: fica como está
        const u = await r.json();
        if (!Array.isArray(u.permissions)) return;
        const roles: string[] = Array.isArray(u.roles) ? u.roles : [];
        const novo = JSON.stringify({
          name: u.name ?? '', role: roles[0] ?? '', roles, permissions: u.permissions,
          paginas: !!u.paginas, aprova_combustivel: !!u.aprova_combustivel,
        });
        const cru = document.cookie.split('; ').find((c) => c.startsWith('user='))?.slice(5) ?? '';
        let actual = cru;
        try { actual = decodeURIComponent(cru); } catch { /* fica o valor cru */ }
        if (actual === novo) return;
        document.cookie = `user=${encodeURIComponent(novo)}; path=/; max-age=${60 * 60 * 12}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
        router.refresh();
      } catch { /* sem rede */ }
    }
    ver();
    const t = setInterval(ver, 60000);
    document.addEventListener('visibilitychange', ver);
    return () => { vivo = false; clearInterval(t); document.removeEventListener('visibilitychange', ver); };
  }, [router]);

  return null;
}
