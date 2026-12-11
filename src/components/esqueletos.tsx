/**
 * Esqueletos de carregamento: ao mudar de página, o menu fica no sítio e o conteúdo aparece
 * como blocos cinzentos com a forma do que vem aí (cartões, KPIs, tabelas, formulários).
 */

function B({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`esq rounded-md ${className}`} />;
}

/** Contentor comum: anuncia o carregamento e define o brilho que passa pelos blocos. */
export function Esqueleto({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="esq-entrar">
      <span className="sr-only">A carregar</span>
      <style>{`
        .esq-entrar { animation: esq-aparecer .2s ease .08s both; }
        .esq {
          background: linear-gradient(90deg, #eceef1 0%, #e2e5e9 40%, #f3f4f6 50%, #e2e5e9 60%, #eceef1 100%);
          background-size: 250% 100%;
          animation: esq-brilho 1.4s ease-in-out infinite;
        }
        @keyframes esq-aparecer { from { opacity: 0 } to { opacity: 1 } }
        @keyframes esq-brilho { from { background-position: 100% 0 } to { background-position: 0 0 } }
        @media (prefers-reduced-motion: reduce) {
          .esq-entrar { animation: none; }
          .esq { animation: none; background: #e7e9ec; }
        }
      `}</style>
      {children}
    </div>
  );
}

/** Igual ao PageHeader; com título conhecido mostra-o logo, senão barras cinzentas. */
export function CabecalhoEsq({ titulo, sub, voltar }: { titulo?: string; sub?: string; voltar?: boolean }) {
  return (
    <header className="flex min-h-[60px] items-center gap-3 border-b border-gray-200 bg-white px-6 py-2">
      {voltar && <div className="h-11 w-11 shrink-0 rounded-lg border border-gray-200" />}
      <div className="min-w-0 space-y-1.5">
        {titulo ? (
          <h1 className="font-display text-[17px] font-bold tracking-tight text-gray-900">{titulo}</h1>
        ) : (
          <B className="h-4 w-48" />
        )}
        {sub ? <p className="text-xs text-gray-500">{sub}</p> : <B className="h-3 w-72 max-w-full" />}
      </div>
    </header>
  );
}

/** Um cartão de operação (OpCard / arquivada). */
function CartaoEsq() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start gap-3">
        <B className="h-11 w-11 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2 pt-0.5">
          <B className="h-4 w-2/3" />
          <B className="h-3 w-1/2" />
        </div>
        <B className="hidden h-6 w-24 shrink-0 rounded-full xl:block" />
      </div>
      <B className="h-5 w-40 max-w-full rounded" />
      <div className="space-y-2">
        <B className="h-2 w-full" />
        <div className="flex justify-between">
          <B className="h-3 w-24" />
          <B className="h-3 w-20" />
        </div>
      </div>
    </div>
  );
}

export function GrelhaCartoesEsq({ n = 3 }: { n?: number }) {
  return (
    <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: n }, (_, i) => (
        <CartaoEsq key={i} />
      ))}
    </div>
  );
}

function KpisEsq({ n = 4 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 md:p-4">
          <B className="h-3 w-20" />
          <B className="h-7 w-3/4" />
          <B className="h-1.5 w-full" />
        </div>
      ))}
    </div>
  );
}

function ProdutosEsq({ n = 3 }: { n?: number }) {
  return (
    <div className="space-y-2">
      <B className="h-4 w-40" />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:gap-3 xl:grid-cols-3">
        {Array.from({ length: n }, (_, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex justify-between">
              <B className="h-4 w-1/2" />
              <B className="h-4 w-12" />
            </div>
            <B className="h-2 w-full" />
            <B className="h-3 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function LinhasEsq({ n = 6, titulo = true }: { n?: number; titulo?: boolean }) {
  return (
    <div className="space-y-3">
      {titulo && (
        <div className="flex items-center justify-between">
          <B className="h-4 w-36" />
          <B className="h-9 w-32 rounded-lg" />
        </div>
      )}
      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {Array.from({ length: n }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3.5">
            <B className="h-9 w-9 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <B className="h-3.5 w-1/3" />
              <B className="h-3 w-1/2" />
            </div>
            <B className="hidden h-6 w-20 rounded-full sm:block" />
            <B className="h-3.5 w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Página de uma operação em curso: KPIs, plano por produto, lista de camiões. */
export function OperacaoEsq() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 pb-28 pt-4 md:space-y-8 md:px-8 md:pt-6">
      <KpisEsq />
      <ProdutosEsq />
      <LinhasEsq n={7} />
    </div>
  );
}

/** Resumo de uma operação arquivada: KPIs, produtos e tabela de transportadoras. */
export function ResumoEsq() {
  return (
    <div className="space-y-6 p-6">
      <KpisEsq />
      <ProdutosEsq />
      <LinhasEsq n={5} />
    </div>
  );
}

/** Formulário (novo camião, editar camião). */
export function FormularioEsq({ campos = 6 }: { campos?: number }) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-6">
      <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: campos }, (_, i) => (
            <div key={i} className="space-y-2">
              <B className="h-3 w-24" />
              <B className="h-11 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-3">
        <B className="h-11 w-28 rounded-lg" />
        <B className="h-11 w-40 rounded-lg" />
      </div>
    </div>
  );
}

/** Ticket de um camião. */
export function TicketEsq() {
  return (
    <div className="mx-auto w-full max-w-xl space-y-4 p-6">
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <B className="h-6 w-40" />
          <B className="h-6 w-24 rounded-full" />
        </div>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex justify-between border-t border-slate-100 pt-3">
            <B className="h-3.5 w-28" />
            <B className="h-3.5 w-24" />
          </div>
        ))}
      </div>
      <B className="h-11 w-full rounded-lg" />
    </div>
  );
}

/** Para páginas sem esqueleto próprio. */
export function GenericoEsq() {
  return (
    <div className="space-y-6 p-6">
      <KpisEsq n={3} />
      <LinhasEsq n={5} />
    </div>
  );
}
