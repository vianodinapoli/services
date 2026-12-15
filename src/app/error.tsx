'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Erro ao abrir uma página (quase sempre: o servidor não respondeu).
 * Não termina a sessão: um corte de rede no cais não pode desligar o operador nem prender
 * os registos que estão no tablet. Primeiro tenta a cópia guardada da página (uma navegação
 * completa passa pelo service worker); se não houver, explica e deixa tentar de novo.
 */
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const pathname = usePathname();
  const naPaginaLogin = pathname.startsWith('/login');

  useEffect(() => {
    if (naPaginaLogin) return;
    const chave = `sgo-erro:${location.pathname}${location.search}`;
    try {
      const antes = Number(sessionStorage.getItem(chave) ?? 0);
      if (Date.now() - antes > 15_000) {
        sessionStorage.setItem(chave, String(Date.now()));
        location.reload();
      }
    } catch {
      /* sem sessionStorage: fica a mensagem */
    }
  }, [naPaginaLogin]);

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 420 }}>
        <div>
          <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', opacity: 0.6 }} aria-hidden="true">
            <path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.4-2M13.7 10.3A10 10 0 0 1 19 12.5M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />
          </svg>
        </div>
        <h1 style={{ fontSize: 26, margin: '12px 0 8px' }}>Sem ligação ao servidor</h1>
        <p style={{ opacity: 0.7, marginBottom: 24 }}>
          {naPaginaLogin
            ? 'Verifique o Wi-Fi e tente novamente.'
            : 'Esta página ainda não estava guardada no tablet. O que já registou continua guardado e é enviado quando a ligação voltar.'}
        </p>
        <button
          onClick={() => (naPaginaLogin ? reset() : location.reload())}
          style={{ padding: '16px 32px', fontSize: 20, borderRadius: 12, border: 0, background: '#16a34a', color: '#fff' }}
        >
          Tentar de novo
        </button>
        {!naPaginaLogin && (
          <p style={{ marginTop: 20 }}>
            <a href="/operacoes" style={{ color: '#334155', fontWeight: 600 }}>Ir para as operações</a>
            <span style={{ opacity: 0.4 }}> · </span>
            <a href="/api/laravel/auth/limpar" style={{ color: '#64748b' }}>Entrar de novo</a>
          </p>
        )}
      </div>
    </div>
  );
}
