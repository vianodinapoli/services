import { laravel } from '@/lib/laravel';
import PageHeader from '@/components/PageHeader';
import { Icon } from '@/components/icons';
import { fmt, type ResumoArquivada } from '@/lib/laravel-types';

const cartao = 'rounded-xl border border-slate-200 bg-white';
const numero = 'font-sans font-bold tabular-nums tracking-tight';

const data = (iso: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');
const dataHora = (iso: string | null) => (iso ? `${data(iso)} ${iso.slice(11, 16)}` : '—');
const minutos = (m: number | null) => (m === null ? '—' : m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`);

function Titulo({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 md:text-xl">
      <span className="h-4 w-1 rounded-full bg-accent md:h-5" aria-hidden="true" />
      {children}
    </h2>
  );
}

function Kpi({ rotulo, valor, sub, cor = 'text-slate-900', ponto }: { rotulo: string; valor: React.ReactNode; sub?: React.ReactNode; cor?: string; ponto?: string }) {
  return (
    <div className={`${cartao} px-3 py-2.5 md:p-4`}>
      <div className="flex items-center gap-1.5 truncate text-[10px] font-medium uppercase text-slate-500 md:text-xs md:tracking-wide">
        {ponto && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${ponto}`} aria-hidden="true" />}
        {rotulo}
      </div>
      <div className={`${numero} mt-0.5 text-lg md:text-2xl ${cor}`}>{valor}</div>
      {sub && <div className="truncate text-[11px] text-slate-500 md:text-xs">{sub}</div>}
    </div>
  );
}

