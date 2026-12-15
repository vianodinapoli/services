import { BarraPlano, NotaExcesso } from '@/components/BarraPlano';
import { Suspense } from 'react';
import Link from 'next/link';
import { laravel } from '@/lib/laravel';
import { souGestor } from '@/lib/gestor';
import PageHeader from '@/components/PageHeader';
import AvisoPlaneada from '@/components/AvisoPlaneada';
import FlashToast from '@/components/FlashToast';
import AtualizarAuto from '@/components/AtualizarAuto';
import CamioesPorEnviar from '@/components/CamioesPorEnviar';
import LinhaCamiao from '@/components/LinhaCamiao';
import FormPesquisaAuto from '@/components/FormPesquisaAuto';
import { Icon } from '@/components/icons';
import PedirBalanco from '@/components/PedirBalanco';
import {
  fmt,
  type DischargeList,
  type Operation,
} from '@/lib/laravel-types';

type SP = Record<string, string | undefined>;
// rd e rf (relatório) ficam de fora de propósito: não devem ir para a lista.
const CHAVES = ['q', 'st', 'tr', 'at', 'de', 'ate', 'pp'];

/* ---------- Sistema de estilos (paleta FEM: slate + accent; verde/âmbar só para estado) ---------- */

const focoVisivel =
  'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-100 focus-visible:border-accent';

const campo =
  'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 ' +
  `transition-colors hover:border-slate-300 focus:border-accent focus:outline-none focus:ring-4 focus:ring-red-100 md:h-11 md:text-sm`;

const rotuloCampo = 'mb-1 block text-xs font-medium text-slate-500';

const cartao = 'rounded-lg border border-slate-200 bg-white';

const botaoEscuro =
  `h-10 shrink-0 rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:opacity-90 active:scale-[0.98] md:h-11 md:px-6 ${focoVisivel}`;

const botaoPagina =
  `flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] md:h-11 md:px-5 ${focoVisivel}`;

const botaoPaginaOff =
  'flex h-10 items-center rounded-lg border border-slate-200 bg-slate-100 px-4 text-sm text-slate-300 md:h-11 md:px-5';

const semBarra = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

function Titulo({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="font-display flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 md:text-xl">
        <span className="h-4 w-1 rounded-full bg-accent md:h-5" aria-hidden="true" />
        {children}
      </h2>
      {aside}
    </div>
  );
}

