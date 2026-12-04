'use client';

import { useEffect, useState } from 'react';
import { pesquisarMatriculas, type Sugestao } from '@/lib/cartaNova';

export default function MatriculaInput({
  operationId,
  value,
  onChange,
  onPick,
  className,
}: {
  operationId: number;
  value: string;
  onChange: (v: string) => void;
  onPick: (s: Sugestao) => void;
  className?: string;
}) {
  const [lista, setLista] = useState<Sugestao[]>([]);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (value.replace(/[^A-Za-z0-9]/g, '').length < 2) {
      setLista([]);
      return;
    }
    const t = setTimeout(() => {
      pesquisarMatriculas(operationId, value)
        .then(setLista)
        .catch(() => setLista([]));
    }, 250);
    return () => clearTimeout(t);
  }, [operationId, value]);

  return (
    <div className="relative">
      <input
        name="matricula"
        required
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 150)}
        autoCapitalize="characters"
        autoComplete="off"
        className={className}
      />
      {aberto && lista.length > 0 && (
        // Rola com o dedo: só escolhe ao tocar (clique), nunca ao arrastar a lista
        <ul
          className="absolute left-0 z-20 mt-1 max-h-[min(22rem,50vh)] min-w-[20rem] touch-pan-y overflow-y-auto overscroll-contain rounded-lg border border-gray-300 bg-white shadow-lg"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {lista.map((s, i) => (
            <li key={`${s.matricula}-${s.nome_completo}-${i}`}>
              <button
                type="button"
                // mousedown só chega num toque (não ao arrastar): impede o campo de perder o foco
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(s);
                  setAberto(false);
                }}
                className="block w-full border-b border-gray-100 px-4 py-3 text-left last:border-0 active:bg-gray-100"
              >
                <span className="block text-base font-semibold">{s.matricula}</span>
                <span className="block text-sm text-gray-600">
                  {s.nome_completo} · carta {s.carta_conducao} · {s.do_numero}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}