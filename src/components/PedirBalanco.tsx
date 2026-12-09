'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RelatorioConfirmados } from '@/lib/laravel-types';
import ModalBalanco from './ModalBalanco';
import BalancoConfirmados from './BalancoConfirmados';

type Estado =
  | { fase: 'fechado' }
  | { fase: 'a_carregar'; de: string; ate: string }
  | { fase: 'pronto'; de: string; ate: string; r: RelatorioConfirmados; geradoEm: string };

/** Esqueleto mostrado enquanto os números chegam (a janela abre logo). */
function Esqueleto({ de, ate }: { de: string; ate: string }) {
  const bloco = 'animate-pulse rounded-lg bg-slate-200';
  const dh = (v: string) => {
    const [d, h = ''] = v.split('T');
    const [a, m, dia] = d.split('-');
    return `${dia}/${m}/${a} ${h.slice(0, 5)}`;
  };
  return (
    <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-slate-50" aria-busy="true">
      <div className="bg-slate-900 px-3 py-2 text-white">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">Balanço de confirmados</div>
        <div className="mt-1 text-[12px] font-semibold text-slate-100">
          {dh(de)} <span className="px-1 text-slate-400">→</span> {dh(ate)}
        </div>
      </div>
      <div className="space-y-2 p-2.5">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
          <div className={`${bloco} h-20`} />
          <div className={`${bloco} h-20`} />
          <div className={`${bloco} h-3 w-2/3`} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`${bloco} h-16`} />
          ))}
        </div>
        <p className="pt-1 text-center text-xs text-slate-500">A preparar o balanço…</p>
      </div>
    </div>
  );
}

/**
 * Formulário «Relatório de confirmados»: abre a janela do balanço logo ao carregar em «Ver relatório»
 * e pede só os números ao servidor (sem recarregar a página toda).
 */
export default function PedirBalanco({
  operacaoId,
  navio,
  empresa,
  deInicial,
  ateInicial,
  classes,
}: {
  operacaoId: number | string;
  navio: string;
  empresa?: string | null;
  deInicial?: string;
  ateInicial?: string;
  classes: { campo: string; rotulo: string; botao: string };
}) {
  const [estado, setEstado] = useState<Estado>({ fase: 'fechado' });
  const [erro, setErro] = useState<string | null>(null);
  const pedido = useRef(0);

  const abrir = useCallback(
    async (de: string, ate: string) => {
      setErro(null);
      if (new Date(ate) < new Date(de)) {
        setErro('A hora final tem de ser igual ou posterior à hora inicial.');
        return;
      }
      const n = ++pedido.current;
      setEstado({ fase: 'a_carregar', de, ate });
      try {
        const res = await fetch(
          `/api/laravel/operations/${operacaoId}/reports/confirmed?${new URLSearchParams({ de, ate })}`,
          { headers: { Accept: 'application/json' }, credentials: 'include', cache: 'no-store' },
        );
        if (!res.ok) throw new Error(`Erro ${res.status} ao contactar o servidor.`);
        const r = (await res.json()) as RelatorioConfirmados;
        if (n !== pedido.current) return; // entretanto fechou ou pediu outro
        const geradoEm = new Date().toLocaleString('pt-PT', { timeZone: 'Africa/Maputo', dateStyle: 'short', timeStyle: 'short' });
        setEstado({ fase: 'pronto', de, ate, r, geradoEm });
      } catch (e) {
        if (n !== pedido.current) return;
        setEstado({ fase: 'fechado' });
        setErro(`Não foi possível gerar o relatório (${e instanceof Error ? e.message : 'sem rede'}).`);
      }
    },
    [operacaoId],
  );

  // Links antigos com ?rd=…&rf=… continuam a abrir o balanço
  useEffect(() => {
    if (deInicial && ateInicial) abrir(deInicial, ateInicial);
  }, [deInicial, ateInicial, abrir]);

  const fechar = () => {
    pedido.current++;
    setEstado({ fase: 'fechado' });
    const url = new URL(window.location.href);
    if (url.searchParams.has('rd') || url.searchParams.has('rf')) {
      url.searchParams.delete('rd');
      url.searchParams.delete('rf');
      window.history.replaceState(null, '', url.toString());
    }
  };

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          abrir(String(f.get('rd') ?? ''), String(f.get('rf') ?? ''));
        }}
        className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-[1fr_1fr_auto] lg:items-end"
      >
        <label className="block">
          <span className={classes.rotulo}>Desde</span>
          <input type="datetime-local" name="rd" defaultValue={deInicial} required className={classes.campo} />
        </label>
        <label className="block">
          <span className={classes.rotulo}>Até</span>
          <input type="datetime-local" name="rf" defaultValue={ateInicial} required className={classes.campo} />
        </label>
        <button className={`${classes.botao} col-span-2 lg:col-span-1`}>Ver relatório</button>
      </form>

      {erro && (
        <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {erro}
        </p>
      )}

      {estado.fase !== 'fechado' && (
        <ModalBalanco onFechar={fechar}>
          {estado.fase === 'a_carregar' ? (
            <Esqueleto de={estado.de} ate={estado.ate} />
          ) : (
            <BalancoConfirmados
              relatorio={estado.r}
              navio={navio}
              empresa={empresa}
              de={estado.de}
              ate={estado.ate}
              geradoEm={estado.geradoEm}
            />
          )}
        </ModalBalanco>
      )}
    </>
  );
}
