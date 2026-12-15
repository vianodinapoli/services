'use client';

import { useEffect, useRef, useState, useTransition, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DetalheCamiao from '@/components/DetalheCamiao';
import FeitoAnimado from '@/components/FeitoAnimado';
import { fmt, STATUS_COLOR, STATUS_LABEL, type DischargeList } from '@/lib/laravel-types';
import { horaMaputo } from '@/lib/tempos';
import { registarNaFila } from '@/lib/offline';
import { urlEditar, urlSaidaPorto, useFila } from '@/lib/useFila';

type Camiao = DischargeList['data'][number];

/** O deslize só vale depois de passar 35% da largura da linha (mínimo 110 px): evita toques por engano. */
const LIMIAR_MIN = 110;
const LIMIAR_REL = 0.35;

/** Cores do atraso: iguais às do sinal da central (nivelAtraso do Laravel). */
const COR_ATRASO: Record<string, { bg: string; rotulo: string }> = {
  ok: { bg: 'bg-emerald-500', rotulo: 'Dentro do prazo' },
  warn: { bg: 'bg-orange-500', rotulo: 'Atenção ao prazo' },
  danger: { bg: 'bg-red-600', rotulo: 'Atrasado' },
};

export default function LinhaCamiao({
  camiao: d,
  operacaoId,
  icone,
  podeEditar = false,
  editarHref,
}: {
  camiao: Camiao;
  operacaoId: number;
  icone: ReactNode;
  /** true só para o role "gestor" (decidido no servidor, em page.tsx). */
  podeEditar?: boolean;
  editarHref?: string;
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [dx, setDx] = useState(0);
  const [arrastando, setArrastando] = useState(false);
  const [passou, setPassou] = useState(false);
  const dxRef = useRef(0);
  const [verDetalhe, setVerDetalhe] = useState(false);
  const moveu = useRef(false); // houve arrasto: o toque não abre os detalhes
  const inicio = useRef<{ x: number; y: number; id: number; largura: number; ativo: boolean } | null>(null);

  // Acções deste camião guardadas no tablet e ainda não enviadas (sem rede)
  const fila = useFila();
  const saidaNaFila = fila.find((i) => i.url === urlSaidaPorto(d.id));
  const edicaoNaFila = fila.find((i) => i.url === urlEditar(d.id));
  // Saída do porto feita sem rede: o camião já conta como em trânsito neste tablet
  const status = saidaNaFila && d.status === 'loaded' ? 'in_transit' : d.status;

  const ocupado = enviando || pendente || feito;
  // Só um camião "Carregado" pode ser deslizado (2.º agente: saiu do porto).
  // A chegada à balança e a saída da descarga são automáticas, feitas pela pesagem.
  const carregado = status === 'loaded';
  const podeDeslizar = carregado && !ocupado;

  // Quando o estado muda (depois de actualizar a lista), a linha volta à posição normal.
  useEffect(() => {
    dxRef.current = 0;
    setDx(0);
    setPassou(false);
    setErro(null);
  }, [status]);

  function repor() {
    dxRef.current = 0;
    setDx(0);
    setPassou(false);
  }

  async function registarSaidaPorto() {
    if (ocupado) return;
    setErro(null);
    setEnviando(true);
    try {
      // Fica primeiro no tablet, com a hora do deslize; sem rede é enviado quando ela voltar
      const r = await registarNaFila(
        urlSaidaPorto(d.id),
        { em: new Date().toISOString() },
        `${d.matricula} · saiu do porto`,
        operacaoId,
      );
      repor();
      if (r.r === 'ok') {
        // Mostra a animação "Em trânsito!" e só actualiza a lista quando ela acabar
        setFeito(true);
      } else if (r.r === 'sessao') {
        router.push('/login'); // fica na fila e é enviado depois de entrar
      } else if (r.r === 'rejeitado') {
        setErro(r.erros?.status?.[0] ?? r.msg ?? 'Não foi possível registar a saída do porto.');
        iniciar(() => router.refresh());
      }
      // offline: ficou guardado; a linha mostra «por enviar» até seguir para o servidor
    } catch {
      setErro('Não foi possível registar a saída do porto. Tente de novo.');
      repor();
    } finally {
      setEnviando(false);
    }
  }

  function aoPressionar(e: ReactPointerEvent<HTMLDivElement>) {
    moveu.current = false;
    if (!podeDeslizar) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    inicio.current = { x: e.clientX, y: e.clientY, id: e.pointerId, largura: e.currentTarget.offsetWidth, ativo: false };
  }

  function aoMover(e: ReactPointerEvent<HTMLDivElement>) {
    const i = inicio.current;
    if (!i || e.pointerId !== i.id) return;
    const mx = e.clientX - i.x;
    const my = e.clientY - i.y;

    if (!i.ativo) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      // Movimento vertical ou para a esquerda: não é um deslize, deixa a página rolar.
      if (Math.abs(my) > Math.abs(mx) || mx < 0) {
        inicio.current = null;
        return;
      }
      i.ativo = true;
      moveu.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setArrastando(true);
    }

    const v = Math.max(0, Math.min(mx, i.largura));
    dxRef.current = v;
    setDx(v);
    setPassou(v >= Math.max(LIMIAR_MIN, i.largura * LIMIAR_REL));
  }

  function aoSoltar() {
    const i = inicio.current;
    inicio.current = null;
    if (!i || !i.ativo) return;
    setArrastando(false);
    if (dxRef.current >= Math.max(LIMIAR_MIN, i.largura * LIMIAR_REL)) {
      void registarSaidaPorto();
    } else {
      repor();
    }
  }

  function aoCancelar() {
    inicio.current = null;
    setArrastando(false);
    repor();
  }

  // Tocar na linha abre os detalhes (como o olho). Não conta: arrastar, botões e ligações,
  // nem cliques que vêm do próprio modal (o React passa-os pelo portal até aqui).
  function abrirPelaLinha(e: ReactMouseEvent<HTMLDivElement>) {
    if (moveu.current || ocupado) return;
    const alvo = e.target as HTMLElement;
    if (!e.currentTarget.contains(alvo)) return;
    if (alvo.closest('a, button, input, select, textarea, label')) return;
    setVerDetalhe(true);
  }

  const horaBase = horaMaputo(d.carregado_em) ?? d.hora_saida_porto;

  // Tipo de atrelado (só mostrado como etiqueta no telemóvel)
  const tipoLabel = d.tipo_atrelado ? (d.tipo_atrelado === 'link' ? 'Link' : 'Normal') : '';

  // Tipo de carga (alta/baixa) por baixo do ícone; no telemóvel, mais de 5 letras leva reticências
  const carga = (d.tipo_carga ?? '').trim().toUpperCase();
  const cargaCurta = carga.length > 5 ? `${carga.slice(0, 5)}…` : carga;
  // Fundo leve conforme a carga: alta = laranja, baixa = azul, outra = cinzento
  const corCarga = carga.startsWith('ALT')
    ? 'bg-orange-100 text-orange-800'
    : carga.startsWith('BAI')
      ? 'bg-sky-100 text-sky-800'
      : 'bg-slate-100 text-slate-700';

  // Atraso até à balança (calculado no Laravel: nivelAtraso). Carregado ainda não tem atraso.
  const {
    nivel_atraso: nivel,
    atraso_minutos: minAtraso,
    atraso_motivo: motivoAtraso,
  } = d as Camiao & {
    nivel_atraso?: string | null;
    atraso_minutos?: number | null;
    atraso_motivo?: string | null;
  };
  const corAtraso = nivel ? COR_ATRASO[nivel] : undefined;
  const textoAtraso = corAtraso
    ? `${corAtraso.rotulo}${minAtraso ? ` (${minAtraso} min)` : ''}${motivoAtraso ? `: ${motivoAtraso}` : ''}`
    : '';

  return (
    <li className="relative overflow-hidden rounded-lg">
      {carregado && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center rounded-lg bg-emerald-600 px-5 text-base font-bold text-white"
        >
          {ocupado ? 'A registar…' : passou ? 'Solte para confirmar: saiu do porto' : 'Saiu do porto'}
        </div>
      )}

      <div
        onPointerDown={aoPressionar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoCancelar}
        onClick={abrirPelaLinha}
        style={{
          transform: `translateX(${dx}px)`,
          transition: arrastando ? 'none' : 'transform 200ms ease',
          touchAction: podeDeslizar ? 'pan-y' : undefined,
        }}
        className={`relative flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-slate-200 bg-white px-3 py-3 transition-colors hover:border-slate-300 md:flex-nowrap md:gap-4 md:px-4 md:py-2 ${
          podeDeslizar ? 'select-none' : ''
        } ${ocupado ? 'opacity-70' : ''}`}
      >
        {/* Ícone do camião (+ etiqueta Link/Normal só no telemóvel e tipo de carga) */}
        <div className="flex shrink-0 flex-col items-center gap-1">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 md:w-14">{icone}</div>
          {tipoLabel && (
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 md:hidden">
              {tipoLabel}
            </span>
          )}
          {carga && (
            <span
              title={carga}
              className={`max-w-[4.5rem] truncate rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide md:max-w-[7rem] ${corCarga}`}
            >
              <span className="md:hidden">{cargaCurta}</span>
              <span className="hidden md:inline">{carga}</span>
            </span>
          )}
        </div>

        {/* Identificação (largura mínima: as etiquetas não passam por cima das colunas) */}
        <div className="min-w-0 flex-1 md:min-w-[8rem] lg:min-w-[10rem]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="whitespace-nowrap text-xl font-bold tracking-tight text-slate-900 md:text-lg">
              {d.matricula}
            </span>
            <span
              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLOR[status]}`}
            >
              {STATUS_LABEL[status]}
            </span>
            {[saidaNaFila, edicaoNaFila].map(
              (it) =>
                it && (
                  <PorEnviar key={it.uuid} erro={it.estado === 'erro' ? it.erro : undefined} texto={it === edicaoNaFila ? 'Edição por enviar' : 'Por enviar'} />
                ),
            )}
            {d.lancado_central && (
              <span title="Lançado directamente da Central, sem saída do porto" className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                Lançado da central
              </span>
            )}
            {corAtraso && (
              <span className="flex items-center gap-1.5 whitespace-nowrap" title={textoAtraso}>
                <span
                  role="img"
                  aria-label={textoAtraso}
                  className={`h-4 w-4 rounded-full shadow ring-2 ring-white md:h-3.5 md:w-3.5 ${corAtraso.bg}`}
                />
                {minAtraso != null && minAtraso > 0 && (
                  <span className="text-sm font-semibold text-slate-600 md:text-xs">{minAtraso} min</span>
                )}
              </span>
            )}
          </div>

          {/* Telemóvel: motorista e transportadora, cada um na sua linha */}
          <div className="mt-1 md:hidden">
            <p className="truncate text-[15px] font-semibold text-slate-800">{d.motorista}</p>
            <p className="truncate text-sm text-slate-500">{d.transportadora}</p>
          </div>

          {/* Tablet e computador: tudo numa linha */}
          <p className="hidden truncate text-sm text-slate-600 md:block">
            {d.motorista} · {d.transportadora}
            {/* tablet ao alto: a guia vem aqui, a coluna só aparece com mais largura */}
            <span className="lg:hidden"> · Guia {d.numero_guia}</span>
          </p>

          {carregado && (
            <p className="mt-1 text-xs font-semibold text-emerald-700 md:mt-0.5">
              Deslize para a direita: saiu do porto →
            </p>
          )}
        </div>

        {/* Colunas de tablet e computador */}
        <div className="hidden w-28 shrink-0 lg:block">
          <div className="text-xs font-medium text-slate-500">Guia</div>
          <div className="truncate text-sm font-semibold text-slate-900">{d.numero_guia}</div>
        </div>

        <div className="hidden w-36 shrink-0 xl:block">
          <div className="text-xs font-medium text-slate-500">Data e hora</div>
          <div className="whitespace-nowrap text-sm font-semibold text-slate-900">
            {d.data}
            {horaBase ? ` ${horaBase}` : ''}
          </div>
        </div>

        <div className="hidden w-16 shrink-0 text-right lg:block">
          <div className="text-xs font-medium text-slate-500">Sacos</div>
          <div className="text-sm font-semibold text-slate-900">{d.total_sacos}</div>
        </div>

        <div className="hidden w-28 shrink-0 text-right md:block">
          <div className="text-lg font-bold tracking-tight text-slate-900">{fmt(d.peso_total_estimado, 0)} kg</div>
          <div className="text-xs font-medium text-slate-500">Estimado</div>
        </div>

        {/* Botões: empilhados no telemóvel e no tablet ao alto, lado a lado com mais largura */}
        <div className="flex shrink-0 flex-col gap-2 lg:flex-row lg:gap-4">
          {/* Editar: só gestor */}
          {podeEditar && editarHref && (
            <Link
              data-grava
              href={editarHref}
              scroll={false}
              aria-label={`Editar camião ${d.matricula}`}
              title="Editar registo"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-100 md:h-12 md:w-12"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </Link>
          )}

          <DetalheCamiao
            camiao={d}
            href={`/operacoes/${operacaoId}/camioes/${d.id}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50 active:bg-slate-100 md:h-12 md:w-12"
            aberto={verDetalhe}
            onAbertoChange={setVerDetalhe}
          />
        </div>

        {/* Telemóvel: faixa de baixo com Guia, Hora e Sacos */}
        <dl className="order-last grid w-full grid-cols-3 gap-2 border-t border-slate-100 pt-2 md:hidden">
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-500">Guia</dt>
            <dd className="truncate text-[15px] font-bold text-slate-900">{d.numero_guia}</dd>
          </div>
          <div className="min-w-0 text-center">
            <dt className="text-[11px] font-medium text-slate-500">Hora</dt>
            <dd className="text-[15px] font-bold text-slate-900">{horaBase ?? '—'}</dd>
          </div>
          <div className="min-w-0 text-right">
            <dt className="text-[11px] font-medium text-slate-500">Sacos</dt>
            <dd className="text-[15px] font-bold text-slate-900">{d.total_sacos}</dd>
          </div>
        </dl>
      </div>

      {erro && (
        <p role="alert" className="rounded-b-xl bg-red-50 px-4 py-2 text-sm font-medium text-red-700">
          {erro}
        </p>
      )}

      {/* Animação no centro do ecrã (portal: escapa ao overflow-hidden e ao translateX da linha) */}
      {feito &&
        typeof document !== 'undefined' &&
        createPortal(
          <FeitoAnimado
            titulo="Em trânsito!"
            subtitulo={`${d.matricula} saiu do porto`}
            onFim={() => {
              setFeito(false);
              iniciar(() => router.refresh());
            }}
          />,
          document.body,
        )}
    </li>
  );
}
/** Etiqueta das acções guardadas no tablet que ainda não chegaram ao servidor. */
export function PorEnviar({ texto = 'Por enviar', erro }: { texto?: string; erro?: string }) {
  return (
    <span
      title={erro ? `Não enviado: ${erro}` : 'Guardado no tablet. É enviado sozinho quando houver rede.'}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        erro ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-800'
      }`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
        {erro ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </>
        ) : (
          <>
            <path d="M7 18a4.5 4.5 0 0 1-.5-8.97A6 6 0 0 1 18 8.5a4 4 0 0 1 0 8" />
            <path d="M12 12v6M9.5 15.5 12 18l2.5-2.5" />
          </>
        )}
      </svg>
      {erro ? 'Não enviado' : texto}
    </span>
  );
}
