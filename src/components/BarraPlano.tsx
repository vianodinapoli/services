import { fmt } from '@/lib/laravel-types';

import { Icon } from '@/components/icons';
const RISCAS_EXCESSO = 'repeating-linear-gradient(135deg,#7c3aed 0 5px,#a78bfa 5px 10px)';

/**
 * Barra de progresso contra o plano. Se passar do plano, a parte do plano fica na cor normal,
 * um risco marca onde o plano acaba e o que entrou a mais aparece às riscas roxas.
 */
export function BarraPlano({
  valor,
  plano,
  cor,
  classeCor = 'bg-accent',
  altura = 'h-1',
  rotulo,
}: {
  valor: number;
  plano: number;
  cor?: string;
  classeCor?: string;
  altura?: string;
  rotulo: string;
}) {
  const acima = plano > 0 && valor > plano + 0.0005;
  const pctPlano = acima ? (plano / valor) * 100 : plano > 0 ? Math.min(100, (valor / plano) * 100) : 0;
  const largura = !acima && valor > 0 ? Math.max(pctPlano, 1.5) : pctPlano; // sempre visível quando há registo
  const pct = plano > 0 ? Math.round((valor / plano) * 100) : 0;

  return (
    <div
      className={`relative flex rounded-full bg-slate-100 ${altura} ${acima ? 'my-1 overflow-visible' : 'overflow-hidden'}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={rotulo}
    >
      <div
        className={`h-full ${acima ? 'rounded-l-full' : 'rounded-full'} ${cor ? '' : classeCor}`}
        style={{ width: `${largura}%`, ...(cor ? { background: cor } : {}) }}
      />
      {acima && (
        <div className="relative h-full rounded-r-full" style={{ width: `${100 - pctPlano}%`, background: RISCAS_EXCESSO }}>
          {/* risco onde o plano acaba */}
          <span className="absolute -bottom-1 -left-px -top-1 w-0.5 rounded bg-slate-900" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

/** Etiqueta roxa que identifica a carga que entrou acima do plano. */
export function NotaExcesso({ mais, unidade, texto = 'acima do plano' }: { mais: number; unidade: string; texto?: string }) {
  if (!(mais > 0)) return null;
  return (
    <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
      <Icon name="plus" className="h-3 w-3" />
      Carga a mais: +{fmt(mais)} {unidade} {texto}
    </span>
  );
}
