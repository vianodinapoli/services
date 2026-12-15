'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/* ── Guardar páginas no tablet para abrirem sem rede ── */

const CHAVE = 'sgo-guardadas';
const NUNCA = ['/login', '/sem-acesso'];

/**
 * Pede ao service worker para guardar estas páginas (com os ficheiros de que precisam).
 * Só com rede, e cada página no máximo uma vez a cada `minutos`, para não pesar no servidor.
 */
export function guardarParaOffline(urls: string[], minutos = 10) {
  try {
    if (!navigator.onLine) return;
    const sw = navigator.serviceWorker?.controller;
    if (!sw) return;
    const mapa: Record<string, number> = JSON.parse(sessionStorage.getItem(CHAVE) ?? '{}');
    const agora = Date.now();
    const novas = urls.filter((u) => !NUNCA.some((n) => u.startsWith(n)) && !(mapa[u] > agora - minutos * 60_000));
    if (!novas.length) return;
    for (const u of novas) mapa[u] = agora;
    sessionStorage.setItem(CHAVE, JSON.stringify(mapa));
    sw.postMessage({ tipo: 'cachear', urls: novas });
  } catch {
    /* sem service worker ou sem armazenamento: continua só com rede */
  }
}

/** Guarda a página que se está a ver (também as abertas pelo menu, que não passam pelo service worker). */
export function GuardarPaginaActual() {
  const pathname = usePathname();
  useEffect(() => {
    const t = setTimeout(() => guardarParaOffline([location.pathname + location.search], 5), 2500);
    return () => clearTimeout(t);
  }, [pathname]);
  return null;
}

/** Guarda logo uma lista de páginas (ex.: as operações em curso e o formulário de novo camião). */
export function GuardarPaginas({ urls }: { urls: string[] }) {
  const chave = urls.join('|');
  useEffect(() => {
    const t = setTimeout(() => guardarParaOffline(chave.split('|'), 10), 1500);
    return () => clearTimeout(t);
  }, [chave]);
  return null;
}

/* ── Faixa «Sem rede» ── */

function horaDaCopia(data: string): string {
  const d = new Date(data);
  if (Number.isNaN(d.getTime())) return '';
  const fuso = { timeZone: 'Africa/Maputo' } as const;
  const hoje = new Date().toLocaleDateString('pt-PT', fuso) === d.toLocaleDateString('pt-PT', fuso);
  const hora = d.toLocaleTimeString('pt-PT', { ...fuso, hour: '2-digit', minute: '2-digit' });
  return hoje ? hora : `${d.toLocaleDateString('pt-PT', { ...fuso, day: '2-digit', month: '2-digit' })} ${hora}`;
}

export function FaixaSemRede() {
  const [rede, setRede] = useState(true);
  const [copia, setCopia] = useState<string | null>(null);

  useEffect(() => {
    setRede(navigator.onLine);
    const mudou = () => setRede(navigator.onLine);
    window.addEventListener('online', mudou);
    window.addEventListener('offline', mudou);

    // Esta página veio de uma cópia guardada? O service worker sabe.
    const sw = navigator.serviceWorker;
    const resposta = (e: MessageEvent) => {
      if (e.data?.tipo === 'origem') setCopia(e.data.copia ?? null);
    };
    sw?.addEventListener('message', resposta);
    sw?.controller?.postMessage({ tipo: 'origem' });

    return () => {
      window.removeEventListener('online', mudou);
      window.removeEventListener('offline', mudou);
      sw?.removeEventListener('message', resposta);
    };
  }, []);

  if (rede && copia === null) return null;

  const hora = copia ? horaDaCopia(copia) : '';
  // Com cópia: o tablet pode dizer que tem rede (Starlink ligada) mas o servidor não respondeu
  return (
    <div role="status" className="no-print flex flex-wrap items-center gap-x-3 gap-y-1 bg-slate-800 px-4 py-2 text-sm font-medium text-white md:px-6">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
        <path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.4-2M13.7 10.3A10 10 0 0 1 19 12.5M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />
      </svg>
      <span className="min-w-0 flex-1">
        {copia !== null
          ? `Sem ligação ao servidor: a mostrar os dados guardados${hora ? ` às ${hora}` : ''}.`
          : 'Sem rede.'}{' '}
        O que registar fica no tablet e é enviado quando a ligação voltar.
      </span>
      {copia !== null && (
        <button
          type="button"
          onClick={() => location.reload()}
          className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 active:bg-slate-200"
        >
          Tentar de novo
        </button>
      )}
    </div>
  );
}
