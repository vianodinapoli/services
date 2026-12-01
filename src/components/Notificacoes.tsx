'use client';

import { useEffect, useState } from 'react';
import { desligar, ligar, testar, verEstado, type EstadoPush } from '@/lib/push';

/** Activar, testar e desligar as notificações neste aparelho (as mesmas para o combustível e as descargas). */
export default function Notificacoes({ para }: { para: string }) {
  const [estado, setEstado] = useState<EstadoPush>('a-ver');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let vivo = true;
    // dá tempo ao service worker de se registar na primeira visita
    const t = setTimeout(() => verEstado().then((e) => vivo && setEstado(e)).catch(() => {}), 1500);
    return () => { vivo = false; clearTimeout(t); };
  }, []);

  async function fazer(f: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try { await f(); } catch (e) { setMsg(e instanceof Error ? e.message : 'Não foi possível.'); } finally { setBusy(false); }
  }

  if (estado === 'a-ver' || estado === 'sem-suporte') return null;

  const btn = 'h-11 rounded-xl px-4 text-sm font-semibold active:scale-[0.98] disabled:opacity-50';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5 text-sm text-blue-900">
      <span>
        {estado === 'ligado' && 'Notificações activas neste aparelho.'}
        {estado === 'desligado' && `Receba um aviso neste aparelho ${para}.`}
        {estado === 'bloqueado' && 'As notificações estão bloqueadas. Autorize-as nas definições do telemóvel para este site.'}
        {estado === 'por-configurar' && 'As notificações ainda não foram configuradas no servidor.'}
        {estado === 'instalar-ios' && 'No iPhone: toque em Partilhar, depois em "Adicionar ao ecrã principal", e abra a app por aí para receber avisos.'}
        {msg && <b role="status" className="ml-2">{msg}</b>}
      </span>
      {estado === 'desligado' && (
        <button type="button" disabled={busy} className={`${btn} bg-blue-600 text-white`}
          onClick={() => fazer(async () => setEstado(await ligar()))}>Activar notificações</button>
      )}
      {estado === 'ligado' && (
        <span className="flex gap-2">
          <button type="button" disabled={busy} className={`${btn} border border-blue-200 bg-white`}
            onClick={() => fazer(async () => setMsg((await testar()).message))}>Testar</button>
          <button type="button" disabled={busy} className={`${btn} text-blue-800`}
            onClick={() => fazer(async () => { await desligar(); setEstado('desligado'); })}>Desligar</button>
        </span>
      )}
    </div>
  );
}
