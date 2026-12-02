'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import AvisarTambem from '@/components/AvisarTambem';
import Notificacoes from '@/components/Notificacoes';
import PageHeader from '@/components/PageHeader';
import { ErroApi } from '@/lib/pedidosApi';
import { escreverInterno, ESTADOS_INTERNOS, URGENCIAS, verInterno } from '@/lib/internosApi';
import { hora, sessaoExpirada } from '@/lib/pedidosUi';
import type { PassoInterno, PedidoInterno } from '@/types/internos';

function textoDoPasso(p: PassoInterno): string {
  if (p.tipo === 'criado') return 'Pedido feito';
  if (p.tipo === 'estado') return `Estado: ${p.dados?.de ? `${p.dados.de} → ` : ''}${p.dados?.para ?? ''}`;
  if (p.tipo === 'item') return `${p.dados?.artigo}: ${p.dados?.para}`;
  if (p.tipo === 'editado') return 'Pedido editado pela central';
  if (p.tipo === 'justificacao') return `Ainda pendente (${p.dados?.dias ?? '?'} dias): ${p.texto ?? ''}`;
  return '';
}

const COR_ARTIGO: Record<string, string> = { purchased: 'text-emerald-700', rejected: 'text-red-700' };

export default function PedidoInternoPage() {
  const { id } = useParams<{ id: string }>();
  const [p, setP] = useState<PedidoInterno | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [busy, setBusy] = useState(false);
  const [avisar, setAvisar] = useState<number[]>([]);
  const fim = useRef<HTMLDivElement>(null);
  const passos = useRef(0);
  const aEnviar = useRef(false); // dois toques seguidos não enviam duas vezes

  const carregar = useCallback(async () => {
    try {
      setP(await verInterno(Number(id)));
      setErro(null);
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) { sessaoExpirada(); return; }
      setErro(e instanceof Error ? e.message : 'Não foi possível abrir o pedido.');
    }
  }, [id]);

  useEffect(() => {
    carregar();
    const t = setInterval(() => { if (document.visibilityState === 'visible') carregar(); }, 8000);
    return () => clearInterval(t);
  }, [carregar]);

  // Passo novo: desce até ele
  useEffect(() => {
    const n = p?.linha?.length ?? 0;
    if (n > passos.current) fim.current?.scrollIntoView({ behavior: passos.current ? 'smooth' : 'auto', block: 'end' });
    passos.current = n;
  }, [p]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (aEnviar.current || !texto.trim()) return;
    aEnviar.current = true;
    setBusy(true);
    try {
      const r = await escreverInterno(Number(id), texto.trim(), avisar);
      setP((a) => (a ? { ...a, linha: r.linha } : a));
      setTexto('');
      setAvisar([]);
      setErro(null);
    } catch (x) {
      setErro(x instanceof Error ? x.message : 'Não foi possível enviar.');
    } finally {
      aEnviar.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={`Pedido interno nº ${id}`} subtitle={p ? `${hora(p.criado_em, true)} · ${p.pedido_por ?? ''}` : 'A carregar...'} back={p && p.meu === false ? '/' : '/pedidos-internos'}>
        {p && <span className={`rounded-md px-2 py-1 text-xs font-bold ${ESTADOS_INTERNOS[p.estado] ?? 'bg-gray-100'}`}>{p.estado}</span>}
      </PageHeader>

      <div className="mx-auto max-w-3xl space-y-4 p-4 pb-40 md:p-6">
        <Notificacoes para="quando houver novidades neste pedido" />
        {erro && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{erro}</p>}
        {!p && !erro && <div className="h-40 animate-pulse rounded-xl bg-gray-200" />}

        {p && (
          <>
            <section className="rounded-xl border border-[#e9ecef] bg-white p-4">
              <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                <span>Urgência: <b className={URGENCIAS[p.urgencia]}>{p.urgencia}</b></span>
                {p.fornecedor && <span className="text-gray-600">Fornecedor: {p.fornecedor}</span>}
              </div>
              <ul className="divide-y divide-gray-100">
                {p.artigos.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-3 py-2">
                    <span className="min-w-0 break-words"><b>{a.quantidade}×</b> {a.nome}<span className="block text-xs text-gray-500">{a.destino}</span></span>
                    <span className={`shrink-0 text-xs font-semibold ${COR_ARTIGO[a.estado ?? ''] ?? 'text-gray-500'}`}>{a.estado_texto}</span>
                  </li>
                ))}
              </ul>
              {p.descricao && <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{p.descricao}</p>}
            </section>

            <section aria-label="Linha do tempo e conversa">
              <h2 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-gray-500">Linha do tempo</h2>
              <ol className="flex flex-col gap-2" aria-live="polite">
                {p.linha?.map((e) => e.tipo === 'mensagem' ? (
                  <li key={e.id} className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${e.eu ? 'self-end bg-accent text-white' : 'self-start border border-gray-200 bg-white text-gray-900'}`}>
                    <span className={`block text-xs ${e.eu ? 'text-red-100' : 'text-gray-500'}`}>{e.eu ? 'Eu' : `${e.quem ?? '—'}${e.do_pedinte ? '' : ' · central'}`} · {hora(e.em)}</span>
                    <span className="whitespace-pre-wrap break-words">{e.texto}</span>
                    {e.dados?.avisados && <span className={`mt-1 block text-xs ${e.eu ? 'text-red-100' : 'text-gray-500'}`}>Avisou: {e.dados.avisados.join(', ')}</span>}
                  </li>
                ) : (
                  <li key={e.id} className="flex items-center gap-2 self-center text-center text-xs text-gray-500">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-gray-300" aria-hidden="true" />
                    <span><b className="text-gray-700">{textoDoPasso(e)}</b> · {e.quem ?? '—'} · {hora(e.em)}</span>
                  </li>
                ))}
              </ol>
              <div ref={fim} />
            </section>
          </>
        )}
      </div>

      {p && (
        <form onSubmit={enviar} className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white p-3 md:left-64"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}>
          <div className="mx-auto max-w-3xl">
            <AvisarTambem valor={avisar} onChange={setAvisar} />
          </div>
          <div className="mx-auto flex max-w-3xl gap-2">
            <label className="sr-only" htmlFor="msg">Mensagem para a central</label>
            <textarea id="msg" rows={1} maxLength={1000} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva à central..."
              className="min-h-12 flex-1 resize-none rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200" />
            <button disabled={busy || !texto.trim()} className="h-12 rounded-xl bg-accent px-5 text-sm font-bold text-white disabled:opacity-40">{busy ? '...' : 'Enviar'}</button>
          </div>
        </form>
      )}
    </>
  );
}
