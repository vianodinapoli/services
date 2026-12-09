'use client';

import { useEffect, useState } from 'react';

/** Nome do motorista em maiúsculas, com sugestões dos motoristas registados e dos já usados. */
export default function MotoristaInput({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const [lista, setLista] = useState<string[]>([]);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) {
      setLista([]);
      return;
    }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/laravel/motoristas/sugestoes?q=${encodeURIComponent(q)}`, {
        headers: { Accept: 'application/json' },
        signal: ctl.signal,
      })
        .then((r) => (r.ok ? r.json() : { nomes: [] }))
        .then((j) => setLista((j.nomes ?? []).filter((n: string) => n !== q.toUpperCase())))
        .catch(() => {}); // sem rede: escreve-se à mão
    }, 250);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [value]);

  return (
    <div className="relative">
      <input
        name="motorista"
        required
        value={value}
        onChange={(e) => {
          onChange(e.target.value.toUpperCase());
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 150)}
        autoCapitalize="characters"
        autoComplete="off"
        className={className}
      />
      {aberto && lista.length > 0 && (
        <ul
          className="absolute left-0 right-0 z-20 mt-1 max-h-[min(20rem,45vh)] touch-pan-y overflow-y-auto overscroll-contain rounded-lg border border-gray-300 bg-white shadow-lg"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {lista.map((n) => (
            <li key={n}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(n);
                  setAberto(false);
                }}
                className="block w-full border-b border-gray-100 px-4 py-3 text-left text-base font-semibold last:border-0 active:bg-gray-100"
              >
                {n}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
