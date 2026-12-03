'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Notificacoes from '@/components/Notificacoes';
import PageHeader from '@/components/PageHeader';
import { aprovarPedido, cancelarPedido, ErroApi, listaPedidos, parametrosLista, recusarPedido } from '@/lib/pedidosApi';
import { ESTADOS, hora, litros, sessaoExpirada } from '@/lib/pedidosUi';
import type { EstadoPedido, FiltrosPedidos, ListaPedidos, PassoPedido } from '@/types/pedidos';

const SEM_FILTROS: FiltrosPedidos = { estado: '', q: '', de: '', ate: '', meus: false, pagina: 1 };
const PASSOS: Record<PassoPedido['acao'], string> = {
  pedido: 'Pedido', aprovado: 'Aprovado', atendido: 'Atendido', recusado: 'Recusado', cancelado: 'Cancelado', reaberto: 'Reaberto',
};

const campo =
  'h-12 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200';
const botao = 'h-11 rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 active:bg-gray-100 disabled:opacity-40';

/** Dia de Maputo (AAAA-MM-DD), há tantos dias. */
const dia = (ha = 0) => new Date(Date.now() - ha * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Africa/Maputo' });

/** Os filtros ficam no endereço: voltar atrás ou recarregar não os perde. */
function lerEndereco(): FiltrosPedidos {
  const p = new URLSearchParams(window.location.search);
  const estado = p.get('estado') ?? '';
  return {
    estado: estado in ESTADOS ? (estado as EstadoPedido) : '',
    q: p.get('q') ?? '', de: p.get('de') ?? '', ate: p.get('ate') ?? '',
    meus: p.get('meus') === '1', pagina: Math.max(1, Number(p.get('page')) || 1),
  };
}

export default function ListaPedidosPage() {
  const [f, setF] = useState<FiltrosPedidos | null>(null);
  const [procura, setProcura] = useState('');
  const [lista, setLista] = useState<ListaPedidos | null>(null);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [abertos, setAbertos] = useState<number[]>([]);
  const ultimo = useRef(0);

  useEffect(() => {
    const inicial = lerEndereco();
    setF(inicial);
    setProcura(inicial.q);
  }, []);

  const carregar = useCallback(async (filtros: FiltrosPedidos) => {
    const n = ++ultimo.current; // só conta a resposta ao filtro mais recente
    try {
      const r = await listaPedidos(filtros);
      if (n !== ultimo.current) return;
      setLista(r);
      setErro(null);
      // A página pedida já não existe (saíram pedidos deste filtro): vai para a última
      if (r.pagina > r.paginas) setF((a) => a && { ...a, pagina: r.paginas });
    } catch (e) {
      if (n !== ultimo.current) return;
      if (e instanceof ErroApi && e.status === 401) { sessaoExpirada(); return; }
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar os pedidos.');
    } finally {
      if (n === ultimo.current) setACarregar(false);
    }
  }, []);

  useEffect(() => {
    if (!f) return;
    const qs = parametrosLista(f);
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
    setACarregar(true);
    carregar(f);
    const t = setInterval(() => { if (document.visibilityState === 'visible') carregar(f); }, 15000);
    const agora = () => carregar(f);
    window.addEventListener('fila-mudou', agora); // um pedido guardado sem rede acabou de ser enviado
    return () => { clearInterval(t); window.removeEventListener('fila-mudou', agora); };
  }, [f, carregar]);

  // Procura enquanto escreve, sem um pedido ao servidor por letra
  useEffect(() => {
    const t = setTimeout(() => setF((a) => (a && a.q !== procura ? { ...a, q: procura, pagina: 1 } : a)), 350);
    return () => clearTimeout(t);
  }, [procura]);

  const mudar = (x: Partial<FiltrosPedidos>) => setF((a) => a && { ...a, pagina: 1, ...x });

  const irPara = (pagina: number) => {
    mudar({ pagina });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [aFazer, setAFazer] = useState<number | null>(null);
  const [aRecusar, setARecusar] = useState<number | null>(null);
  const [motivo, setMotivo] = useState('');

  async function fazer(id: number, accao: () => Promise<{ message: string }>) {
    if (aFazer !== null) return;
    setAFazer(id);
    try {
      setAviso((await accao()).message);
      setARecusar(null);
      setMotivo('');
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível guardar.');
    }
    if (f) await carregar(f);
    window.dispatchEvent(new Event('pedidos-mudaram'));
    setAFazer(null);
  }

  const cancelar = (id: number, matricula: string) => {
    if (confirm(`Cancelar o pedido de ${matricula}?`)) fazer(id, () => cancelarPedido(id));
  };

  const todos = lista?.todos ?? false;
  const soma = Object.values(lista?.contagens ?? {}).reduce((s, n) => s + n, 0);
  const comFiltros = !!f && (f.estado !== '' || procura !== '' || f.de !== '' || f.ate !== '' || f.meus);
  const datasTrocadas = !!f?.de && !!f.ate && f.de > f.ate;
  const periodos = [
    { rotulo: 'Hoje', de: dia(), ate: dia() },
    { rotulo: '7 dias', de: dia(6), ate: dia() },
    { rotulo: 'Este mês', de: `${dia().slice(0, 8)}01`, ate: dia() },
  ];

  return (
    <>
      <PageHeader title="Lista de pedidos" subtitle={lista ? (todos ? 'Todos os pedidos de combustível' : 'Os meus pedidos de combustível') : 'Pedidos de combustível'}>
        {lista?.pode_pedir !== false && <Link data-grava href="/pedidos" className="flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-bold text-white">Novo pedido</Link>}
      </PageHeader>

      <div className="mx-auto max-w-6xl space-y-4 p-4 pb-28 md:p-6">
        <Notificacoes para="quando um pedido for feito, aprovado, recusado ou atendido" />

        <section aria-label="Filtros" className="space-y-3 rounded-xl border border-[#e9ecef] bg-white p-4">
          <div role="group" aria-label="Estado" className="flex flex-wrap gap-2">
            {(['', 'pendente', 'aprovado', 'atendido', 'recusado', 'cancelado'] as const).map((e) => {
              const activo = f?.estado === e;
              return (
                <button key={e || 'todos'} type="button" aria-pressed={activo} onClick={() => mudar({ estado: e })}
                  className={`flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${activo ? 'border-accent bg-accent text-white' : 'border-gray-200 bg-white text-gray-700'}`}>
                  {e ? ESTADOS[e].plural : 'Todos'}
                  <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${activo ? 'bg-white/25' : 'bg-gray-100 text-gray-600'}`}>
                    {e ? lista?.contagens[e] ?? 0 : soma}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr]">
            <label className="col-span-2 block lg:col-span-1">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Procurar</span>
              <input type="search" maxLength={100} value={procura} onChange={(e) => setProcura(e.target.value)} className={campo}
                placeholder="Matrícula, operador, empresa, referência..." autoComplete="off" />
            </label>
            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">De</span>
              <input type="date" value={f?.de ?? ''} onChange={(e) => mudar({ de: e.target.value })} className={campo} />
            </label>
            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Até</span>
              <input type="date" value={f?.ate ?? ''} onChange={(e) => mudar({ ate: e.target.value })} className={campo} />
            </label>
          </div>
          {datasTrocadas && <p role="alert" className="text-sm text-red-600">A data “De” é posterior à data “Até”.</p>}

          <div className="flex flex-wrap items-center gap-2">
            {periodos.map((p) => {
              const activo = f?.de === p.de && f?.ate === p.ate;
              return (
                <button key={p.rotulo} type="button" aria-pressed={activo}
                  onClick={() => mudar(activo ? { de: '', ate: '' } : { de: p.de, ate: p.ate })}
                  className={`${botao} ${activo ? 'border-gray-800! bg-gray-800! text-white!' : ''}`}>
                  {p.rotulo}
                </button>
              );
            })}
            {todos && (
              <button type="button" aria-pressed={!!f?.meus} onClick={() => mudar({ meus: !f?.meus })}
                className={`${botao} ${f?.meus ? 'border-gray-800! bg-gray-800! text-white!' : ''}`}>
                Só os meus
              </button>
            )}
            {comFiltros && (
              <button type="button" onClick={() => { setProcura(''); setF(SEM_FILTROS); }}
                className="ml-auto h-11 px-3 text-sm font-semibold text-accent">
                Limpar filtros
              </button>
            )}
          </div>
        </section>

        {aviso && <p role="status" className="rounded-lg bg-gray-100 p-3 text-sm text-gray-700">{aviso}</p>}
        {erro && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            <span>{erro}{lista && ' A lista pode estar desactualizada.'}</span>
            <button type="button" onClick={() => f && carregar(f)} className={botao}>Tentar de novo</button>
          </div>
        )}

        {lista && (
          <p className="text-sm text-gray-500" aria-live="polite">
            {aCarregar ? 'A carregar...' : `${lista.total} ${lista.total === 1 ? 'pedido' : 'pedidos'}`}
          </p>
        )}

        <ul className={`grid items-start gap-3 lg:grid-cols-2 ${aCarregar && lista ? 'opacity-60' : ''}`}>
          {!lista && aCarregar && [0, 1, 2, 3].map((i) => <li key={i} className="h-32 animate-pulse rounded-xl bg-gray-200" />)}
          {lista?.pedidos.length === 0 && (
            <li className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500 lg:col-span-2">
              {comFiltros ? 'Sem pedidos para estes filtros.' : 'Ainda não há pedidos.'}
            </li>
          )}
          {lista?.pedidos.map((p) => {
            const aberto = abertos.includes(p.id);
            return (
              <li key={p.id} className="min-w-0 rounded-xl border border-[#e9ecef] bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <b className="min-w-0 break-words text-lg leading-tight text-gray-900">{p.matricula}</b>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${ESTADOS[p.estado].cls}`}>{ESTADOS[p.estado].rotulo}</span>
                </div>
                <div className="mt-1 text-gray-800">
                  <b>{litros(p.quantidade)}</b> pedidos{p.litros_dados !== null && <> · <b className="text-emerald-700">{litros(p.litros_dados)}</b> dados</>}
                </div>
                <div className="mt-1 break-words text-sm text-gray-600">
                  {p.leitura_texto} · {p.operador} · {p.local_tipo === 'empresa' ? 'Empresa' : 'Localização'}: {p.local}
                  {p.referencia && ` · Ref. ${p.referencia}`}
                </div>
                <div className="mt-1 text-xs text-gray-500">nº {p.id} · {p.pedido_por ?? '—'} · {hora(p.criado_em, true)}{p.aprovado_por && ` · aprovado por ${p.aprovado_por}`}</div>
                {p.motivo && <div className="mt-1 break-words text-sm italic text-gray-600">“{p.motivo}”</div>}

                {aberto && (
                  <ol className="mt-3 space-y-1.5 border-l-2 border-gray-200 pl-3 text-sm text-gray-600">
                    {p.passos.map((s, i) => (
                      <li key={i} className="break-words">
                        <b className="text-gray-800">{PASSOS[s.acao] ?? s.acao}</b> · {s.quem ?? '—'} · {hora(s.em, true)}
                        {s.litros !== undefined && ` · ${litros(s.litros)}`}
                        {s.tanque && ` · ${s.tanque}`}
                        {s.contadores && ` · contadores ${s.contadores}`}
                        {s.empresa && ` · ${s.empresa}`}
                        {s.motivo && <i> “{s.motivo}”</i>}
                      </li>
                    ))}
                  </ol>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" aria-expanded={aberto} className={botao}
                    onClick={() => setAbertos((a) => (aberto ? a.filter((x) => x !== p.id) : [...a, p.id]))}>
                    {aberto ? 'Fechar' : 'Ver passos'}
                  </button>
                  {p.estado === 'pendente' && lista.pode_aprovar && (
                    <>
                      <button data-grava type="button" disabled={aFazer !== null} onClick={() => fazer(p.id, () => aprovarPedido(p.id))}
                        className="h-11 rounded-lg bg-emerald-600 px-5 text-sm font-bold text-white disabled:opacity-50">{aFazer === p.id ? 'A guardar...' : 'Aprovar'}</button>
                      <button data-grava type="button" disabled={aFazer !== null} onClick={() => { setMotivo(''); setARecusar(aRecusar === p.id ? null : p.id); }}
                        className="h-11 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 disabled:opacity-50">Recusar</button>
                    </>
                  )}
                  {(p.estado === 'aprovado' || (p.estado === 'pendente' && lista.pode_aprovar === undefined)) && (lista.pode_atender ?? todos) && (
                    <Link data-grava href="/combustivel?pedidos" className="flex h-11 items-center rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white">Atender</Link>
                  )}
                  {(p.estado === 'pendente' || p.estado === 'aprovado') && p.meu && (
                    <button data-grava type="button" disabled={aFazer !== null} onClick={() => cancelar(p.id, p.matricula)} className={botao}>Cancelar pedido</button>
                  )}
                </div>
                {aRecusar === p.id && p.estado === 'pendente' && (
                  <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); fazer(p.id, () => recusarPedido(p.id, motivo.trim())); }}>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Motivo da recusa</span>
                      <input required minLength={5} maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} className={campo} />
                    </label>
                    <button disabled={aFazer !== null} className="h-12 w-full rounded-lg bg-red-600 text-sm font-bold text-white disabled:opacity-50">Confirmar recusa</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>

        {lista && lista.paginas > 1 && f && (
          <nav aria-label="Páginas" className="flex items-center justify-center gap-3">
            <button type="button" disabled={f.pagina <= 1} onClick={() => irPara(f.pagina - 1)} className={botao}>Anterior</button>
            <span className="text-sm tabular-nums text-gray-600">{lista.pagina} de {lista.paginas}</span>
            <button type="button" disabled={f.pagina >= lista.paginas} onClick={() => irPara(f.pagina + 1)} className={botao}>Seguinte</button>
          </nav>
        )}
      </div>
    </>
  );
}
