'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import Notificacoes from '@/components/Notificacoes';
import { ErroApi } from '@/lib/pedidosApi';
import CartaoInterno from '@/components/CartaoInterno';
import { meusInternos } from '@/lib/internosApi';
import { sessaoExpirada } from '@/lib/pedidosUi';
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
        <Link data-grava href="/pedidos-internos/novo" className="flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-bold text-white">Novo pedido</Link>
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
            <li key={p.id}><CartaoInterno p={p} /></li>
          ))}
        </ul>
      </div>
    </>
  );
}
