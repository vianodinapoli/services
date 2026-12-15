'use client';

import { useEffect, useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { PorEnviar } from '@/components/LinhaCamiao';
import { STATUS_COLOR, STATUS_LABEL } from '@/lib/laravel-types';
import { useFila } from '@/lib/useFila';

/**
 * Camiões registados neste tablet sem rede: aparecem logo no topo da lista, marcados
 * «por enviar», para ninguém os registar de novo. Quando a fila envia algo desta operação,
 * a lista é actualizada a partir do servidor.
 */
export default function CamioesPorEnviar({ operacaoId }: { operacaoId: number }) {
  const router = useRouter();
  const [, iniciar] = useTransition();
  const fila = useFila();
  const destaOperacao = fila.filter((i) => i.operationId === operacaoId);
  const novos = destaOperacao.filter((i) => !i.url || i.url.endsWith('/api/laravel/discharges'));

  // Algo desta operação saiu da fila (foi enviado): mostrar o que o servidor tem agora
  const antes = useRef(destaOperacao.length);
  useEffect(() => {
    if (destaOperacao.length < antes.current) iniciar(() => router.refresh());
    antes.current = destaOperacao.length;
  }, [destaOperacao.length, router]);

  if (novos.length === 0) return null;

  return (
    <ul className="space-y-3" aria-label="Camiões guardados no tablet, por enviar">
      {novos.map((it) => {
        const p = it.payload as Record<string, unknown>;
        const txt = (k: string) => String(p[k] ?? '').toUpperCase();
        const sacos = Object.values((p.items as Record<string, unknown>) ?? {}).reduce<number>(
          (s, v) => s + (Number(String(v ?? '').replace(',', '.')) || 0),
          0,
        );
        const hora = new Date(it.criadoEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Maputo' });
        return (
          <li
            key={it.uuid}
            className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-dashed border-amber-300 bg-amber-50/40 px-3 py-3 md:flex-nowrap md:gap-4 md:px-4 md:py-2"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white text-amber-700 md:w-14">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
                <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
                <circle cx="7" cy="17.5" r="1.5" />
                <circle cx="17" cy="17.5" r="1.5" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="whitespace-nowrap text-xl font-bold tracking-tight text-slate-900 md:text-lg">{txt('matricula')}</span>
                <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLOR.loaded}`}>
                  {STATUS_LABEL.loaded}
                </span>
                <PorEnviar erro={it.estado === 'erro' ? it.erro : undefined} />
              </div>
              <p className="truncate text-sm text-slate-600">
                {txt('motorista')} · {txt('transportadora')} · Guia {txt('numero_guia')}
              </p>
              {it.estado === 'erro' && it.erro && <p className="mt-1 text-xs font-medium text-red-700">{it.erro}</p>}
            </div>
            <div className="w-24 shrink-0 text-right text-xs text-slate-500">
              <div className="text-sm font-semibold text-slate-900">{sacos ? `${sacos} sacos` : ''}</div>
              Registado {hora}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
