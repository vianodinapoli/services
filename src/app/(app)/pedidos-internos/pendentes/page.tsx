'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import PageHeader from '@/components/PageHeader';
import Notificacoes from '@/components/Notificacoes';
import CartaoInterno from '@/components/CartaoInterno';
import { ErroApi } from '@/lib/pedidosApi';
import {
  GRUPOS_INTERNOS, justificarInterno, pendentesInternos, todosInternos,
  type GrupoInterno, type PendenteInterno,
} from '@/lib/internosApi';
import { sessaoExpirada } from '@/lib/pedidosUi';
import type { PedidoInterno } from '@/types/internos';

import { Icon } from '@/components/icons';
const VAZIO: Record<GrupoInterno, string> = {
  pendentes: 'Não há pedidos pendentes.',
  andamento: 'Não há pedidos em andamento.',
  recusados: 'Não há pedidos recusados.',
  resolvidos: 'Não há pedidos resolvidos.',
  todos: 'Ainda não há pedidos internos.',
};

/**
 * Pedidos internos de todas as pessoas, por separador.
 * Em "Pendentes", os que estão parados há mais de um dia mostram os dias e a justificação (opcional).
 */
export default function PedidosDeTodos() {
  const [grupo, setGrupo] = useState<GrupoInterno>('pendentes');
  const [lista, setLista] = useState<PedidoInterno[] | null>(null);
  const [contagens, setContagens] = useState<Partial<Record<GrupoInterno, number>>>({});
  const [atrasados, setAtrasados] = useState<Record<number, PendenteInterno>>({});
  const [textos, setTextos] = useState<Record<number, string>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [aGuardar, setAGuardar] = useState<number | null>(null);
  /** Pedido com a caixa de justificação aberta (só uma de cada vez). */
  const [aberto, setAberto] = useState<number | null>(null);
  const ocupado = useRef(false);
  const pedidoActual = useRef(0);

  const carregar = useCallback(async (g: GrupoInterno) => {
    const n = ++pedidoActual.current;
    try {
      const [r, p] = await Promise.all([
        todosInternos(g),
        g === 'pendentes' ? pendentesInternos() : Promise.resolve(null),
      ]);
      if (n !== pedidoActual.current) return; // mudou de separador entretanto
      setLista(r.pedidos);
      setContagens(r.contagens);
      if (p) setAtrasados(Object.fromEntries(p.pedidos.map((x) => [x.id, x])));
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) { sessaoExpirada(); return; }
      setAviso(e instanceof Error ? e.message : 'Não foi possível carregar.');
    }
  }, []);

  useEffect(() => {
    setLista(null);
    carregar(grupo);
    const t = setInterval(() => { if (document.visibilityState === 'visible') carregar(grupo); }, 30000);
    return () => clearInterval(t);
  }, [grupo, carregar]);

  async function justificar(id: number) {
    const texto = (textos[id] ?? '').trim();
    if (!texto || ocupado.current) return;
    ocupado.current = true;
    setAGuardar(id);
    try {
      setAviso((await justificarInterno(id, texto)).message);
      setTextos((t) => ({ ...t, [id]: '' }));
      setAberto(null);
      await carregar(grupo);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível guardar.');
    } finally {
      ocupado.current = false;
      setAGuardar(null);
    }
  }

  return (
    <>
      <PageHeader title="Pedidos internos de todos" subtitle="Pedidos de todas as pessoas, por estado" />
      <div className="mx-auto max-w-3xl space-y-3 p-4 pb-28 md:p-6">
        <Notificacoes para="com o lembrete diário dos pedidos pendentes" />

        <nav role="tablist" aria-label="Estado dos pedidos" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {GRUPOS_INTERNOS.map((g) => {
            const activo = g.id === grupo;
            return (
              <button key={g.id} type="button" role="tab" aria-selected={activo} onClick={() => setGrupo(g.id)}
                className={`flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${activo ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-700 active:bg-gray-100'}`}>
                {g.label}
                {contagens[g.id] !== undefined && (
                  <span className={`rounded-full px-2 py-0.5 text-xs ${activo ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>{contagens[g.id]}</span>
                )}
              </button>
            );
          })}
        </nav>

        {aviso && <p role="status" className="rounded-lg bg-gray-100 p-3 text-sm text-gray-700">{aviso}</p>}
        {!lista && [0, 1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-200" />)}
        {lista?.length === 0 && <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">{VAZIO[grupo]}</p>}

        {lista?.map((p) => {
          const atraso = grupo === 'pendentes' && p.estado === 'Pendente' ? atrasados[p.id] : undefined;
          return (
            <CartaoInterno key={p.id} p={p} mostrarQuem
              extra={atraso && (
                <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${atraso.dias >= 3 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
                  {atraso.dias} {atraso.dias === 1 ? 'dia' : 'dias'}
                </span>
              )}>
              {atraso && (
                <>
                  <div className="flex items-center gap-2">
                    <p className="min-w-0 flex-1 truncate text-xs italic text-gray-500">
                      {atraso.justificacao ? `“${atraso.justificacao.texto}” · ${atraso.justificacao.quem}` : 'Sem justificação'}
                    </p>
                    {aberto !== p.id && (
                      <button type="button" onClick={() => setAberto(p.id)}
                        className="-my-2 shrink-0 px-1 py-2 text-xs font-semibold text-accent underline-offset-2 active:underline">
                        Justificar
                      </button>
                    )}
                  </div>
                  {aberto === p.id && <div className="mt-2 flex gap-2">
                    <label className="sr-only" htmlFor={`j${p.id}`}>Justificação do pedido {p.id}</label>
                    <input id={`j${p.id}`} type="text" maxLength={1000} autoFocus enterKeyHint="send" value={textos[p.id] ?? ''} placeholder="Motivo do atraso"
                      onChange={(e) => setTextos((t) => ({ ...t, [p.id]: e.target.value }))}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); justificar(p.id); } }}
                      className="h-11 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200" />
                    <button type="button" disabled={!(textos[p.id] ?? '').trim() || aGuardar !== null} onClick={() => justificar(p.id)}
                      className="h-11 shrink-0 rounded-lg bg-gray-900 px-4 text-sm font-bold text-white disabled:opacity-40">{aGuardar === p.id ? '...' : 'Guardar'}</button>
                    <button type="button" aria-label="Fechar" onClick={() => setAberto(null)}
                      className="flex h-11 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 active:bg-gray-100"><Icon name="close" className="h-4 w-4" /></button>
                  </div>}
                </>
              )}
            </CartaoInterno>
          );
        })}
      </div>
    </>
  );
}