export default async function ResumoArquivadaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const op = await laravel<ResumoArquivada>(`/operations-arquivadas/${id}`);
  const r = op.resumo;
  const falta = r.falta_ton;
  const sub = [op.empresa, op.bl ? `BL ${op.bl}` : null, op.factura ? `Factura ${op.factura}` : null].filter(Boolean).join(' · ');

  return (
    <>
      <PageHeader title={op.navio} subtitle={sub} back="/operacoes/arquivadas" />

      <div className="space-y-6 p-4 md:p-6">
        {/* Faixa: arquivada / conferida */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
            <Icon name="archive" className="h-4 w-4" />
            Arquivada em {dataHora(op.arquivada_em)}
            {op.arquivada_por ? <span className="font-normal text-slate-500">por {op.arquivada_por}</span> : null}
          </span>
          {op.conferencia?.estado === 'concluida' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Icon name="check" className="h-3.5 w-3.5" />
              Conferida na central{op.conferencia.em ? ` em ${data(op.conferencia.em)}` : ''}
            </span>
          )}
          <span className="text-xs text-slate-400 md:ml-auto">Só consulta: os números finais da descarga</span>
        </div>

        {/* Números principais */}
        <section className="space-y-2">
          <Titulo>Resumo</Titulo>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            <Kpi rotulo="Esperado" valor={`${fmt(r.esperado_ton, 1)} t`} sub="Segundo o plano" ponto="bg-blue-600" />
            <Kpi rotulo="No porto" valor={`${fmt(r.porto_ton, 1)} t`} sub={`${r.lancado_pct}% do plano · sacos × kg`} ponto="bg-sky-500" />
            <Kpi rotulo="Pesado na balança" valor={`${fmt(r.balanca_ton, 1)} t`} sub={`${r.progresso}% do plano`} ponto="bg-emerald-500" />
            <Kpi
              rotulo={falta >= 0 ? 'Ficou em falta' : 'Carga a mais'}
              valor={`${fmt(Math.abs(falta), 1)} t`}
              sub={falta >= 0 ? 'Esperado − pesado' : 'Pesado acima do plano'}
              cor={falta > 0 ? 'text-red-600' : 'text-emerald-600'}
              ponto={falta > 0 ? 'bg-red-500' : 'bg-emerald-500'}
            />
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-md bg-[#f1f3f5]" aria-label={`Pesado: ${r.progresso}% do plano`}>
            <div
              className={`h-full rounded-md ${r.progresso >= 100 ? 'bg-[#198754]' : 'bg-gradient-to-r from-[#1a56db] to-[#0dcaf0]'}`}
              style={{ width: `${Math.min(100, r.progresso)}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 md:grid-cols-4 md:gap-3">
            <Kpi rotulo="Camiões" valor={r.camioes} sub={`${r.confirmados} confirmados${r.por_confirmar ? ` · ${r.por_confirmar} por confirmar` : ''}`} />
            <Kpi
              rotulo="Divergências"
              valor={r.divergencias}
              sub={r.divergencias ? 'Porto ≠ balança' : 'Nenhuma'}
              cor={r.divergencias ? 'text-orange-600' : 'text-emerald-600'}
            />
            <Kpi rotulo="Tempo médio" valor={minutos(r.tempo_medio)} sub="Porto → balança" />
            <Kpi rotulo="Líquido médio" valor={r.liquido_medio !== null ? `${fmt(r.liquido_medio / 1000, 1)} t` : '—'} sub="Por camião confirmado" />
          </div>
          <p className="pt-1 text-xs tabular-nums text-slate-500">
            {fmt(r.sacos, 0)} sacos lançados
            {r.dif_peso_kg ? ` · pesado vs. estimado: ${r.dif_peso_kg > 0 ? '+' : ''}${fmt(r.dif_peso_kg, 0)} kg` : ''}
            {r.atrasos_just + r.atrasos_sem ? ` · ${r.atrasos_just + r.atrasos_sem} atraso(s)${r.atrasos_sem ? `, ${r.atrasos_sem} sem justificação` : ''}` : ''}
            {r.central ? ` · ${r.central} lançado(s) da central` : ''}
            {r.editados ? ` · ${r.editados} editado(s) depois do registo` : ''}
          </p>
        </section>

        {/* Por produto */}
        <section className="space-y-2">
          <Titulo>Plano vs. realizado, por produto</Titulo>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:gap-3 xl:grid-cols-3">
            {op.produtos.map((p) => {
              const pct = p.plano > 0 ? Math.round((p.registado / p.plano) * 1000) / 10 : 0;
              return (
                <div key={p.nome} className={`${cartao} p-4`}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">{p.nome}</span>
                    <span className="shrink-0 text-right tabular-nums leading-tight">
                      <span className="block text-xs font-semibold text-slate-500">{pct}%</span>
                      <span className="block text-[11px] font-medium text-slate-400 md:text-xs">{fmt(p.porto_ton, 1)} t</span>
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1 tabular-nums">
                    <span className="text-lg font-bold tracking-tight text-slate-900">{fmt(p.registado)}</span>
                    <span className="text-xs text-slate-500">
                      / {fmt(p.plano)} {p.unidade_label}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${pct > 100 ? 'bg-purple-500' : 'bg-accent'}`} style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-[11px] tabular-nums text-slate-500 md:text-xs">
                    <div>
                      <dt>Plano</dt>
                      <dd className="font-semibold text-slate-700">{fmt(p.plano_ton, 1)} t</dd>
                    </div>
                    <div>
                      <dt>No porto</dt>
                      <dd className="font-semibold text-slate-700">{fmt(p.porto_ton, 1)} t</dd>
                    </div>
                    <div>
                      <dt>Balança</dt>
                      <dd className="font-semibold text-slate-700">{fmt(p.confirmado_ton, 1)} t</dd>
                    </div>
                  </dl>
                  {p.dif ? (
                    <p className={`mt-2 text-[11px] font-semibold md:text-xs ${p.dif < 0 ? 'text-red-600' : 'text-orange-600'}`}>
                      Balança vs. porto: {p.dif > 0 ? '+' : ''}
                      {fmt(p.dif)} {p.unidade_label}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* Transportadoras */}
        {op.transportadoras.length > 0 && (
          <section className="space-y-2">
            <Titulo>Transportadoras</Titulo>
            <div className={`${cartao} overflow-x-auto`}>
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-2.5">Transportadora</th>
                    <th className="px-3 py-2.5 text-right">Camiões</th>
                    <th className="px-3 py-2.5 text-right">No porto</th>
                    <th className="px-3 py-2.5 text-right">Balança</th>
                    <th className="px-3 py-2.5 text-right">Tempo médio</th>
                    <th className="px-4 py-2.5 text-right">Diverg.</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {op.transportadoras.map((t) => (
                    <tr key={t.nome} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{t.nome || '—'}</td>
                      <td className="px-3 py-2.5 text-right">
                        {t.camioes}
                        {t.confirmados !== t.camioes ? <span className="text-xs text-slate-400"> ({t.confirmados} conf.)</span> : null}
                      </td>
                      <td className="px-3 py-2.5 text-right">{fmt(t.porto_ton, 1)} t</td>
                      <td className="px-3 py-2.5 text-right">{fmt(t.balanca_ton, 1)} t</td>
                      <td className="px-3 py-2.5 text-right">{minutos(t.tempo_medio)}</td>
                      <td className={`px-4 py-2.5 text-right ${t.divergencias ? 'font-semibold text-orange-600' : 'text-slate-400'}`}>{t.divergencias}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Datas */}
        <section className="space-y-2">
          <Titulo>Datas</Titulo>
          <div className={`${cartao} grid grid-cols-2 gap-x-4 gap-y-3 p-4 text-sm md:grid-cols-5`}>
            {[
              ['Chegada do navio', data(op.data_chegada)],
              ['Início da descarga', dataHora(op.iniciada_em)],
              ['Primeiro camião', data(r.primeiro)],
              ['Último camião', data(r.ultimo)],
              ['Arquivada', dataHora(op.arquivada_em)],
            ].map(([l, v]) => (
              <div key={l}>
                <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{l}</div>
                <div className="font-semibold tabular-nums text-slate-800">{v}</div>
              </div>
            ))}
          </div>
          {(op.locais.length > 0 || op.observacoes) && (
            <div className="space-y-1 px-1 text-xs text-slate-500">
              {op.locais.length > 0 && <p>Locais: {op.locais.join(', ')}</p>}
              {op.observacoes && <p>Observações: {op.observacoes}</p>}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
