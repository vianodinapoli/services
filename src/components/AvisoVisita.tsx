'use client';

import { useEffect, useState } from 'react';

import { Icon } from '@/components/icons';
const CHAVE = 'visita-avisado';

/**
 * Conta de visita: ao entrar, uma janela explica que só pode ver; depois fica uma faixa discreta.
 * Formulários e botões de registar, editar e apagar ficam ocultos (globals.css), com uma nota no lugar
 * dos formulários. Quem decide é sempre o servidor, que recusa qualquer gravação.
 */
export default function AvisoVisita({ visita }: { visita: boolean }) {
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (!visita) return;
    try { if (!sessionStorage.getItem(CHAVE)) setAberto(true); } catch { setAberto(true); }
    // Liga as regras de globals.css: esconde os formulários e os botões que gravam
    document.documentElement.dataset.visita = '1';
    return () => { delete document.documentElement.dataset.visita; };
  }, [visita]);

  if (!visita) return null;

  const fechar = () => {
    try { sessionStorage.setItem(CHAVE, '1'); } catch { /* sem armazenamento: volta a aparecer, sem problema */ }
    setAberto(false);
  };

  return (
    <>
      <div role="status" className="flex items-center gap-2 border-b border-blue-100 bg-blue-50 px-4 py-2 text-xs text-blue-900">
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
        <span><b>Conta de visita.</b> Só pode ver: os registos e botões de alterar estão ocultos.</span>
        <button type="button" onClick={() => setAberto(true)} className="ml-auto font-semibold underline underline-offset-2">Saber mais</button>
      </div>

      {aberto && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-900/50 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="visita-titulo">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
            </div>
            <h2 id="visita-titulo" className="font-display text-xl font-extrabold text-slate-900">Conta de visita</h2>
            <p className="mt-2 text-sm text-slate-600">Esta conta serve para acompanhar o trabalho, sem alterar nada.</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li className="flex gap-2.5"><span className="mt-0.5 text-emerald-600"><Icon name="check" className="h-4 w-4" /></span><span>Pode ver as páginas que lhe foram atribuídas no menu.</span></li>
              <li className="flex gap-2.5"><span className="mt-0.5 text-emerald-600"><Icon name="check" className="h-4 w-4" /></span><span>Pode consultar registos, listas e relatórios.</span></li>
              <li className="flex gap-2.5"><span className="mt-0.5 text-red-600"><Icon name="close" className="h-4 w-4" /></span><span>Não pode criar, editar nem apagar nada.</span></li>
              <li className="flex gap-2.5"><span className="mt-0.5 text-red-600"><Icon name="close" className="h-4 w-4" /></span><span>Por isso, os formulários e os botões de registar, editar e apagar não aparecem. No lugar dos formulários verá uma nota.</span></li>
            </ul>
            <p className="mt-4 text-xs text-slate-500">Para ter mais acesso, fale com o administrador do sistema.</p>
            <button type="button" onClick={fechar} autoFocus className="mt-6 h-12 w-full rounded-xl bg-slate-900 text-base font-bold text-white active:scale-[0.99]">Entendi</button>
          </div>
        </div>
      )}
    </>
  );
}
