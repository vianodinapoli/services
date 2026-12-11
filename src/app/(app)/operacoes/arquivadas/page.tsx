import Link from 'next/link';
import { laravel } from '@/lib/laravel';
import PageHeader from '@/components/PageHeader';
import { Icon } from '@/components/icons';
import { fmt, type OperacaoArquivada } from '@/lib/laravel-types';

const data = (iso: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');

function dias(a: string | null, b: string | null) {
  if (!a || !b) return null;
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
}

export default async function OperacoesArquivadasPage() {
  const ops = await laravel<OperacaoArquivada[]>('/operations-arquivadas');

  return (
    <>
      <PageHeader title="Operações arquivadas" subtitle="Descargas terminadas: toque num navio para ver o resumo" back="/operacoes" />

      <div className="p-6">
        {ops.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-500">
            <Icon name="archive" className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3">Ainda não há operações arquivadas.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ops.map((op) => {
              const pct = Math.min(100, op.pct);
              const n = dias(op.primeiro, op.ultimo);
              return (
                <Link
                  key={op.id}
                  href={`/operacoes/arquivadas/${op.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:-translate-y-px hover:shadow-lg active:bg-gray-50"
                >
                  <div className="flex items-center justify-between gap-2 bg-slate-50 px-5 py-2 text-xs font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="archive" className="h-3.5 w-3.5" />
                      Arquivada em {data(op.arquivada_em)}
                    </span>
                    {op.conferida && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                        <Icon name="check" className="h-3 w-3" />
                        Conferida
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5 pt-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef2ff] text-[#3b4cca]">
                        <Icon name="ship" className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-base font-extrabold leading-tight text-slate-800">{op.navio}</div>
                        <div className="truncate text-xs text-slate-500">
                          {op.empresa}
                          {op.bl ? ` · BL ${op.bl}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-end justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Recebido</div>
                        <div className="font-sans text-2xl font-bold tabular-nums tracking-tight text-slate-900">
                          {fmt(op.recebido_ton, 1)} <span className="text-sm font-semibold text-slate-400">t</span>
                        </div>
                      </div>
                      <div className="text-right text-xs tabular-nums text-slate-500">
                        <div className={`text-base font-bold ${op.pct >= 100 ? 'text-emerald-600' : 'text-slate-700'}`}>{op.pct}%</div>
                        de {fmt(op.esperado_ton, 1)} t
                      </div>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-md bg-[#f1f3f5]">
                      <div
                        className={`h-full rounded-md ${op.pct >= 100 ? 'bg-[#198754]' : 'bg-gradient-to-r from-[#1a56db] to-[#0dcaf0]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1">
                      {op.produtos.map((p) => (
                        <span key={p} className="rounded bg-[#eef2ff] px-2 py-0.5 text-[11px] font-semibold text-[#3b4cca]">
                          {p}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-3 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Icon name="truck" className="h-3.5 w-3.5" />
                          {op.camioes} {op.camioes === 1 ? 'camião' : 'camiões'}
                        </span>
                        {op.primeiro && (
                          <span className="inline-flex items-center gap-1">
                            <Icon name="clock" className="h-3.5 w-3.5" />
                            {data(op.primeiro)}
                            {n && n > 1 ? ` · ${n} dias` : ''}
                          </span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-accent">
                        Ver resumo
                        <Icon name="chevron" className="h-3.5 w-3.5 rotate-180 transition group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
