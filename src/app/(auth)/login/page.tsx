'use client';

import { useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { PageLoader, Spinner } from '@/components/loaders';

/** Cor de destaque. Para mudar a identidade, altere só estas linhas. */
const MARCA = {
  '--marca': '#C8281E',
  '--marca-escuro': '#8E1B14',
} as CSSProperties;

/** Textos sobre a foto. Cada item do nome é uma linha. Para mudar, altere só aqui. */
const NOME_SISTEMA = ['Sistema de', 'Gestão de', 'Descargas', 'e Terminais'];
const FUNCOES = [
  { titulo: 'Descargas de navio', detalhe: 'Acompanhamento de cada camião em tempo real, do porto à balança, com alertas de atraso.' },
  { titulo: 'Plano da operação', detalhe: 'Controlo das quantidades planeadas e descarregadas por produto e transportadora.' },
  { titulo: 'Combustível', detalhe: 'Registo dos abastecimentos com leitura de quilómetros ou horas e cálculo das médias de consumo.' },
  { titulo: 'Pedidos de combustível', detalhe: 'Circuito completo de pedido, aprovação e entrega, com acesso por responsável.' },
  { titulo: 'Pedidos internos', detalhe: 'Gestão das requisições de material, com o estado de cada artigo até à compra.' },
  { titulo: 'Notificações', detalhe: 'Alertas imediatos no tablet e no telemóvel sempre que há uma alteração.' },
];

/** Crédito no fundo do painel. */
const CREDITO = 'Desenvolvido pela FEM';

const SHIP_IMG =
  'https://plus.unsplash.com/premium_photo-1661879449050-069f67e200bd?fm=jpg&q=70&w=2000&auto=format&fit=crop';

/** Campo grande para toque: só a linha de baixo, que fica colorida quando está activo. Mais baixo na horizontal. */
const campo =
  'h-[clamp(2.75rem,7dvh,4rem)] w-full border-0 border-b-2 border-zinc-200 bg-transparent px-0 text-[clamp(1rem,2.4dvh,1.25rem)] text-zinc-900 placeholder:text-zinc-300 ' +
  'transition-colors focus:border-[var(--marca)] focus:outline-none focus:ring-0 disabled:opacity-50 ' +
  'landscape:h-[clamp(2.5rem,7dvh,3rem)] landscape:text-[clamp(0.95rem,2.4dvh,1.125rem)]';

const rotulo = 'block text-[clamp(0.8rem,1.9dvh,1rem)] font-medium text-zinc-500 landscape:text-[clamp(0.75rem,1.8dvh,0.875rem)]';

function IconeOlho({ aberto }: { aberto: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!aberto && <path d="m4 4 16 16" />}
    </svg>
  );
}

