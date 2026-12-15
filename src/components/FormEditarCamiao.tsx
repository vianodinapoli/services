'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ObservacoesCampo from '@/components/ObservacoesCampo';
import MotoristaInput from '@/components/MotoristaInput';
import type { Item } from '@/lib/laravel-types';
import { registarNaFila } from '@/lib/offline';
import { urlEditar } from '@/lib/useFila';

export type DadosCamiao = {
  id: number;
  matricula: string;
  motorista: string;
  transportadora: string;
  numero_guia: string;
  tipo_atrelado?: string | null;
  matricula_atrelado_1?: string | null;
  matricula_atrelado_2?: string | null;
  observacoes?: string | null;
  data_iso?: string;
  items?: { operation_item_id?: number; nome: string; quantidade: number }[];
};

const fmt = (n: number) => n.toLocaleString('pt-PT', { maximumFractionDigits: 3 });

const campo =
  'h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-base text-slate-900 shadow-sm placeholder:text-slate-400 ' +
  'transition-colors hover:border-slate-300 focus:border-accent focus:outline-none focus:ring-4 focus:ring-red-100 md:h-14';
const rotulo = 'mb-1.5 block text-sm font-medium text-slate-600';

function Erro({ texto }: { texto?: string }) {
  return texto ? <p className="mt-1.5 text-sm text-red-700">{texto}</p> : null;
}

