import Link from 'next/link';
import { laravel } from '@/lib/laravel';
import PageHeader from '@/components/PageHeader';
import Notificacoes from '@/components/Notificacoes';
import OpCard from '@/components/OpCard';
import { GuardarPaginas } from '@/components/Offline';
import { Icon } from '@/components/icons';
import { fmt, type Operation, type OperacaoArquivada } from '@/lib/laravel-types';

const data = (iso: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');

export default async function OperacoesPage() {
  const operations = await laravel<Operation[]>('/operations');
  const ultimas =
    operations.length === 0
      ? (await laravel<OperacaoArquivada[]>('/operations-arquivadas').catch(() => [] as OperacaoArquivada[])).slice(0, 2)
      : [];

  return (
    <>
      <PageHeader title="Operações de Descarga" subtitle="Operações em curso e planeadas: escolha o navio para registar camiões" />

      <div className="px-6 pt-4 empty:hidden">
        <Notificacoes para="quando uma operação for planeada, iniciada ou terminada, quando um camião sair do porto, se atrasar ou terminar a descarga, e às 07:00 e 19:00 para conferir o turno" />
      </div>

      {/* Para o cais sem rede: cada operação em curso e o formulário de novo camião ficam guardados */}
      <GuardarPaginas
        urls={[
          '/operacoes',
          ...operations.filter((o) => o.status === 'active').flatMap((o) => [`/operacoes/${o.id}`, `/operacoes/${o.id}/novo`]),
        ]}
      />

      <div className="p-6">
        {operations.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-500">
            <Icon name="ship" className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3">Não há operações em curso. Inicie uma operação no sistema para poder lançar camiões.</p>

            {ultimas.length > 0 && (
              <div className="mx-auto mt-10 max-w-xl text-left">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Últimas arquivadas</div>
                <div className="divide-y divide-slate-200 border-y border-slate-200">
                  {ultimas.map((op) => (
                    <Link
                      key={op.id}
                      href={`/operacoes/arquivadas/${op.id}`}
                      className="flex items-center gap-3 px-1 py-3 transition hover:bg-slate-50 active:bg-slate-100"
                    >
                      <Icon name="archive" className="h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold text-slate-700">{op.navio}</div>
                        <div className="truncate text-xs text-slate-400">
                          {op.empresa} · arquivada em {data(op.arquivada_em)}
                        </div>
                      </div>
                      <div className="text-right text-xs tabular-nums text-slate-500">
                        <span className="font-semibold text-slate-700">{fmt(op.recebido_ton, 1)} t</span> · {op.pct}%
                      </div>
                      <Icon name="chevron" className="h-4 w-4 shrink-0 rotate-180 text-slate-300" />
                    </Link>
                  ))}
                </div>
                <div className="mt-5 text-center">
                  <Link
                    href="/operacoes/arquivadas"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:bg-slate-100"
                  >
                    <Icon name="archive" className="h-4 w-4" />
                    Ver operações arquivadas
                  </Link>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {operations.map((op) => (
              <OpCard key={op.id} op={op} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
