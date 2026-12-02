'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import Notificacoes from '@/components/Notificacoes';
import { ErroApi } from '@/lib/pedidosApi';
import { ESTADOS_INTERNOS, meusInternos, URGENCIAS } from '@/lib/internosApi';
import { hora, sessaoExpirada } from '@/lib/pedidosUi';
import type { PedidoInterno } from '@/types/internos';

export default function MeusPedidosInternos() {
  const [pedidos, setPedidos] = useState<PedidoInterno[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      setPedidos((await meusInternos()).pedidos);
      setErro(null);
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) { sessaoExpirada(); return; }
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar os pedidos.');
    }
  }, []);

  useEffect(() => {
    carregar();
    const t = setInterval(() => { if (document.visibilityState === 'visible') carregar(); }, 20000);
    window.addEventListener('fila-mudou', carregar); // um pedido guardado sem rede acabou de ser enviado
    return () => { clearInterval(t); window.removeEventListener('fila-mudou', carregar); };
  }, [carregar]);

  return (
    <>
      <PageHeader title="Pedidos internos" subtitle="O que pediu à central e as respostas">
        <Link href="/pedidos-internos/novo" className="flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-bold text-white">Novo pedido</Link>
      </PageHeader>

      <div className="mx-auto max-w-4xl space-y-3 p-4 pb-28 md:p-6">
        <Notificacoes para="quando a central responder aos seus pedidos" />
        {erro && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{erro}{pedidos && ' A lista pode estar desactualizada.'}</p>}

        {!pedidos && !erro && [0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-gray-200" />)}
        {pedidos?.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
            Ainda não fez pedidos internos. <Link href="/pedidos-internos/novo" className="font-semibold text-accent">Fazer o primeiro</Link>
          </div>
        )}

        <ul className="space-y-3">
          {pedidos?.map((p) => (
            <li key={p.id}>
              <Link href={`/pedidos-internos/${p.id}`}
                className={`block rounded-xl border bg-white p-4 active:bg-gray-50 ${p.novo ? 'border-accent ring-1 ring-red-100' : 'border-[#e9ecef]'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <b className="text-gray-900">Pedido nº {p.id}</b>
                    {p.novo && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">Novidade</span>}
                    <div className="text-xs text-gray-500">{hora(p.criado_em, true)} · <span className={URGENCIAS[p.urgencia]}>{p.urgencia}</span></div>
                  </div>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${ESTADOS_INTERNOS[p.estado] ?? 'bg-gray-100'}`}>{p.estado}</span>
                </div>
                <p className="mt-2 line-clamp-2 break-words text-sm text-gray-700">
                  {p.artigos.map((a) => `${a.quantidade}× ${a.nome}`).join(' · ')}
                </p>
                {(p.resumo.comprados > 0 || p.resumo.recusados > 0) && (
                  <p className="mt-1 text-xs text-gray-500">{p.resumo.comprados} de {p.resumo.total} comprados{p.resumo.recusados > 0 && ` · ${p.resumo.recusados} não vão ser comprados`}</p>
                )}
                {p.ultima_mensagem && (
                  <p className="mt-2 truncate rounded-lg bg-gray-50 px-3 py-1.5 text-sm text-gray-600"><b>{p.ultima_mensagem.quem}:</b> {p.ultima_mensagem.texto}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
