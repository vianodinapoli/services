import { fmt, type RelatorioConfirmados } from '@/lib/laravel-types';
import PainelDescarga from './PainelDescarga';

/** '2026-11-20T12:30' -> '20/11/2026 12:30' */
function dataHora(v: string) {
  const [d, h = ''] = v.split('T');
  const [a, m, dia] = d.split('-');
  return `${dia}/${m}/${a} ${h.slice(0, 5)}`;
}

const ton = (v?: number | null) => (v == null ? null : `${fmt(v, 1)} t`);

/** Balanço do intervalo escolhido, com o mesmo painel (pequeno) da operação. */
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
  // Balança (líquido) contra o confirmado pelo BL (sacos × kg), no intervalo
  const dif =
    r.toneladas != null && r.recebido_plano_ton
      ? Math.round((r.toneladas - r.recebido_plano_ton) * 1000) / 1000
      : null;
  const difPct = dif != null && r.recebido_plano_ton ? (dif / r.recebido_plano_ton) * 100 : null;

  return (
    <article
      id="balanco-confirmados"
      className="mx-auto w-full max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
    >
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 bg-slate-900 px-3 py-2 text-white">
        <div className="min-w-0">
          <h3 className="font-display text-[10px] font-bold uppercase tracking-wider text-slate-300">
            Balanço de confirmados
          </h3>
          <p className="text-base font-bold leading-tight">{navio}</p>
          {empresa && <p className="truncate text-[11px] text-slate-300">{empresa}</p>}
        </div>
        <p className="text-[12px] font-semibold text-slate-100">
          <span className="whitespace-nowrap">{dataHora(de)}</span>
          <span className="px-1.5 text-slate-400">→</span>
          <span className="whitespace-nowrap">{dataHora(ate)}</span>
        </p>
      </header>

      <div className="space-y-2 p-2.5">
        <PainelDescarga
          produtos={(r.produtos ?? []).map((p, i) => ({
            id: p.id ?? i,
            nome: p.nome,
            unidade: p.unidade,
            kg: p.kg_unidade,
            plano: p.plano ?? 0,
            porto: p.porto ?? 0,
            confirmado: p.quantidade,
            falta: p.falta ?? 0,
            lancado: p.porto_acumulado ?? p.porto ?? 0,
          }))}
          descarregadoT={r.acumulado_ton ?? 0}
          esperadoT={r.plano_ton || r.esperada_ton || 0}
          notaTotal={
            <>
              No intervalo: <b className="text-slate-700">{ton(r.porto_ton ?? 0)}</b> lançadas no porto ·{' '}
              <b className="text-slate-700">{ton(r.recebido_plano_ton ?? 0)}</b> confirmadas pelo BL ·{' '}
              <b className="text-slate-700">{ton(r.toneladas)}</b> na balança
              {dif != null && difPct != null && (
                <span className={Math.abs(difPct) <= 2 ? 'text-emerald-600' : 'text-red-600'}>
                  {' '}({dif > 0 ? '+' : dif < 0 ? '−' : ''}{fmt(Math.abs(dif), 1)} t, {fmt(Math.abs(difPct), 1)}%)
                </span>
              )}
            </>
          }
          kpis={[
            { rotulo: 'Carregado', valor: r.carregados ?? 0, sub: 'Agora no porto', cor: '#ea580c' },
            { rotulo: 'Em trânsito', valor: r.em_transito ?? 0, sub: ton(r.em_transito_ton) ?? 'Agora', cor: '#0891b2' },
            { rotulo: 'A pesar', valor: r.a_pesar ?? 0, sub: 'Agora', cor: '#ca8a04' },
            { rotulo: 'Confirmados', valor: r.camioes, sub: 'No intervalo', cor: '#15803d' },
            {
              rotulo: 'Alertas',
              valor: semAlertas ? 'OK' : (atrasados ?? 0) + (divergencias ?? 0),
              sub: semAlertas ? 'Sem ocorrências' : `Atrasados ${atrasados ?? 0} · Divergências ${divergencias ?? 0}`,
              cor: semAlertas ? '#059669' : '#dc2626',
            },
            { rotulo: 'Peso líq.', valor: ton(r.toneladas) ?? '—', sub: 'No intervalo', cor: '#ea580c' },
          ]}
        />
      </div>

      <footer className="border-t border-slate-200 bg-white px-3 py-1.5 text-[11px] text-slate-500">
        Gerado em {geradoEm}
      </footer>
    </article>
  );
}