function IconeVisto() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-white" aria-hidden="true">
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [verSenha, setVerSenha] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErro('');

    try {
      const res = await fetch('/api/laravel/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: f.get('email'), password: f.get('password') }),
      });

      if (res.ok) {
        setRedirecting(true);
        router.push('/');
        router.refresh();
        return;
      }

      const data = await res.json().catch(() => ({}));
      setErro(data?.errors?.email?.[0] ?? data?.message ?? 'Não foi possível entrar.');
    } catch {
      setErro('Sem ligação ao servidor. Verifique a rede e tente novamente.');
    }

    setBusy(false);
  }

  return (
    <main
      style={MARCA}
      className="relative flex h-dvh items-center justify-center overflow-hidden bg-black p-[clamp(0.75rem,3vw,1.5rem)] landscape:items-stretch landscape:justify-end landscape:p-0"
    >
      <style>{`
        @keyframes entrar { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
        @keyframes entrar-lado { from { opacity: 0; transform: translateX(32px); } to { opacity: 1; transform: none; } }
        .entrar { animation: entrar 480ms cubic-bezier(.2,.7,.2,1) both; }
        @media (orientation: landscape) { .entrar { animation-name: entrar-lado; } }
        @media (prefers-reduced-motion: reduce) { .entrar { animation: none; } }
      `}</style>

      {/* Foto do navio: fundo em ecrã inteiro, nas duas orientações */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={SHIP_IMG} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-black/45 landscape:bg-gradient-to-t landscape:from-black/85 landscape:via-black/30 landscape:to-black/10" />

      {/* Texto sobre a foto (só na horizontal): alinhado à esquerda, em baixo */}
      <div className="absolute inset-y-0 left-0 right-[min(30rem,50vw)] z-10 hidden flex-col items-start justify-end p-[clamp(1rem,5dvh,3.5rem)] text-left text-white landscape:flex">
        <h2
          className="font-display font-extrabold leading-[0.95] tracking-tight"
          style={{ fontSize: 'clamp(1.3rem, min(3.4vw, 7dvh), 4rem)' }}
        >
          {NOME_SISTEMA.map((linha) => (
            <span key={linha} className="block">
              {linha}
            </span>
          ))}
        </h2>
        <div className="mt-[clamp(0.5rem,2.5dvh,1.5rem)] h-1.5 w-20 rounded-full bg-[var(--marca)]" />
        {/* Ecrãs baixos: só os títulos; muito baixos (telemóvel deitado): sem a lista */}
        <ul className="mt-[clamp(0.5rem,2.5dvh,1.5rem)] grid max-w-3xl grid-cols-1 gap-x-6 gap-y-[clamp(0.25rem,1.2dvh,0.75rem)] lg:grid-cols-2 [@media(max-height:430px)]:hidden">
          {FUNCOES.map((f) => (
            <li key={f.titulo} className="flex items-start gap-2">
              <span className="mt-px scale-90"><IconeVisto /></span>
              <span>
                <span className="block text-[clamp(0.8rem,1.9dvh,1rem)] font-semibold leading-tight">{f.titulo}</span>
                <span className="block text-[clamp(0.7rem,1.5dvh,0.8rem)] leading-snug text-white/65 [@media(max-height:620px)]:hidden">{f.detalhe}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Vertical: cartão centrado por cima da foto. Horizontal: painel encostado à direita, com a altura do ecrã e compacto. */}
      <form
        onSubmit={onSubmit}
        className="entrar relative z-10 flex max-h-full w-full max-w-lg flex-col justify-center gap-[clamp(0.75rem,3.2dvh,2rem)] overflow-hidden rounded-[2rem] bg-white px-[clamp(1.25rem,6vw,3rem)] py-[clamp(1.25rem,4.5dvh,3rem)] shadow-2xl landscape:w-[min(30rem,50vw)] landscape:max-w-none landscape:gap-[clamp(0.4rem,2.2dvh,1rem)] landscape:rounded-none landscape:rounded-l-[2.5rem] landscape:px-[clamp(1.25rem,4vw,3rem)] landscape:py-[clamp(0.75rem,3dvh,1.5rem)]"
      >
        <div className="flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nitro-logo.png" alt="Nitro" className="h-[clamp(2.5rem,9dvh,5rem)] w-auto object-contain landscape:h-[clamp(2rem,8dvh,3rem)]" />
          <h1 className="font-display mt-[clamp(0.5rem,3dvh,2rem)] text-[clamp(1.6rem,4.8dvh,2.25rem)] font-extrabold tracking-tight text-zinc-950 landscape:mt-[clamp(0.25rem,1.5dvh,0.75rem)] landscape:text-[clamp(1.4rem,5dvh,1.875rem)]">
            Entrar
          </h1>
          <p className="mt-1 text-[clamp(0.85rem,2.2dvh,1.125rem)] text-zinc-500 landscape:text-[clamp(0.8rem,2.2dvh,1rem)] [@media(max-height:430px)]:hidden">
            Use a sua conta para aceder ao sistema.
          </p>
        </div>

        {erro && (
          <p role="alert" className="border-l-4 border-[var(--marca)] bg-red-50 py-[clamp(0.35rem,1.2dvh,0.75rem)] pl-3 pr-3 text-[clamp(0.8rem,2dvh,1rem)] font-medium leading-snug text-red-900 landscape:text-[clamp(0.75rem,1.9dvh,0.875rem)]">
            {erro}
          </p>
        )}

        <label className="block">
          <span className={rotulo}>Email</span>
          <input
            name="email"
            type="email"
            inputMode="email"
            required
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={busy}
            placeholder="nome@empresa.co.mz"
            className={campo}
          />
        </label>

        <label className="block">
          <span className={rotulo}>Palavra-passe</span>
          <span className="relative block">
            <input
              name="password"
              type={verSenha ? 'text' : 'password'}
              required
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={busy}
              className={`${campo} pr-14`}
            />
            <button
              type="button"
              onClick={() => setVerSenha((v) => !v)}
              aria-label={verSenha ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
              className="absolute right-0 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-xl text-zinc-400 active:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--marca)]"
            >
              <IconeOlho aberto={verSenha} />
            </button>
          </span>
        </label>

        <button
          disabled={busy}
          className="flex h-[clamp(2.75rem,7.5dvh,4rem)] w-full shrink-0 items-center justify-center gap-3 rounded-2xl bg-[var(--marca)] text-[clamp(1rem,2.5dvh,1.25rem)] font-semibold text-white transition-colors active:bg-[var(--marca-escuro)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--marca)]/30 disabled:opacity-70 landscape:h-[clamp(2.5rem,7.5dvh,3.5rem)] landscape:text-[clamp(0.95rem,2.5dvh,1.125rem)]"
        >
          {busy && <Spinner />}
          {busy ? 'A entrar...' : 'Entrar'}
        </button>

        <div className="space-y-0.5 text-center [@media(max-height:520px)]:hidden">
          <p className="text-[clamp(0.7rem,1.7dvh,0.875rem)] text-zinc-400">Acesso reservado a utilizadores autorizados</p>
          <p className="text-[clamp(0.65rem,1.5dvh,0.75rem)] font-semibold uppercase tracking-[0.15em] text-zinc-400">{CREDITO}</p>
        </div>
      </form>

      {redirecting && <PageLoader fullscreen text="A entrar" sub="A preparar o seu painel" />}
    </main>
  );
}