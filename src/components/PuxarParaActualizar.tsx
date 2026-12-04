'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Puxar o dedo para baixo no topo da página → actualiza (como no Chrome).
 * A app instalada não tem isto de origem, por isso fazemo-lo aqui.
 * Não reage dentro de janelas abertas nem de listas que ainda têm para onde subir.
 */
const LIMIAR = 70;   // px que é preciso puxar para actualizar
const MAXIMO = 110;  // o círculo não desce mais do que isto

function podeComecar(alvo: EventTarget | null): boolean {
  if (window.scrollY > 0) return false;
  if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return false;
  for (let el = alvo as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
    if (el.scrollTop > 0) return false; // uma lista por dentro que ainda pode subir
  }
  return true;
}

export default function PuxarParaActualizar() {
  const [puxado, setPuxado] = useState(0);
  const [aActualizar, setAActualizar] = useState(false);
  const inicio = useRef<{ y: number; x: number } | null>(null);
  const valor = useRef(0);

  useEffect(() => {
    const aoTocar = (e: TouchEvent) => {
      if (e.touches.length !== 1 || !podeComecar(e.target)) { inicio.current = null; return; }
      inicio.current = { y: e.touches[0].clientY, x: e.touches[0].clientX };
    };
    const aoMover = (e: TouchEvent) => {
      if (!inicio.current) return;
      const dy = e.touches[0].clientY - inicio.current.y;
      const dx = Math.abs(e.touches[0].clientX - inicio.current.x);
      if (dy <= 0 || window.scrollY > 0 || dx > dy) {
        if (valor.current) { valor.current = 0; setPuxado(0); }
        if (dy < 0 || dx > dy) inicio.current = null;
        return;
      }
      const v = Math.min(MAXIMO, dy * 0.5); // resistência: o dedo anda o dobro
      valor.current = v;
      setPuxado(v);
      if (e.cancelable) e.preventDefault(); // não deixa a página "saltar" ao mesmo tempo
    };
    const aoLargar = () => {
      if (!inicio.current) return;
      inicio.current = null;
      if (valor.current >= LIMIAR && navigator.onLine !== false) {
        setAActualizar(true);
        setPuxado(LIMIAR);
        window.location.reload();
        return;
      }
      valor.current = 0;
      setPuxado(0);
    };

    window.addEventListener('touchstart', aoTocar, { passive: true });
    window.addEventListener('touchmove', aoMover, { passive: false });
    window.addEventListener('touchend', aoLargar);
    window.addEventListener('touchcancel', aoLargar);
    return () => {
      window.removeEventListener('touchstart', aoTocar);
      window.removeEventListener('touchmove', aoMover);
      window.removeEventListener('touchend', aoLargar);
      window.removeEventListener('touchcancel', aoLargar);
    };
  }, []);

  if (!puxado && !aActualizar) return null;

  const pronto = puxado >= LIMIAR;
  const semRede = typeof navigator !== 'undefined' && navigator.onLine === false;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center"
      style={{ transform: `translateY(${puxado - 44}px)`, transition: valor.current && !aActualizar ? 'none' : 'transform .2s ease' }}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white shadow-lg">
        <svg
          viewBox="0 0 24 24"
          className={`h-5 w-5 ${pronto ? 'text-nitro-600' : 'text-slate-500'} ${aActualizar ? 'animate-spin' : ''}`}
          style={aActualizar ? undefined : { transform: `rotate(${(puxado / LIMIAR) * 300}deg)`, opacity: Math.min(1, puxado / 40) }}
          fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"
        >
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 4v5h-5" />
        </svg>
      </div>
      {(pronto || aActualizar) && (
        <span className="mt-1.5 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-semibold text-white">
          {aActualizar ? 'A actualizar…' : semRede ? 'Sem internet' : 'Largue para actualizar'}
        </span>
      )}
    </div>
  );
}
