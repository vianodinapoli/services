export function Spinner({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-[1.1em] w-[1.1em] animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

/**
 * Ecrã de carregamento em ecrã inteiro: o símbolo da FEM com um arco a girar à volta,
 * o que está a abrir e uma barra fina. Só aparece se demorar mais de ~150 ms (sem piscar).
 */
export function PageLoader({
  text = 'A carregar',
  sub,
  fullscreen = true,
}: {
  text?: string;
  sub?: string;
  fullscreen?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`pl-ecra z-[100] flex flex-col items-center justify-center bg-white/85 backdrop-blur-md ${
        fullscreen ? 'fixed inset-0' : 'min-h-[60vh]'
      }`}
    >
      <style>{`
        .pl-ecra { animation: pl-aparecer .25s ease .15s both; }
        .pl-simbolo { animation: pl-entrar .5s cubic-bezier(.2,.7,.2,1) .15s both; }
        .pl-arco { animation: pl-girar 1.1s linear infinite; }
        .pl-onda { animation: pl-onda 1.8s ease-out infinite; }
        .pl-barra::after { content: ''; display: block; height: 100%; width: 35%; border-radius: 9999px; background: #C8281E; animation: pl-correr 1.2s ease-in-out infinite; }
        @keyframes pl-aparecer { from { opacity: 0 } to { opacity: 1 } }
        @keyframes pl-entrar { from { opacity: 0; transform: scale(.85) } to { opacity: 1; transform: none } }
        @keyframes pl-girar { to { transform: rotate(360deg) } }
        @keyframes pl-onda { 0% { transform: scale(.8); opacity: .5 } 100% { transform: scale(1.7); opacity: 0 } }
        @keyframes pl-correr { 0% { transform: translateX(-110%) } 100% { transform: translateX(300%) } }
        @media (prefers-reduced-motion: reduce) {
          .pl-ecra, .pl-simbolo { animation: none; }
          .pl-arco { animation-duration: 3s; }
          .pl-onda, .pl-barra::after { animation: none; }
        }
      `}</style>

      <div className="pl-simbolo relative flex h-32 w-32 items-center justify-center">
        <span aria-hidden="true" className="pl-onda absolute inset-4 rounded-full bg-[#C8281E]/15" />
        <svg aria-hidden="true" viewBox="0 0 128 128" className="pl-arco absolute inset-0 h-full w-full">
          <circle cx="64" cy="64" r="58" fill="none" stroke="#f1f1f4" strokeWidth="4" />
          <circle cx="64" cy="64" r="58" fill="none" stroke="#C8281E" strokeWidth="4" strokeLinecap="round" strokeDasharray="90 275" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" className="relative h-[4.5rem] w-[4.5rem] rounded-full shadow-lg" />
      </div>

      <div className="mt-7 text-center">
        <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-zinc-400">{sub ? text : 'A abrir'}</div>
        <div className="font-display mt-1 text-2xl font-extrabold tracking-tight text-zinc-900">{sub ?? text}</div>
      </div>
      <div className="pl-barra mt-5 h-[3px] w-40 overflow-hidden rounded-full bg-zinc-200" />
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-gray-200 ${className}`} />;
}