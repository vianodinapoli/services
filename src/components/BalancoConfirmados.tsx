import { fmt, type RelatorioConfirmados } from '@/lib/laravel-types';

/** '2026-11-20T12:30' -> '20/11/2026 12:30' */
function dataHora(v: string) {
  const [d, h = ''] = v.split('T');
  const [a, m, dia] = d.split('-');
  return `${dia}/${m}/${a} ${h.slice(0, 5)}`;
}

function Linha({
  rotulo,
  valor,
  forte,
  tom = 'normal',
}: {
  rotulo: string;
  valor: string | number | null | undefined;
  forte?: boolean;
  tom?: 'normal' | 'alerta' | 'ok';
}) {
  const cor = tom === 'alerta' ? 'text-red-600' : tom === 'ok' ? 'text-emerald-600' : 'text-slate-900';
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="text-sm text-slate-600">{rotulo}</span>
      <span
        className={`whitespace-nowrap tabular-nums ${forte ? 'text-base font-bold' : 'text-sm font-semibold'} ${cor}`}
      >
        {valor ?? '—'}
      </span>
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <h3 className="border-b border-slate-200 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {titulo}
      </h3>
      <div className="divide-y divide-slate-100">{children}</div>
    </section>
  );
}

const CORES = ['#1d4ed8', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2'];

/** Plano por produto no intervalo, como no cabeçalho da operação na central. */
function Produtos({ r }: { r: RelatorioConfirmados }) {
  const produtos = r.produtos ?? [];
  const plano = r.plano_ton ?? 0;
  const acum = r.acumulado_ton ?? 0;
  const pct = plano > 0 ? (acum / plano) * 100 : 0;
  const faltaT = Math.round((plano - acum) * 1000) / 1000;
  const dif =
    r.toneladas != null && r.recebido_plano_ton
      ? Math.round((r.toneladas - r.recebido_plano_ton) * 1000) / 1000
      : null;
  const difPct = dif != null && r.recebido_plano_ton ? (dif / r.recebido_plano_ton) * 100 : null;

  return (
    <section className="col-span-full space-y-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <h3 className="border-b border-slate-200 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        Por produto (sacos × kg do BL)
      </h3>

      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {produtos.map((p, i) => {
          const cor = CORES[i % CORES.length];
          const pp = p.plano ? Math.min(100, Math.round(((p.porto_acumulado ?? 0) / p.plano) * 100)) : 0;
          const saco = p.unidade === 'saco';
          const falta = p.falta ?? 0;
          return (
            <div key={p.id ?? p.nome} className="rounded-xl border border-slate-200 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: cor }} />
                <span className="font-semibold text-slate-900">{p.nome}</span>
                <span className="text-sm text-slate-400">{saco ? `${fmt(p.kg_unidade ?? 0)} kg` : 'granel'}</span>
                <span className="ml-auto text-sm font-semibold tabular-nums text-slate-600">{pp}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full" style={{ width: `${pp}%`, background: cor }} />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-slate-500">
                <span>Plano <b className="text-slate-900">{fmt(p.plano ?? 0)}</b></span>
                <span>Porto <b className="text-slate-900">{fmt(p.porto ?? 0)}</b></span>
                <span>Conf. <b className="text-emerald-600">{fmt(p.quantidade)}</b></span>
                <span>
                  Falta <b className={falta > 0 ? 'text-red-600' : 'text-emerald-600'}>{fmt(falta)}</b>
                </span>
              </div>
              {saco && (
                <p className="mt-1.5 text-xs tabular-nums text-slate-400">
                  No intervalo: porto {fmt(p.porto ?? 0)} × {fmt(p.kg_unidade ?? 0)} kg = {fmt(p.porto_ton ?? 0, 1)} t
                  {' · '}conf. {fmt(p.quantidade)} × {fmt(p.kg_unidade ?? 0)} kg = {fmt((p.peso_kg ?? 0) / 1000, 1)} t
                </p>
              )}
            </div>
          );
        })}
      </div>

      {plano > 0 && (
        <div className="space-y-1.5">
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-700 to-cyan-400"
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
          <p className="text-sm text-slate-700">
            <b>{fmt(r.porto_ton ?? 0, 1)} t</b> descarregadas no intervalo ·{' '}
            <b>{fmt(acum, 1)} t</b> no total de {fmt(plano, 1)} t esperadas ({fmt(pct, 1)}%)
          </p>
          <p className={`text-sm font-semibold ${faltaT > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
            {faltaT > 0
              ? `⌛ Faltam ${fmt(faltaT, 1)} t`
              : faltaT < 0
                ? `Excesso de ${fmt(Math.abs(faltaT), 1)} t`
                : 'Quantidade completa'}
          </p>
          {dif != null && difPct != null && (
            <p className="text-xs text-slate-500">
              Confirmado no intervalo: {fmt(r.recebido_plano_ton ?? 0, 1)} t pelo plano · {fmt(r.toneladas ?? 0, 1)} t
              na balança (
              <span className={Math.abs(difPct) <= 2 ? 'text-emerald-600' : 'text-red-600'}>
                {dif > 0 ? '+' : dif < 0 ? '−' : ''}
                {fmt(Math.abs(dif), 1)} t, {fmt(Math.abs(difPct), 1)}%
              </span>
              )
            </p>
          )}
        </div>
      )}
    </section>
  );
}

const ton = (v?: number | null) => (v == null ? null : `${fmt(v, 1)} t`);

/**
 * Responsivo pela largura do próprio cartão (não do ecrã):
 * a grelha cria as colunas que cabem, cada uma com pelo menos 220px.
 */
export default function BalancoConfirmados({
  relatorio,
  navio,
  empresa,
  de,
  ate,
  geradoEm,
}: {
  relatorio: RelatorioConfirmados;
  navio: string;
  empresa?: string | null;
  de: string;
  ate: string;
  geradoEm: string;
}) {
  const r = relatorio;
  const atrasados = r.atrasados ?? null;
  const divergencias = r.divergencias ?? null;
  const semAlertas = atrasados === 0 && divergencias === 0;
  // Diferença entre a carga esperada e a confirmada na balança (negativa = excesso)
  const falta =
    r.esperada_ton != null && r.toneladas != null
      ? Math.round((r.esperada_ton - r.toneladas) * 1000) / 1000
      : null;

  return (
    <article
      id="balanco-confirmados"
      className="mx-auto w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-300 bg-slate-50 shadow-sm"
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 bg-slate-900 px-4 py-3 text-white">
        <div className="min-w-0">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
            Balanço de confirmados
          </h3>
          <p className="mt-0.5 text-xl font-bold leading-tight">{navio}</p>
          {empresa && <p className="text-sm text-slate-300">{empresa}</p>}
        </div>
        <p className="text-sm font-semibold text-slate-100">
          <span className="whitespace-nowrap">{dataHora(de)}</span>
          <span className="px-1.5 text-slate-400">→</span>
          <span className="whitespace-nowrap">{dataHora(ate)}</span>
        </p>
      </header>

      <div
        className="grid gap-3 p-3"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
      >
        {r.produtos && r.produtos.length > 0 && <Produtos r={r} />}

        <Bloco titulo="Resumo (camiões)">
          <Linha rotulo="Carregados" valor={r.carregados} />
          <Linha rotulo="Em trânsito" valor={r.em_transito} />
          <Linha rotulo="A pesar" valor={r.a_pesar} />
          <Linha rotulo="Confirmados" valor={r.camioes} forte />
        </Bloco>

        <Bloco titulo="Carga">
          <Linha rotulo="Esperada" valor={ton(r.esperada_ton)} />
          <Linha rotulo="Confirmada" valor={ton(r.toneladas)} forte />
          {falta != null && (
            <Linha
              rotulo={falta < 0 ? 'Excesso' : 'Em falta'}
              valor={ton(Math.abs(falta))}
              forte
              tom={falta > 0 ? 'alerta' : 'ok'}
            />
          )}
          <Linha rotulo="Em trânsito" valor={ton(r.em_transito_ton)} />
        </Bloco>

        <Bloco titulo="Alertas">
          {semAlertas ? (
            <Linha rotulo="Sem atrasados nem divergências" valor="OK" tom="ok" />
          ) : (
            <>
              <Linha
                rotulo="Camiões atrasados"
                valor={atrasados}
                forte
                tom={atrasados && atrasados > 0 ? 'alerta' : 'normal'}
              />
              <Linha
                rotulo="Camiões com divergência"
                valor={divergencias}
                forte
                tom={divergencias && divergencias > 0 ? 'alerta' : 'normal'}
              />
            </>
          )}
        </Bloco>
      </div>

      <footer className="border-t border-slate-200 bg-white px-4 py-2 text-xs text-slate-500">
        Gerado em {geradoEm}
      </footer>
    </article>
  );
}