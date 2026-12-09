import { BarraPlano, NotaExcesso } from '@/components/BarraPlano';
import { fmt } from '@/lib/laravel-types';

import { Icon } from '@/components/icons';
/** Cores dos produtos, pela ordem do plano (iguais às da central). */
export const CORES_PRODUTO = ['#1d4ed8', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2'];

export type ProdutoPainel = {
  id: number | string;
  nome: string;
  /** 'saco' conta sacos × kg; outro valor já está em toneladas */
  unidade?: string | null;
  kg?: number | null;
  plano: number;
  porto: number;
  confirmado: number;
  falta: number;
  /** Quanto já foi lançado (para a %); por omissão = porto */
  lancado?: number;
};

export type KpiPainel = { rotulo: string; valor: string | number; sub?: string; cor: string };

const t1 = (v: number) => `${fmt(v, 1)} t`;
const emT = (p: ProdutoPainel, q: number) => (p.unidade === 'saco' ? (q * (p.kg ?? 0)) / 1000 : q);

function Par({ rotulo, n, cor = 'text-slate-900' }: { rotulo: string; n: number; cor?: string }) {
  return (
    <span className="whitespace-nowrap">
      <span className="text-slate-500">{rotulo}</span> <b className={`font-semibold tabular-nums ${cor}`}>{fmt(n)}</b>
    </span>
  );
}

/** Produtos (plano, porto, confirmado, falta) e barra total. Mesma lógica da central: t = sacos × kg do BL. */
export function ProdutosDescarga({
  produtos,
  descarregadoT,
  esperadoT,
  notaTotal,
}: {
  produtos: ProdutoPainel[];
  descarregadoT: number;
  esperadoT: number;
  notaTotal?: React.ReactNode;
}) {
  const pct = esperadoT > 0 ? (descarregadoT / esperadoT) * 100 : 0;
  const falta = Math.round((esperadoT - descarregadoT) * 1000) / 1000;

  return (
    <div className="@container space-y-3">
      <div className="grid grid-cols-1 gap-2 @xl:grid-cols-2 @5xl:grid-cols-3">
        {produtos.map((p, i) => {
          const cor = CORES_PRODUTO[i % CORES_PRODUTO.length];
          const lanc = p.lancado ?? p.porto;
          const pp = p.plano > 0 ? (lanc / p.plano) * 100 : 0;
          const mais = p.plano > 0 ? Math.max(0, lanc - p.plano) : 0;
          const saco = p.unidade === 'saco';
          return (
            <div key={p.id} className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: cor }} aria-hidden="true" />
                <span className="truncate text-sm font-semibold text-slate-900">{p.nome}</span>
                <span className="shrink-0 text-xs text-slate-400">{saco ? `${fmt(p.kg ?? 0)} kg` : 'granel'}</span>
                <span className="ml-auto shrink-0 text-xs font-medium tabular-nums text-slate-500">{fmt(pp, 0)}%</span>
              </div>
              <div className="mt-1.5">
                <BarraPlano valor={lanc} plano={p.plano} cor={cor} rotulo={`Lançado de ${p.nome}`} />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                <Par rotulo="Plano" n={p.plano} />
                <Par rotulo="Porto" n={p.porto} />
                <Par rotulo="Conf." n={p.confirmado} cor="text-emerald-700" />
                <Par rotulo="Falta" n={Math.max(0, p.falta)} cor={p.falta > 0 ? 'text-red-600' : 'text-emerald-700'} />
              </div>
              <NotaExcesso mais={mais} unidade={saco ? 'sacos' : 't'} />
              {saco && (
                <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] tabular-nums text-slate-400">
                  <span>Porto {t1(emT(p, p.porto))}</span>
                  <span>Conf. {t1(emT(p, p.confirmado))}</span>
                  <span>Falta {t1(emT(p, p.falta))}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <BarraPlano
          valor={descarregadoT}
          plano={esperadoT}
          altura="h-1.5"
          classeCor="bg-gradient-to-r from-blue-700 to-sky-400"
          rotulo="Progresso da descarga"
        />
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
          <span className="text-slate-600">
            <b className="font-semibold text-slate-900">{t1(descarregadoT)}</b> descarregadas de {t1(esperadoT)}{' '}
            <span className="tabular-nums text-slate-500">({fmt(pct, 1)}%)</span>
          </span>
          <span className={`font-medium ${falta > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
            {falta > 0 ? `Faltam ${t1(falta)}` : 'Quantidade completa'}
          </span>
        </div>
        {falta < 0 && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
            <Icon name="plus" className="h-3 w-3" />
            Carga a mais: +{t1(-falta)} acima do esperado
          </span>
        )}
        <p className="mt-0.5 text-[11px] text-slate-400">Toneladas = sacos × kg por saco do BL</p>
        {notaTotal && <div className="mt-1 text-xs text-slate-600">{notaTotal}</div>}
      </div>
    </div>
  );
}

/** Contadores com a cor de cada estado na margem esquerda, sem sombra. */
export function KpisDescarga({ kpis }: { kpis: KpiPainel[] }) {
  return (
    <div className="@container">
      <div className="grid grid-cols-3 gap-2 @3xl:grid-cols-6">
        {kpis.map((k) => (
          <div
            key={k.rotulo}
            className="min-w-0 rounded-lg border border-l-[3px] border-slate-200 bg-white px-2.5 py-2"
            style={{ borderLeftColor: k.cor }}
          >
            <div className="truncate text-[10px] font-medium uppercase tracking-wide text-slate-500">{k.rotulo}</div>
            <div className="truncate text-lg font-semibold tabular-nums leading-6" style={{ color: k.cor }}>
              {k.valor}
            </div>
            {k.sub && <div className="truncate text-[10px] text-slate-400">{k.sub}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Produtos + barra total dentro de um cartão, seguidos dos contadores. */
export default function PainelDescarga(props: {
  produtos: ProdutoPainel[];
  descarregadoT: number;
  esperadoT: number;
  notaTotal?: React.ReactNode;
  kpis: KpiPainel[];
}) {
  return (
    <div className="space-y-2">
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <ProdutosDescarga {...props} />
      </div>
      <KpisDescarga kpis={props.kpis} />
    </div>
  );
}
