'use client';

import { useState } from 'react';
import { atenderPedido, recusarPedido } from '@/lib/pedidosApi';
import type { PedidoCombustivel } from '@/types/pedidos';
import { acharEquipamento, TIPOS_EQUIPAMENTO } from '@/lib/equipamentos';
import type { Equipamento, Tanque, TipoEquipamento } from '@/types/fuel';

const inputCls =
  'w-full h-12 rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-base text-gray-900 placeholder:text-gray-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 focus:bg-white';
const labelCls = 'block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1.5';
const litros = (n: number) => `${n.toLocaleString('pt-PT', { maximumFractionDigits: 2 })} L`;

function hora(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function Cartao({ p, tanques, empresas, equipamentos, onTratado }: {
  p: PedidoCombustivel; tanques: Tanque[]; empresas: string[]; equipamentos: Equipamento[]; onTratado: (msg: string) => void;
}) {
  const [aberto, setAberto] = useState<'' | 'atender' | 'recusar'>('');
  const [tank, setTank] = useState('');
  const [ini, setIni] = useState('');
  const [fim, setFim] = useState('');
  const [empresa, setEmpresa] = useState(p.local_tipo === 'empresa' ? p.local : '');
  const [nota, setNota] = useState('');
  const [motivo, setMotivo] = useState('');
  const [destino, setDestino] = useState('');
  const [tipo, setTipo] = useState<TipoEquipamento | ''>(p.leitura_tipo === 'horimetro' ? 'maquina' : '');
  const classificado = !!acharEquipamento(equipamentos, p.matricula)?.tipo;
  const [erro, setErro] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const total = Math.max(0, Math.round((Number(fim) - Number(ini)) * 100) / 100) || 0;
  const aMais = ini !== '' && fim !== '' && total > p.quantidade;

  async function enviar(fazer: () => Promise<{ message: string }>) {
    if (busy) return;
    setBusy(true);
    setErro(null);
    try {
      onTratado((await fazer()).message);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível guardar.');
      setBusy(false);
    }
  }

  function atender(e: React.FormEvent) {
    e.preventDefault();
    if (Number(fim) <= Number(ini)) { setErro('O contador final tem de ser maior que o inicial.'); return; }
    enviar(() => atenderPedido(p.id, {
      tank_id: Number(tank), start_counter: Number(ini), end_counter: Number(fim),
      company: empresa.trim(), notes: nota.trim() || undefined, motivo: aMais ? motivo.trim() : undefined,
      destino: destino.trim() || undefined,
      tipo: classificado || !tipo ? undefined : tipo,
    }));
  }

  return (
    <li className="rounded-xl border border-gray-200 border-l-4 border-l-blue-600 bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span>
          <b className="text-lg text-gray-900">{p.matricula}</b>{' '}
          <span className="text-xs text-gray-500">nº {p.id} · {p.pedido_por} · {hora(p.criado_em)}</span>
        </span>
        <b className="text-lg text-emerald-700">{litros(p.quantidade)}</b>
      </div>
      <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-700">
        <div><dt className="inline text-gray-400">{p.leitura_tipo === 'km' ? 'Km' : 'Horímetro'}: </dt><dd className="inline">{p.leitura_texto}</dd></div>
        <div><dt className="inline text-gray-400">Operador: </dt><dd className="inline">{p.operador}</dd></div>
        <div><dt className="inline text-gray-400">{p.local_tipo === 'empresa' ? 'Empresa' : 'Localização'}: </dt><dd className="inline">{p.local}</dd></div>
        {p.aprovado_por && <div><dt className="inline text-gray-400">Aprovado por: </dt><dd className="inline">{p.aprovado_por}</dd></div>}
        {p.referencia && <div><dt className="inline text-gray-400">Ref.: </dt><dd className="inline">{p.referencia}</dd></div>}
      </dl>
      {p.ultimo_km != null && p.leitura < p.ultimo_km && (
        <p className="mt-1 text-sm text-red-600">O último km registado desta matrícula foi {p.ultimo_km.toLocaleString('pt-PT')}: confirme.</p>
      )}

      <div className="mt-3 flex gap-2">
        <button data-grava type="button" onClick={() => { setErro(null); setAberto(aberto === 'atender' ? '' : 'atender'); }}
          className="h-11 flex-1 rounded-xl bg-emerald-600 text-sm font-bold text-white active:scale-[0.98]">Atender</button>
        <button data-grava type="button" onClick={() => { setErro(null); setAberto(aberto === 'recusar' ? '' : 'recusar'); }}
          className="h-11 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-700">Recusar</button>
      </div>

      {aberto === 'atender' && (
        <form onSubmit={atender} className="mt-3 space-y-3">
          <div>
            <label className={labelCls}>Tanque *</label>
            <select required value={tank} onChange={(e) => setTank(e.target.value)} className={inputCls}>
              <option value="">Escolha o tanque...</option>
              {tanques.map((t) => (
                <option key={t.id} value={t.id} disabled={Number(t.stock_atual) <= 0}>
                  {t.nome}{t.owner ? ` · ${t.owner}` : ''} ({litros(Number(t.stock_atual))})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Contador inicial *</label>
              <input required type="number" inputMode="decimal" min="0" step="any" value={ini} onChange={(e) => setIni(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Contador final *</label>
              <input required type="number" inputMode="decimal" min="0" step="any" value={fim} onChange={(e) => setFim(e.target.value)} className={inputCls} /></div>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Total a abastecer</span>
            <span className="text-xl font-extrabold tabular-nums text-emerald-700">{litros(total)}</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className={labelCls}>Empresa *</label>
              <input required placeholder="Quem leva o combustível" list={`emp-${p.id}`} maxLength={100} value={empresa} onChange={(e) => setEmpresa(e.target.value)} className={inputCls} />
              <datalist id={`emp-${p.id}`}>{empresas.map((x) => <option key={x} value={x} />)}</datalist></div>
            {!classificado && (
              <div><label className={labelCls}>Equipamento *</label>
                <select required value={tipo} onChange={(e) => setTipo(e.target.value as TipoEquipamento | '')} className={inputCls}>
                  <option value="">Escolha...</option>
                  {TIPOS_EQUIPAMENTO.map((t) => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
                </select></div>
            )}
            <div><label className={labelCls}>Destino</label>
              <input maxLength={100} placeholder="Opcional" list="destinos-list" value={destino} onChange={(e) => setDestino(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Nota</label>
              <input maxLength={150} placeholder="Opcional" value={nota} onChange={(e) => setNota(e.target.value)} className={inputCls} /></div>
          </div>
          {aMais && (
            <div><label className={`${labelCls} !text-red-600`}>Deu mais do que o pedido: porquê? *</label>
              <input required minLength={5} maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} className={inputCls} /></div>
          )}
          {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{erro}</p>}
          <button disabled={busy} className="h-12 w-full rounded-xl bg-emerald-600 text-base font-bold text-white disabled:opacity-50">
            {busy ? 'A guardar...' : 'Confirmar abastecimento'}
          </button>
        </form>
      )}

      {aberto === 'recusar' && (
        <form onSubmit={(e) => { e.preventDefault(); enviar(() => recusarPedido(p.id, motivo.trim())); }} className="mt-3 space-y-3">
          <div><label className={labelCls}>Motivo da recusa *</label>
            <input required minLength={5} maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} className={inputCls} /></div>
          {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{erro}</p>}
          <button disabled={busy} className="h-12 w-full rounded-xl bg-red-600 text-base font-bold text-white disabled:opacity-50">
            {busy ? 'A guardar...' : 'Confirmar recusa'}
          </button>
        </form>
      )}
    </li>
  );
}

/** Pedidos por atender: o operador da bomba preenche o resto dos dados. */
export default function ModalPedidos({ pedidos, porAprovar, tanques, empresas, equipamentos, onFechar, onTratado }: {
  pedidos: PedidoCombustivel[]; porAprovar: number; tanques: Tanque[]; empresas: string[]; equipamentos: Equipamento[]; onFechar: () => void; onTratado: (msg: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Pedidos de combustível">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-2xl bg-gray-50 shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <h3 className="text-base font-bold text-gray-900">Pedidos de combustível ({pedidos.length})</h3>
          <button type="button" onClick={onFechar} className="h-11 rounded-lg px-3 text-sm font-semibold text-gray-500 hover:bg-gray-100">Fechar</button>
        </div>
        <ul className="space-y-3 overflow-y-auto p-4">
          {porAprovar > 0 && <li className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">{porAprovar} {porAprovar === 1 ? 'pedido à espera' : 'pedidos à espera'} de aprovação do gestor.</li>}
          {pedidos.length === 0 && <li className="py-10 text-center text-sm text-gray-500">Sem pedidos aprovados por atender.</li>}
          {pedidos.map((p) => <Cartao key={p.id} p={p} tanques={tanques} empresas={empresas} equipamentos={equipamentos} onTratado={onTratado} />)}
        </ul>
      </div>
    </div>
  );
}