export default function FormEditarCamiao({
  camiao,
  produtos = [],
  transportadoras = [],
  voltarHref,
}: {
  camiao: DadosCamiao;
  produtos?: Item[];
  transportadoras?: string[];
  voltarHref: string;
}) {
  // Quantidades que este camião já tem, por produto do plano
  const doCamiao: Record<number, number> = {};
  for (const l of camiao.items ?? []) if (l.operation_item_id) doCamiao[l.operation_item_id] = l.quantidade;
  const [qtys, setQtys] = useState<Record<number, string>>(() =>
    Object.fromEntries(produtos.map((p) => [p.id, doCamiao[p.id] ? String(doCamiao[p.id]) : ''])),
  );
  const router = useRouter();
  const [, iniciar] = useTransition();
  const [motorista, setMotorista] = useState((camiao.motorista ?? '').toUpperCase());
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [tipoAtrelado, setTipoAtrelado] = useState(camiao.tipo_atrelado ?? '');

  async function aoSubmeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    setErro(null);
    setErros({});
    setEnviando(true);

    const f = new FormData(e.currentTarget);
    const txt = (k: string) => String(f.get(k) ?? '').trim();
    const corpo = {
      matricula: txt('matricula').toUpperCase(),
      motorista: txt('motorista').toUpperCase(),
      transportadora: txt('transportadora').toUpperCase(),
      numero_guia: txt('numero_guia').toUpperCase(),
      tipo_atrelado: txt('tipo_atrelado') || null,
      matricula_atrelado_1: txt('matricula_atrelado_1').toUpperCase() || null,
      matricula_atrelado_2: tipoAtrelado === 'link' ? txt('matricula_atrelado_2').toUpperCase() || null : null,
      observacoes: txt('observacoes').toUpperCase() || null,
      ...(txt('data') ? { data: txt('data') } : {}),
      // Só manda as quantidades se o plano veio (sem ele não se sabe o saldo)
      ...(produtos.length
        ? { items: Object.fromEntries(produtos.map((p) => [p.id, (qtys[p.id] ?? '').replace(',', '.').trim() || 0])) }
        : {}),
    };

    try {
      // Fica primeiro no tablet; sem rede é enviada quando ela voltar
      const operacaoId = Number(voltarHref.match(/operacoes\/(\d+)/)?.[1] ?? 0);
      const r = await registarNaFila(urlEditar(camiao.id), corpo, `${corpo.matricula} · edição`, operacaoId);

      if (r.r === 'sessao') {
        router.push('/login'); // fica na fila e é enviada depois de entrar
        return;
      }
      if (r.r === 'rejeitado') {
        const mapa: Record<string, string> = {};
        for (const [k, v] of Object.entries(r.erros ?? {})) if (k !== 'geral') mapa[k] = Array.isArray(v) ? String(v[0]) : String(v);
        setErros(mapa);
        setErro(r.msg ?? 'Não foi possível guardar as alterações.');
        return;
      }

      const destino =
        r.r === 'offline'
          ? `${voltarHref}${voltarHref.includes('?') ? '&' : '?'}ok=${encodeURIComponent('Sem rede: a edição ficou guardada no tablet e é enviada quando a rede voltar.')}`
          : voltarHref;
      iniciar(() => {
        router.push(destino);
        router.refresh();
      });
    } catch {
      setErro('Não foi possível guardar as alterações. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={aoSubmeter}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-8"
      noValidate
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        {camiao.data_iso && (
          <label className="block md:col-span-2">
            <span className={rotulo}>Data</span>
            <input type="date" name="data" defaultValue={camiao.data_iso} required className={campo} />
            <Erro texto={erros.data} />
          </label>
        )}

        <label className="block">
          <span className={rotulo}>Matrícula</span>
          <input name="matricula" defaultValue={camiao.matricula} required autoCapitalize="characters" className={`${campo} uppercase`} />
          <Erro texto={erros.matricula} />
        </label>

        <label className="block">
          <span className={rotulo}>Guia</span>
          <input name="numero_guia" defaultValue={camiao.numero_guia} required autoCapitalize="characters" className={`${campo} uppercase`} />
          <Erro texto={erros.numero_guia} />
        </label>

        <label className="block">
          <span className={rotulo}>Motorista</span>
          <MotoristaInput value={motorista} onChange={setMotorista} className={`${campo} uppercase`} />
          <Erro texto={erros.motorista} />
        </label>

        <label className="block">
          <span className={rotulo}>Transportadora</span>
          <input name="transportadora" list="transportadoras-editar" defaultValue={camiao.transportadora} required autoCapitalize="characters" className={`${campo} uppercase`} />
          <datalist id="transportadoras-editar">
            {transportadoras.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <Erro texto={erros.transportadora} />
        </label>

        <label className="block">
          <span className={rotulo}>Atrelado</span>
          <select
            name="tipo_atrelado"
            value={tipoAtrelado}
            onChange={(e) => setTipoAtrelado(e.target.value)}
            className={campo}
          >
            <option value="">Não definido</option>
            <option value="normal">Normal</option>
            <option value="link">Link</option>
          </select>
          <Erro texto={erros.tipo_atrelado} />
        </label>

        {tipoAtrelado && (
          <div className={`grid gap-4 md:col-span-2 ${tipoAtrelado === 'link' ? 'md:grid-cols-2' : ''}`}>
            <label className="block">
              <span className={rotulo}>{tipoAtrelado === 'link' ? 'Matrícula do 1.º atrelado' : 'Matrícula do atrelado'}</span>
              <input
                name="matricula_atrelado_1"
                defaultValue={camiao.matricula_atrelado_1 ?? ''}
                maxLength={20}
                autoCapitalize="characters"
                placeholder="Opcional"
                className={`${campo} uppercase`}
              />
              <Erro texto={erros.matricula_atrelado_1} />
            </label>
            {tipoAtrelado === 'link' && (
              <label className="block">
                <span className={rotulo}>Matrícula do 2.º atrelado</span>
                <input
                  name="matricula_atrelado_2"
                  defaultValue={camiao.matricula_atrelado_2 ?? ''}
                  maxLength={20}
                  autoCapitalize="characters"
                  placeholder="Opcional"
                  className={`${campo} uppercase`}
                />
                <Erro texto={erros.matricula_atrelado_2} />
              </label>
            )}
          </div>
        )}

        {produtos.length > 0 && (
          <fieldset className="md:col-span-2">
            <legend className={rotulo}>Quantidades</legend>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {produtos.map((p) => {
                // O saldo inclui o que este camião já tem (está a ser corrigido, não somado)
                const saldo = p.saldo + (doCamiao[p.id] ?? 0);
                return (
                  <div key={p.id} className="px-4 py-3">
                    <label className="flex items-center justify-between gap-4">
                      <span className="text-slate-800">
                        <span className="font-semibold">{p.nome}</span>
                        <span className={`block text-xs ${saldo < 0 ? 'font-semibold text-violet-700' : 'text-slate-500'}`}>
                          {saldo < 0 ? `Já acima do plano: +${fmt(-saldo)}` : `Disponível: ${fmt(saldo)}`} {p.unidade_label}
                        </span>
                      </span>
                      <input
                        inputMode="decimal"
                        aria-label={`Quantidade de ${p.nome}`}
                        value={qtys[p.id] ?? ''}
                        onChange={(e) => setQtys({ ...qtys, [p.id]: e.target.value })}
                        className={`${campo} !w-36 text-right`}
                      />
                    </label>
                    {(() => {
                      const q = parseFloat(String(qtys[p.id] ?? '').replace(',', '.')) || 0;
                      const mais = q - Math.max(saldo, 0);
                      return q > 0 && mais > 0.0005 ? (
                        <p className="mt-1 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700">
                          Acima do plano: +{fmt(mais)} {p.unidade_label} de carga a mais. A correcção continua normalmente.
                        </p>
                      ) : null;
                    })()}
                    <Erro texto={erros[`items.${p.id}`]} />
                  </div>
                );
              })}
            </div>
            <Erro texto={erros.items} />
          </fieldset>
        )}

        <p className="md:col-span-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
          A assinatura do motorista não se altera.
        </p>

        <div className="md:col-span-2">
          <ObservacoesCampo defaultValue={camiao.observacoes} erro={erros.observacoes} />
        </div>
      </div>

      {erro && (
        <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-base text-red-700">
          {erro}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={voltarHref}
          className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-base font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] md:h-14 md:px-8"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={enviando}
          className="h-12 rounded-xl bg-accent px-6 text-base font-semibold text-white transition hover:opacity-90 active:scale-[0.98] disabled:opacity-60 md:h-14 md:px-8"
        >
          {enviando ? 'A guardar…' : 'Guardar alterações'}
        </button>
      </div>
    </form>
  );
}
