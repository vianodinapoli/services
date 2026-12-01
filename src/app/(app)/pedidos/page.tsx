'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Notificacoes from '@/components/Notificacoes';
import PageHeader from '@/components/PageHeader';
import { cancelarPedido, ErroApi, meusPedidos, URL_PEDIDOS } from '@/lib/pedidosApi';
import { registarNaFila } from '@/lib/offline';
import { ESTADOS, hora, litros, sessaoExpirada } from '@/lib/pedidosUi';
import type { LeituraTipo, LocalTipo, NovoPedido, PedidoCombustivel } from '@/types/pedidos';

const input =
  'h-14 w-full rounded-lg border border-gray-300 bg-white px-4 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200';

function Campo({ label, erro, children }: { label: string; erro?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</span>
      {children}
      {erro && <span className="mt-1 block text-sm text-red-600">{erro}</span>}
    </label>
  );
}

const VAZIO = { matricula: '', leitura: '', operador: '', referencia: '', quantidade: '', local: '' };

export default function PedidosPage() {
  const [f, setF] = useState(VAZIO);
  const [tipo, setTipo] = useState<LeituraTipo>('km');
  const [localTipo, setLocalTipo] = useState<LocalTipo>('empresa');
  const [erros, setErros] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<{ cor: string; txt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pedidos, setPedidos] = useState<PedidoCombustivel[]>([]);
  const [locais, setLocais] = useState<string[]>([]);
  const [semRede, setSemRede] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const r = await meusPedidos();
      setPedidos(r.pedidos);
      setLocais(r.locais);
      setSemRede(false);
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) sessaoExpirada();
      else setSemRede(true);
    }
  }, []);

  useEffect(() => {
    carregar();
    const t = setInterval(() => { if (document.visibilityState === 'visible') carregar(); }, 15000);
    window.addEventListener('fila-mudou', carregar); // um pedido guardado sem rede acabou de ser enviado
    return () => { clearInterval(t); window.removeEventListener('fila-mudou', carregar); };
  }, [carregar]);

  const err = (k: string) => erros[k]?.[0];
  const muda = (k: keyof typeof VAZIO) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErros({});
    setAviso(null);
    const dados: NovoPedido = {
      matricula: f.matricula.trim().toUpperCase(), leitura_tipo: tipo, leitura: Number(f.leitura), operador: f.operador.trim(),
      referencia: f.referencia.trim() || undefined, quantidade: Number(f.quantidade), local: f.local.trim(), local_tipo: localTipo,
    };
    try {
      const r = await registarNaFila(URL_PEDIDOS, { ...dados }, `Pedido ${dados.matricula} · ${litros(dados.quantidade)}`);
      if (r.r === 'rejeitado') { setErros(r.erros ?? { geral: [r.msg ?? 'Dados inválidos.'] }); return; }
      if (r.r === 'sessao') { sessaoExpirada(); return; } // fica guardado e segue depois de entrar
      setAviso(r.r === 'ok'
        ? { cor: 'bg-emerald-50 text-emerald-800', txt: 'Pedido enviado para aprovação do gestor.' }
        : { cor: 'bg-amber-50 text-amber-800', txt: 'Sem rede: o pedido ficou guardado no tablet e será enviado quando voltar.' });
      setF(VAZIO);
      carregar();
    } catch {
      setErros({ geral: ['Não foi possível guardar o pedido neste tablet.'] });
    } finally {
      setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function cancelar(p: PedidoCombustivel) {
    if (!confirm(`Cancelar o pedido de ${p.matricula}?`)) return;
    try {
      setAviso({ cor: 'bg-gray-100 text-gray-700', txt: (await cancelarPedido(p.id)).message });
    } catch (e) {
      setAviso({ cor: 'bg-red-50 text-red-700', txt: e instanceof Error ? e.message : 'Não foi possível cancelar.' });
    }
    carregar();
  }

  return (
    <>
      <PageHeader title="Pedir combustível" subtitle="O gestor aprova e a bomba completa o abastecimento" />

      <div className="mx-auto max-w-6xl px-4 pt-4 empty:hidden md:px-6">
        <Notificacoes para="quando um pedido for feito, aprovado, recusado ou atendido" />
      </div>

      <div className="mx-auto grid max-w-6xl gap-5 p-4 pb-28 md:p-6 lg:grid-cols-5">
        <form onSubmit={onSubmit} className="space-y-4 self-start rounded-xl border border-[#e9ecef] bg-white p-5 lg:col-span-3">
          {aviso && <p role="status" className={`rounded-lg p-3 ${aviso.cor}`}>{aviso.txt}</p>}
          {err('geral') && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{err('geral')}</p>}

          <Campo label="Matrícula ou ID" erro={err('matricula')}>
            <input required maxLength={50} value={f.matricula} onChange={muda('matricula')} className={`${input} uppercase`} placeholder="ABC-123-MC ou ID do equipamento" autoComplete="off" />
          </Campo>

          <div>
            <div className="mb-2 inline-flex rounded-xl bg-gray-100 p-1" role="group" aria-label="Tipo de leitura">
              {(['km', 'horimetro'] as const).map((t) => (
                <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)}
                  className={`h-11 rounded-lg px-5 text-sm font-semibold ${tipo === t ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'}`}>
                  {t === 'km' ? 'Km' : 'Horímetro'}
                </button>
              ))}
            </div>
            <Campo label={tipo === 'km' ? 'Km da viatura' : 'Horímetro (horas)'} erro={err('leitura')}>
              <input required type="number" inputMode="decimal" min="0" step={tipo === 'km' ? '1' : '0.1'} value={f.leitura} onChange={muda('leitura')} className={input} />
            </Campo>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Operador" erro={err('operador')}>
              <input required maxLength={100} value={f.operador} onChange={muda('operador')} className={input} placeholder="Nome" />
            </Campo>
            <Campo label="Referência" erro={err('referencia')}>
              <input maxLength={100} value={f.referencia} onChange={muda('referencia')} className={input} placeholder="Opcional" />
            </Campo>
            <Campo label="Quantidade (L)" erro={err('quantidade')}>
              <input required type="number" inputMode="decimal" min="1" step="any" value={f.quantidade} onChange={muda('quantidade')} className={input} />
            </Campo>
          </div>

          <div>
            <div className="mb-2 inline-flex rounded-xl bg-gray-100 p-1" role="group" aria-label="Empresa ou localização">
              {(['empresa', 'localizacao'] as const).map((t) => (
                <button key={t} type="button" aria-pressed={localTipo === t} onClick={() => setLocalTipo(t)}
                  className={`h-11 rounded-lg px-5 text-sm font-semibold ${localTipo === t ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'}`}>
                  {t === 'empresa' ? 'Empresa' : 'Localização'}
                </button>
              ))}
            </div>
            <Campo label={localTipo === 'empresa' ? 'Empresa' : 'Localização'} erro={err('local')}>
              <input required maxLength={100} list="locais-pedido" value={f.local} onChange={muda('local')} className={input}
                placeholder={localTipo === 'empresa' ? 'Quem leva o combustível' : 'Onde está o equipamento'} />
              <datalist id="locais-pedido">{locais.map((l) => <option key={l} value={l} />)}</datalist>
            </Campo>
          </div>

          <button disabled={busy} className="h-14 w-full rounded-xl bg-accent text-base font-bold text-white active:scale-[0.99] disabled:opacity-50">
            {busy ? 'A enviar...' : 'Enviar pedido'}
          </button>
        </form>

        <section className="lg:col-span-2">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold uppercase tracking-wide text-gray-500">Os meus pedidos</h2>
            <Link href="/pedidos/lista" className="flex h-11 items-center rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700">Ver lista</Link>
          </div>
          {semRede && <p className="mb-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Sem ligação: a lista pode estar desactualizada.</p>}
          <ul className="space-y-2">
            {pedidos.length === 0 && <li className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">Ainda não fez pedidos.</li>}
            {pedidos.map((p) => (
              <li key={p.id} className="rounded-xl border border-[#e9ecef] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <b className="text-gray-900">{p.matricula}</b>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${ESTADOS[p.estado].cls}`}>{ESTADOS[p.estado].rotulo}</span>
                </div>
                <div className="mt-1 text-sm text-gray-600">
                  {litros(p.quantidade)}{p.litros_dados !== null && <> pedidos · <b>{litros(p.litros_dados)} dados</b></>} · {p.leitura_texto} · {p.local}
                </div>
                <div className="text-xs text-gray-400">nº {p.id} · {hora(p.criado_em)}{p.aprovado_por && ` · aprovado por ${p.aprovado_por}`}{p.tratado_por && ` · ${p.tratado_por} ${hora(p.tratado_em)}`}</div>
                {p.motivo && <div className="mt-1 text-sm italic text-gray-600">“{p.motivo}”</div>}
                {(p.estado === 'pendente' || p.estado === 'aprovado') && (
                  <button type="button" onClick={() => cancelar(p)} className="mt-2 h-11 rounded-lg border border-gray-200 px-4 text-sm font-semibold text-gray-600">Cancelar pedido</button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
