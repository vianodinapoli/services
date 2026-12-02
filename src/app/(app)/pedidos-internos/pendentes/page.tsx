'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import Notificacoes from '@/components/Notificacoes';
import { ErroApi } from '@/lib/pedidosApi';
import { justificarInterno, pendentesInternos, URGENCIAS, type PendenteInterno } from '@/lib/internosApi';
import { hora, sessaoExpirada } from '@/lib/pedidosUi';

/** Pedidos internos pendentes há mais de um dia: quem os trata pode dizer porque continuam parados. */
export default function PendentesInternos() {
  const [lista, setLista] = useState<PendenteInterno[] | null>(null);
  const [textos, setTextos] = useState<Record<number, string>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [aGuardar, setAGuardar] = useState<number | null>(null);
  const ocupado = useRef(false);

  const carregar = useCallback(async () => {
    try {
      setLista((await pendentesInternos()).pedidos);
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) { sessaoExpirada(); return; }
      setAviso(e instanceof Error ? e.message : 'Não foi possível carregar.');
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  async function justificar(id: number) {
    const texto = (textos[id] ?? '').trim();
    if (!texto || ocupado.current) return;
    ocupado.current = true;
    setAGuardar(id);
    try {
      setAviso((await justificarInterno(id, texto)).message);
      setTextos((t) => ({ ...t, [id]: '' }));
      await carregar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível guardar.');
    } finally {
      ocupado.current = false;
      setAGuardar(null);
    }
  }

  return (
    <>
      <PageHeader title="Pedidos internos pendentes" subtitle="Há mais de um dia sem resposta · justificação opcional" />
      <div className="mx-auto max-w-3xl space-y-3 p-4 pb-28 md:p-6">
        <Notificacoes para="com o lembrete diário dos pedidos pendentes" />
        {aviso && <p role="status" className="rounded-lg bg-gray-100 p-3 text-sm text-gray-700">{aviso}</p>}
        {!lista && <div className="h-32 animate-pulse rounded-xl bg-gray-200" />}
        {lista?.length === 0 && <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">Não há pedidos pendentes há mais de um dia.</p>}
        {lista?.map((p) => (
          <article key={p.id} className="rounded-xl border border-[#e9ecef] bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <Link href={`/pedidos-internos/${p.id}`} className="font-bold text-gray-900 underline-offset-2 hover:underline">Pedido nº {p.id}</Link>
              <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${p.dias >= 3 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>{p.dias} {p.dias === 1 ? 'dia' : 'dias'}</span>
            </div>
            <p className="text-xs text-gray-500">{p.pedido_por} · {hora(p.criado_em, true)} · <span className={URGENCIAS[p.urgencia]}>{p.urgencia}</span></p>
            <p className="mt-1 break-words text-sm text-gray-700">{p.artigos.join(' · ')}</p>
            {p.justificacao && <p className="mt-2 rounded-lg bg-gray-50 p-2 text-sm italic text-gray-600">Última: “{p.justificacao.texto}” · {p.justificacao.quem}</p>}
            <div className="mt-3 flex gap-2">
              <label className="sr-only" htmlFor={`j${p.id}`}>Justificação do pedido {p.id}</label>
              <textarea id={`j${p.id}`} rows={1} maxLength={1000} value={textos[p.id] ?? ''} placeholder="Justificação (opcional)"
                onChange={(e) => setTextos((t) => ({ ...t, [p.id]: e.target.value }))}
                className="min-h-12 flex-1 resize-none rounded-xl border border-gray-300 px-3 py-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200" />
              <button type="button" disabled={!(textos[p.id] ?? '').trim() || aGuardar !== null} onClick={() => justificar(p.id)}
                className="h-12 rounded-xl bg-gray-900 px-4 text-sm font-bold text-white disabled:opacity-40">{aGuardar === p.id ? '...' : 'Guardar'}</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
