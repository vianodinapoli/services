'use client';

import { useEffect, useRef, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Formulário de filtros (GET) que pesquisa sozinho: ao escrever (com uma pequena pausa)
 * e logo ao mudar uma lista ou data. Não recarrega a página, por isso o cursor fica no campo.
 * O Enter continua a pesquisar na hora.
 */
export default function FormPesquisaAuto({
  action,
  className,
  children,
  espera = 400,
}: {
  action: string;
  className?: string;
  children: ReactNode;
  /** Milissegundos depois da última tecla. */
  espera?: number;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultima = useRef<string | null>(null);
  const [, iniciar] = useTransition();

  useEffect(() => () => {
    if (relogio.current) clearTimeout(relogio.current);
  }, []);

  function pesquisar() {
    if (relogio.current) clearTimeout(relogio.current);
    const form = ref.current;
    if (!form) return;

    const qs = new URLSearchParams();
    new FormData(form).forEach((v, k) => {
      const s = typeof v === 'string' ? v.trim() : '';
      if (s !== '') qs.set(k, s);
    });
    const url = qs.toString() ? `${action}?${qs}` : action;
    if (url === ultima.current) return;
    ultima.current = url;

    iniciar(() => router.replace(url, { scroll: false }));
  }

  function aoMudar(e: React.FormEvent<HTMLFormElement>) {
    const alvo = e.target as HTMLInputElement;
    const escrita = alvo.tagName === 'INPUT' && ['text', 'search', ''].includes(alvo.type || '');
    if (relogio.current) clearTimeout(relogio.current);
    if (escrita) relogio.current = setTimeout(pesquisar, espera);
    else pesquisar();
  }

  return (
    <form
      ref={ref}
      method="get"
      action={action}
      className={className}
      onChange={aoMudar}
      onSubmit={(e) => {
        e.preventDefault();
        pesquisar();
      }}
    >
      {children}
    </form>
  );
}