function IconeLupa() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/** Camião com um reboque (atrelado normal) ou com dois reboques (atrelado link). */
function IconeCamiao({ tipo, tamanho = 20 }: { tipo?: string | null; tamanho?: number }) {
  const link = tipo === 'link';
  const cor = link ? 'text-accent' : tipo === 'normal' ? 'text-slate-700' : 'text-slate-400';
  const texto = link ? 'Atrelado link' : tipo === 'normal' ? 'Atrelado normal' : 'Atrelado não definido';
  const largura = link ? Math.round((tamanho * 38) / 24) : tamanho;

  return (
    <svg
      role="img"
      aria-label={texto}
      width={largura}
      height={tamanho}
      viewBox={link ? '0 0 38 24' : '0 0 24 24'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${cor}`}
    >
      <title>{texto}</title>
      {link ? (
        <>
          <path d="M12 18V6a2 2 0 0 0-2-2H3a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
          <path d="M8 18h4" />
          <path d="M12 12h3" />
          <path d="M15 18h7" />
          <path d="M22 18h5" />
          <path d="M27 18h1" />
          <path d="M32 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 30.52 8H28" />
          <path d="M28 8v10" />
          <circle cx="6" cy="18" r="2" />
          <circle cx="18" cy="18" r="2" />
          <circle cx="30" cy="18" r="2" />
        </>
      ) : (
        <>
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
          <path d="M15 18H9" />
          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
          <circle cx="17" cy="18" r="2" />
          <circle cx="7" cy="18" r="2" />
        </>
      )}
    </svg>
  );
}

const numero = 'font-sans font-bold tabular-nums tracking-tight';

function paginas(atual: number, ultima: number): (number | '...')[] {
  const out: (number | '...')[] = [];
  const ini = Math.max(1, atual - 1);
  const fim = Math.min(ultima, atual + 1);
  if (ini > 1) out.push(1);
  if (ini > 2) out.push('...');
  for (let i = ini; i <= fim; i++) out.push(i);
  if (fim < ultima - 1) out.push('...');
  if (fim < ultima) out.push(ultima);
  return out;
}

export default async function OperacaoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SP>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const pagina = Math.max(1, parseInt(sp.pagina ?? '1', 10) || 1);

  const api = new URLSearchParams();
  CHAVES.forEach((k) => {
    if (sp[k]) api.set(k, sp[k] as string);
  });
  api.set('pagina', String(pagina));

  const [op, lista, podeEditar] = await Promise.all([
    laravel<Operation>(`/operations/${id}`),
    laravel<DischargeList>(`/operations/${id}/discharges?${api.toString()}`),
    souGestor(),
  ]);

  if (op.status === 'planned') {
    return (
      <>
        <PageHeader title={op.navio} subtitle={op.empresa} back="/operacoes" />
        <div className="p-4 md:p-6"><AvisoPlaneada data={op.data_chegada} /></div>
      </>
    );
  }

  const base = `/operacoes/${id}`;
  const href = (over: SP) => {
    const p = new URLSearchParams();
    Object.entries({ ...sp, ...over }).forEach(([k, v]) => {
      if (v) p.set(k, v);
    });
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };

  const pct = op.esperado_ton > 0 ? Math.min(100, Math.round((op.recebido_ton / op.esperado_ton) * 1000) / 10) : 0;
  const faltam = Math.max(0, op.esperado_ton - op.recebido_ton);
  // Descarregadas no porto: o que foi registado nos camiões (sacos × kg por saco do BL; granel em toneladas)
  const portoTon = op.items.reduce(
    (t, it) => t + (it.unidade === 'saco' ? (it.registado * (it.peso_unitario_kg || 0)) / 1000 : it.registado),
    0,
  );
  const pctPorto = op.esperado_ton > 0 ? Math.min(100, Math.round((portoTon / op.esperado_ton) * 1000) / 10) : 0;
  const { meta, contagens } = lista;
  const filtrosAvancados = !!(sp.tr || sp.at || sp.de || sp.ate);
  const filtrado = !!(sp.q || sp.st || filtrosAvancados);

  const abas = [
    { valor: '', rotulo: 'Todos', n: contagens.todos },
    { valor: 'por_confirmar', rotulo: 'Por confirmar', n: contagens.por_confirmar },
    { valor: 'loaded', rotulo: 'Carregados', n: contagens.loaded },
    { valor: 'in_transit', rotulo: 'Em trânsito', n: contagens.in_transit },
    { valor: 'weighing', rotulo: 'A pesar', n: contagens.weighing },
    { valor: 'confirmed', rotulo: 'Confirmados', n: contagens.confirmed },
  ];

  const por = (meta as any).por_pagina ?? lista.data.length;
  const de = (meta.pagina - 1) * por + 1;
  const ate = (meta.pagina - 1) * por + lista.data.length;


  const pendentes = op.pendentes_count > 0;

  return (
    <>
      <PageHeader title={op.navio} subtitle={op.empresa} back="/operacoes" />
      <Suspense fallback={null}>
        <FlashToast />
      </Suspense>
      <AtualizarAuto />

      {/* Botão suspenso: abre o formulário em modal */}
      <Link
        data-grava
        href={`${base}/novo`}
        scroll={false}
        aria-label="Registar novo camião"
        className={`fixed bottom-5 right-5 z-40 flex h-14 items-center gap-2 rounded-full bg-accent px-5 text-base font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:opacity-95 active:scale-95 sm:px-6 md:bottom-8 md:right-8 md:h-16 md:px-8 md:text-lg ${focoVisivel}`}
        style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <Icon name="plus" />
        <span className="hidden sm:inline">Registar novo camião</span>
      </Link>

      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 pb-28 pt-4 md:space-y-8 md:px-8 md:pt-6 xl:px-10">
        {/* Conferência (marcada na central): azul enquanto se confere, verde quando fica conferida */}
        {op.conferencia?.estado === 'em_curso' && (
          <div role="status" className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-blue-800">
            <Icon name="clipboard" className="h-6 w-6" />
            <div className="min-w-0">
              <div className="text-sm font-bold">Em conferência</div>
              <div className="text-xs text-blue-700">
                A descarga terminou e os números estão a ser conferidos na central{op.conferencia.em ? ` (desde ${op.conferencia.em})` : ''}.
              </div>
            </div>
          </div>
        )}
        {op.conferencia?.estado === 'concluida' && (
          <div role="status" className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
            <Icon name="check" className="h-6 w-6" />
            <div className="min-w-0">
              <div className="text-sm font-bold">Conferida</div>
              <div className="text-xs text-emerald-700">
                Os números desta descarga foram conferidos na central{op.conferencia.em ? ` em ${op.conferencia.em}` : ''}.
              </div>
            </div>
          </div>
        )}

        {/* Resumo */}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
          <div className={`${cartao} px-2.5 py-2 md:p-4`}>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-[10px] font-medium uppercase text-slate-500 md:text-xs md:tracking-wide">Recebido</div>
              <span className="text-[10px] font-semibold tabular-nums text-slate-500 md:text-xs">
                {pct}%
              </span>
            </div>
            <div className={`${numero} text-lg text-slate-900 md:text-2xl`}>{fmt(op.recebido_ton, 1)} t</div>
            <div
              className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100 md:h-1.5"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progresso da operação"
            >
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-1 truncate text-[10px] tabular-nums text-slate-500 md:text-xs">
              <span className="hidden md:inline">De {fmt(op.esperado_ton, 1)} t · </span>{op.recebido_ton > op.esperado_ton ? <span className="font-semibold text-violet-700">+{fmt(op.recebido_ton - op.esperado_ton, 1)} t a mais</span> : <>Faltam {fmt(faltam, 1)} t</>}
            </div>
          </div>

          <div className={`${cartao} px-2.5 py-2 md:p-4`}>
            <div className="flex items-baseline justify-between gap-2">
              <div className="truncate text-[10px] font-medium uppercase text-slate-500 md:text-xs md:tracking-wide">No porto</div>
              <span className="text-[10px] font-semibold tabular-nums text-slate-500 md:text-xs">
                {pctPorto}%
              </span>
            </div>
            <div className={`${numero} text-lg text-slate-900 md:text-2xl`}>{fmt(portoTon, 1)} t</div>
            <div
              className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100 md:h-1.5"
              role="progressbar"
              aria-valuenow={pctPorto}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Descarregado no porto"
            >
              <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${pctPorto}%` }} />
            </div>
            <div className="mt-1 truncate text-[10px] tabular-nums text-slate-500 md:text-xs">
              Sacos × kg do BL{portoTon > op.recebido_ton ? <> · {fmt(portoTon - op.recebido_ton, 1)} t por pesar</> : null}
            </div>
          </div>

          <div className={`${cartao} px-2.5 py-2 md:p-4`}>
            <div className="flex items-center gap-1 truncate text-[10px] font-medium uppercase text-slate-500 md:text-xs md:tracking-wide">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${pendentes ? 'bg-amber-500' : 'bg-emerald-500'}`}
                aria-hidden="true"
              />
              Por confirmar
            </div>
            <div className={`${numero} text-lg md:text-2xl ${pendentes ? 'text-amber-600' : 'text-slate-900'}`}>
              {op.pendentes_count}
            </div>
            <div className="truncate text-[10px] text-slate-500 md:text-xs">{pendentes ? 'A aguardar' : 'Tudo ok'}</div>
          </div>

          <div className={`${cartao} px-2.5 py-2 md:p-4`}>
            <div className="truncate text-[10px] font-medium uppercase text-slate-500 md:text-xs md:tracking-wide">Confirmados</div>
            <div className={`${numero} text-lg text-slate-900 md:text-2xl`}>{contagens.confirmed}</div>
            <div className="truncate text-[10px] text-slate-500 md:text-xs">
              De {contagens.todos} {contagens.todos === 1 ? 'camião' : 'camiões'}
            </div>
          </div>
        </div>

        {/* Plano por produto */}
        <section className="space-y-2">
          <Titulo>Plano por produto</Titulo>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:gap-3 xl:grid-cols-3 2xl:grid-cols-4">
            {op.items.map((it) => {
              const p = it.plano > 0 ? Math.round((it.registado / it.plano) * 1000) / 10 : 0;
              const mais = it.plano > 0 ? Math.max(0, it.registado - it.plano) : 0;
              return (
                <div key={it.id} className={`${cartao} px-3 py-2 md:p-4`}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">{it.nome}</span>
                    <span className="shrink-0 text-right tabular-nums leading-tight">
                      <span className="block text-xs font-semibold text-slate-500">{p}%</span>
                      {it.unidade === 'saco' && it.peso_unitario_kg > 0 ? (
                        <span
                          className="block text-[11px] font-medium text-slate-400 md:text-xs"
                          title={`${fmt(it.registado)} sacos × ${fmt(it.peso_unitario_kg)} kg`}
                        >
                          {fmt((it.registado * it.peso_unitario_kg) / 1000, 1)} t
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1 tabular-nums">
                    <span className="text-base font-bold tracking-tight text-slate-900 md:text-lg">{fmt(it.registado)}</span>
                    <span className="text-xs text-slate-500">
                      / {fmt(it.plano)} {it.unidade_label}
                    </span>
                  </div>
                  <div className="mt-1">
                    <BarraPlano valor={it.registado} plano={it.plano} altura="h-1 md:h-1.5" rotulo={`Progresso de ${it.nome}`} />
                  </div>
                  {mais > 0 ? (
                    <NotaExcesso mais={mais} unidade={it.unidade_label} />
                  ) : (
                    <p className="mt-0.5 text-[11px] tabular-nums text-slate-500 md:text-xs">
                      Saldo: {fmt(it.saldo)} {it.unidade_label}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Relatório de confirmados */}
        <section className="space-y-4">
          <Titulo>Relatório de confirmados</Titulo>
          <div className={`${cartao} p-3 md:p-5`}>
            <PedirBalanco
              operacaoId={id}
              navio={op.navio}
              empresa={op.empresa}
              deInicial={sp.rd}
              ateInicial={sp.rf}
              classes={{ campo, rotulo: rotuloCampo, botao: botaoEscuro }}
            />
          </div>
        </section>

        {/* Camiões */}
        <section className="space-y-5">
          <Titulo
            aside={
              op.camioes_distintos !== undefined && (
                <span
                  className="text-xs tabular-nums text-slate-500 md:text-sm"
                  title="Matrículas sem repetir: cada camião conta uma vez, mesmo com várias viagens"
                >
                  <b className="font-semibold text-slate-800">{op.camioes_distintos}</b>{' '}
                  {op.camioes_distintos === 1 ? 'camião diferente' : 'camiões diferentes'}
                  {op.camioes_count > op.camioes_distintos && ` · ${op.camioes_count} viagens`}
                </span>
              )
            }
          >
            Camiões
          </Titulo>

          {/* Separadores: numa linha com scroll no telemóvel, quebram linha a partir do tablet */}
          <nav
            aria-label="Filtrar por estado"
            className={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 ${semBarra}`}
          >
            {abas.map((a) => {
              const ativa = (sp.st ?? '') === a.valor;
              return (
                <Link
                  key={a.valor || 'todos'}
                  href={href({ st: a.valor || undefined, pagina: undefined })}
                  aria-current={ativa ? 'page' : undefined}
                  className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition active:scale-[0.97] md:h-10 md:px-4 md:text-sm ${focoVisivel} ${
                    ativa
                      ? 'border-accent bg-accent text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {a.rotulo}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      ativa ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {a.n}
                  </span>
                </Link>
              );
            })}
          </nav>

          <FormPesquisaAuto action={base} className="space-y-2">
            {sp.st && <input type="hidden" name="st" value={sp.st} />}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <IconeLupa />
                <input
                  type="search"
                  name="q"
                  defaultValue={sp.q}
                  placeholder="Pesquisar matrícula, motorista ou guia"
                  aria-label="Pesquisar camiões"
                  className={`${campo} pl-9`}
                />
              </div>
            </div>

            <details className={`group ${cartao} px-3 py-1 md:px-5 md:py-2`} open={filtrosAvancados}>
              <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between text-sm font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
                <span>
                  Mais filtros
                  <span className="ml-2 hidden text-sm font-normal text-slate-500 group-open:hidden sm:inline">
                    Transportadora, atrelado e datas
                  </span>
                </span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pb-2 pt-2 md:gap-4 md:pt-3 lg:grid-cols-4">
                <label className="block">
                  <span className={rotuloCampo}>Transportadora</span>
                  <select name="tr" defaultValue={sp.tr ?? ''} className={campo}>
                    <option value="">Todas</option>
                    {lista.transportadoras.map((t) => (
                      <option key={String(t)} value={String(t)}>
                        {String(t)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className={rotuloCampo}>Atrelado</span>
                  <select name="at" defaultValue={sp.at ?? ''} className={campo}>
                    <option value="">Todos</option>
                    <option value="normal">Normal</option>
                    <option value="link">Link</option>
                  </select>
                </label>
                <label className="block">
                  <span className={rotuloCampo}>De</span>
                  <input type="date" name="de" defaultValue={sp.de} className={campo} />
                </label>
                <label className="block">
                  <span className={rotuloCampo}>Até</span>
                  <input type="date" name="ate" defaultValue={sp.ate} className={campo} />
                </label>
              </div>
            </details>

            {filtrado && (
              <Link
                href={base}
                className={`inline-flex h-8 items-center rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-accent transition hover:bg-slate-50 active:scale-[0.98] md:h-9 md:text-sm ${focoVisivel}`}
              >
                Limpar filtros
              </Link>
            )}
          </FormPesquisaAuto>

          {/* Contagem e legenda dos ícones */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-sm tabular-nums text-slate-600" aria-live="polite">
              {meta.total === 0
                ? filtrado
                  ? 'Nenhum camião corresponde aos filtros.'
                  : 'Ainda não há camiões registados.'
                : `A mostrar ${de}–${ate} de ${meta.total}`}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-700">
              <span className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5">
                <IconeCamiao tipo="normal" tamanho={20} />
                Atrelado normal
              </span>
              <span className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5">
                <IconeCamiao tipo="link" tamanho={20} />
                Atrelado link
              </span>
            </div>
          </div>

          {/* Camiões registados neste tablet sem rede, ainda por enviar */}
          <CamioesPorEnviar operacaoId={op.id} />

          {/* Camiões: uma linha por camião, empilhadas */}
          <ul className="space-y-3">
            {lista.data.map((d) => (
              <LinhaCamiao
                key={d.id}
                camiao={d}
                operacaoId={op.id}
                podeEditar={true}
                editarHref={`${base}/camioes/${d.id}/editar`}
                icone={<IconeCamiao tipo={d.tipo_atrelado} tamanho={26} />}
              />
            ))}
          </ul>

          {/* Paginação */}
          {meta.ultima > 1 && (
            <nav aria-label="Paginação" className="flex flex-wrap items-center justify-center gap-2 pt-4 sm:gap-3">
              {meta.pagina > 1 ? (
                <Link href={href({ pagina: String(meta.pagina - 1) })} className={botaoPagina}>
                  Anterior
                </Link>
              ) : (
                <span className={botaoPaginaOff} aria-disabled="true">
                  Anterior
                </span>
              )}

              {/* Telemóvel: só "x / y". A partir de sm: números. */}
              <span className="px-2 text-sm font-medium tabular-nums text-slate-600 sm:hidden">
                {meta.pagina} / {meta.ultima}
              </span>

              <div className="hidden items-center gap-2 sm:flex sm:gap-3">
                {paginas(meta.pagina, meta.ultima).map((n, i) =>
                  n === '...' ? (
                    <span key={`e${i}`} className="px-1 text-slate-400" aria-hidden="true">
                      …
                    </span>
                  ) : (
                    <Link
                      key={n}
                      href={href({ pagina: n === 1 ? undefined : String(n) })}
                      aria-current={n === meta.pagina ? 'page' : undefined}
                      className={`flex h-10 min-w-10 items-center justify-center rounded-lg border px-2.5 text-sm font-medium tabular-nums transition active:scale-[0.97] md:h-11 md:min-w-11 ${focoVisivel} ${
                        n === meta.pagina
                          ? 'border-accent bg-accent text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {n}
                    </Link>
                  ),
                )}
              </div>

              {meta.pagina < meta.ultima ? (
                <Link href={href({ pagina: String(meta.pagina + 1) })} className={botaoPagina}>
                  Seguinte
                </Link>
              ) : (
                <span className={botaoPaginaOff} aria-disabled="true">
                  Seguinte
                </span>
              )}
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
