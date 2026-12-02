'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import AvisarTambem from '@/components/AvisarTambem';
import PageHeader from '@/components/PageHeader';
import { meusInternos, URL_INTERNOS } from '@/lib/internosApi';
import { registarNaFila } from '@/lib/offline';
import { sessaoExpirada } from '@/lib/pedidosUi';
import type { Urgencia } from '@/types/internos';

const campo = 'h-12 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200';
const rotulo = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500';
const VAZIO = { nome: '', quantidade: '1', destino: '' };

export default function NovoPedidoInterno() {
  const router = useRouter();
  const [urgencia, setUrgencia] = useState<Urgencia>('Normal');
  const [artigos, setArtigos] = useState([{ ...VAZIO }]);
  const [fornecedor, setFornecedor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [destinos, setDestinos] = useState<string[]>([]);
  const [avisar, setAvisar] = useState<number[]>([]);
  const [erros, setErros] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const aEnviar = useRef(false); // dois toques seguidos não criam dois pedidos

  useEffect(() => { meusInternos().then((r) => setDestinos(r.destinos)).catch(() => {}); }, []);

  const muda = (i: number, k: keyof typeof VAZIO, v: string) => setArtigos((a) => a.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const err = (k: string) => erros[k]?.[0];

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (aEnviar.current) return;
    aEnviar.current = true;
    setBusy(true);
    setErros({});
    setAviso(null);
    const dados = {
      urgencia,
      fornecedor: fornecedor.trim() || undefined,
      description: descricao.trim() || undefined,
      items: artigos.map((a) => ({ name: a.nome.trim(), quantity: Number(a.quantidade), destino: a.destino.trim() })),
      avisar,
    };
    try {
      const r = await registarNaFila(URL_INTERNOS, dados, `Pedido interno · ${dados.items.length} ${dados.items.length === 1 ? 'artigo' : 'artigos'}`);
      if (r.r === 'rejeitado') { setErros(r.erros ?? { geral: [r.msg ?? 'Dados inválidos.'] }); return; }
      if (r.r === 'sessao') { sessaoExpirada(); return; }
      if (r.r === 'ok') { router.push('/pedidos-internos'); return; }
      setAviso('Sem rede: o pedido ficou guardado neste aparelho e segue quando a rede voltar.');
      setArtigos([{ ...VAZIO }]);
      setDescricao('');
      setFornecedor('');
    } catch {
      setErros({ geral: ['Não foi possível guardar o pedido neste aparelho.'] });
    } finally {
      aEnviar.current = false;
      setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <>
      <PageHeader title="Novo pedido interno" subtitle="Vai para a central, que lhe responde aqui" back="/pedidos-internos" />
      <form onSubmit={enviar} className="mx-auto max-w-3xl space-y-5 p-4 pb-28 md:p-6">
        {aviso && <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-800">{aviso}</p>}
        {err('geral') && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{err('geral')}</p>}

        <div>
          <span className={rotulo}>Urgência</span>
          <div role="group" aria-label="Urgência" className="inline-flex rounded-xl bg-gray-100 p-1">
            {(['Normal', 'Alta', 'Crítica'] as const).map((u) => (
              <button key={u} type="button" aria-pressed={urgencia === u} onClick={() => setUrgencia(u)}
                className={`h-11 rounded-lg px-5 text-sm font-semibold ${urgencia === u ? (u === 'Normal' ? 'bg-white text-gray-900 shadow-xs' : u === 'Alta' ? 'bg-amber-500 text-white' : 'bg-red-600 text-white') : 'text-gray-500'}`}>
                {u}
              </button>
            ))}
          </div>
          {err('urgencia') && <p className="mt-1 text-sm text-red-600">{err('urgencia')}</p>}
        </div>

        <fieldset className="space-y-3">
          <legend className={rotulo}>Artigos</legend>
          {err('items') && <p className="text-sm text-red-600">{err('items')}</p>}
          {artigos.map((a, i) => (
            <div key={i} className="rounded-xl border border-[#e9ecef] bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-700">Artigo {i + 1}</span>
                {artigos.length > 1 && (
                  <button type="button" onClick={() => setArtigos((x) => x.filter((_, j) => j !== i))} className="h-10 rounded-lg px-3 text-sm font-semibold text-red-700">Tirar</button>
                )}
              </div>
              <div className="grid grid-cols-[1fr_6rem] gap-3 sm:grid-cols-[2fr_6rem_1.5fr]">
                <label className="col-span-1 block">
                  <span className={rotulo}>O quê</span>
                  <input required maxLength={255} value={a.nome} onChange={(e) => muda(i, 'nome', e.target.value)} className={campo} placeholder="Ex.: filtro de óleo" />
                </label>
                <label className="block">
                  <span className={rotulo}>Quantos</span>
                  <input required type="number" inputMode="numeric" min="1" step="1" value={a.quantidade} onChange={(e) => muda(i, 'quantidade', e.target.value)} className={campo} />
                </label>
                <label className="col-span-2 block sm:col-span-1">
                  <span className={rotulo}>Para onde</span>
                  <input required maxLength={255} list="destinos-internos" value={a.destino} onChange={(e) => muda(i, 'destino', e.target.value)} className={campo} placeholder="Ex.: oficina" />
                </label>
              </div>
              {(err(`items.${i}.name`) || err(`items.${i}.quantity`) || err(`items.${i}.destino`)) && (
                <p className="mt-1 text-sm text-red-600">{err(`items.${i}.name`) ?? err(`items.${i}.quantity`) ?? err(`items.${i}.destino`)}</p>
              )}
            </div>
          ))}
          <datalist id="destinos-internos">{destinos.map((d) => <option key={d} value={d} />)}</datalist>
          <button type="button" onClick={() => setArtigos((a) => [...a, { ...VAZIO, destino: a[a.length - 1]?.destino ?? '' }])}
            className="h-12 w-full rounded-xl border border-dashed border-gray-300 bg-white text-sm font-semibold text-gray-700">+ Outro artigo</button>
        </fieldset>

        <label className="block">
          <span className={rotulo}>Fornecedor (se souber)</span>
          <input maxLength={255} value={fornecedor} onChange={(e) => setFornecedor(e.target.value)} className={campo} />
        </label>
        <label className="block">
          <span className={rotulo}>Observações</span>
          <textarea maxLength={2000} rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Para que é, prazo..."
            className="w-full rounded-lg border border-gray-300 bg-white p-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200" />
        </label>

        <AvisarTambem valor={avisar} onChange={setAvisar} />

        <button disabled={busy} className="h-14 w-full rounded-xl bg-accent text-base font-bold text-white disabled:opacity-50">{busy ? 'A enviar...' : 'Enviar à central'}</button>
      </form>
    </>
  );
}
