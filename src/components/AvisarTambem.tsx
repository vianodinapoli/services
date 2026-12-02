'use client';

import { useEffect, useState } from 'react';
import { pessoasParaAvisar } from '@/lib/internosApi';

/** Escolher quem mais recebe o aviso. Quem pediu, os super-admins e quem já participou recebem sempre. */
export default function AvisarTambem({ valor, onChange }: { valor: number[]; onChange: (ids: number[]) => void }) {
  const [pessoas, setPessoas] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => { pessoasParaAvisar().then((r) => setPessoas(r.pessoas)).catch(() => {}); }, []);
  if (pessoas.length === 0) return null;

  const trocar = (id: number) => onChange(valor.includes(id) ? valor.filter((x) => x !== id) : [...valor, id]);

  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-2 text-gray-600">
        Avisar também{valor.length > 0 && ` (${valor.length})`}
      </summary>
      <p className="mb-2 text-xs text-gray-500">Quem pediu, os super-admins e quem já respondeu são sempre avisados.</p>
      <div className="flex flex-wrap gap-2">
        {pessoas.map((p) => (
          <label key={p.id} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 ${valor.includes(p.id) ? 'border-accent bg-red-50 text-accent' : 'border-gray-200 bg-white text-gray-700'}`}>
            <input type="checkbox" className="h-4 w-4 accent-[#c60a1a]" checked={valor.includes(p.id)} onChange={() => trocar(p.id)} />
            {p.name}
          </label>
        ))}
      </div>
    </details>
  );
}
