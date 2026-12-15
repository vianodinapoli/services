'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  atribuirVisitante,
  darSaidaVisitante,
  pessoasParaVisita,
  reduzirFoto,
  type LeituraVisitante,
  type PessoaVisitada,
} from '@/lib/presencasApi';

const campo = 'h-12 w-full rounded-lg border border-gray-300 bg-white px-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200';

/** Cartão de visitante livre: o porteiro escreve os dados e a pessoa visitada é avisada logo. */
export function AtribuirVisitante({ leitura, onFeito, onCancelar }: {
  leitura: LeituraVisitante;
  onFeito: (l: LeituraVisitante) => void;
  onCancelar: () => void;
}) {
  const [nome, setNome] = useState('');
  const [motivo, setMotivo] = useState('');
  const [matricula, setMatricula] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const [pessoas, setPessoas] = useState<PessoaVisitada[]>([]);
  const [procura, setProcura] = useState('');
  const [visitado, setVisitado] = useState<PessoaVisitada | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aGravar, setAGravar] = useState(false);
  const inputFoto = useRef<HTMLInputElement>(null);

  useEffect(() => { pessoasParaVisita().then(setPessoas).catch(() => setErro('Não foi possível carregar a lista de pessoas.')); }, []);

  const filtradas = useMemo(() => {
    const q = procura.trim().toLowerCase();
    if (!q) return [];
    return pessoas.filter((p) => `${p.nome} ${p.detalhe ?? ''}`.toLowerCase().includes(q)).slice(0, 6);
  }, [procura, pessoas]);

  const tirarFoto = async (f?: File) => {
    if (!f) return;
    try { setFoto(await reduzirFoto(f)); } catch (e) { setErro(e instanceof Error ? e.message : 'Foto inválida.'); }
  };

  const gravar = async () => {
    if (!nome.trim()) { setErro('Escreva o nome do visitante.'); return; }
    if (!motivo.trim()) { setErro('Escreva o motivo da visita.'); return; }
    setErro(null);
    setAGravar(true);
    try {
      const r = await atribuirVisitante({
        cartao: leitura.cartao.token, nome: nome.trim(), motivo: motivo.trim(),
        visitado_id: visitado?.id, matricula: matricula.trim() || undefined, foto_viatura: foto ?? undefined,
      });
      onFeito(r);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível gravar a visita.');
    } finally {
      setAGravar(false);
    }
  };

  return (
    <div>
      <div className="text-center">
        <div className="text-xs font-semibold uppercase tracking-wide text-blue-600">Cartão de visitante livre</div>
        <div className="text-3xl font-extrabold text-blue-800">{leitura.cartao.codigo}</div>
        <div className="text-sm text-slate-600">Preencha para atribuir o cartão a quem chegou.</div>
      </div>

      <div className="mt-3 space-y-2">
        <input className={campo} placeholder="Nome do visitante" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />
        <input className={campo} placeholder="Motivo da visita" value={motivo} onChange={(e) => setMotivo(e.target.value)} />

        <div className="rounded-xl bg-white p-2">
          <div className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Vem falar com (é avisado logo)</div>
          {visitado ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-blue-400 bg-blue-50 px-3 py-2">
              <div className="min-w-0">
                <div className="truncate font-semibold text-blue-900">{visitado.nome}</div>
                <div className="truncate text-xs text-blue-700">{visitado.notificacoes ? 'Vai receber a notificação' : 'Sem notificações activas no telemóvel'}</div>
              </div>
              <button type="button" onClick={() => { setVisitado(null); setProcura(''); }} className="h-10 shrink-0 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-600">Mudar</button>
            </div>
          ) : (
            <>
              <input className={campo} placeholder="Procurar pessoa…" value={procura} onChange={(e) => setProcura(e.target.value)} />
              {filtradas.length > 0 && (
                <ul className="mt-1 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {filtradas.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => setVisitado(p)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left">
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-slate-800">{p.nome}</span>
                          {p.detalhe && <span className="block truncate text-xs text-slate-500">{p.detalhe}</span>}
                        </span>
                        {!p.notificacoes && <span className="shrink-0 text-[11px] text-slate-400">sem avisos</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <div className="flex gap-2">
          <input className={campo} placeholder="Matrícula (se vier de carro)" value={matricula} onChange={(e) => setMatricula(e.target.value.toUpperCase())} />
          <input ref={inputFoto} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => tirarFoto(e.target.files?.[0])} />
          <button type="button" onClick={() => inputFoto.current?.click()} className="h-12 shrink-0 rounded-lg border-2 border-slate-300 bg-white px-3 font-semibold text-slate-700">
            {foto ? 'Outra foto' : 'Foto viatura'}
          </button>
        </div>
        {foto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="Foto da viatura" className="h-28 w-full rounded-lg object-cover" />
        )}

        {erro && <div className="rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">{erro}</div>}

        <div className="flex gap-2">
          <button type="button" onClick={onCancelar} className="h-12 flex-1 rounded-lg border border-slate-300 font-semibold text-slate-600">Cancelar</button>
          <button type="button" disabled={aGravar} onClick={gravar} className="h-12 flex-[2] rounded-lg bg-blue-600 font-semibold text-white disabled:opacity-60">
            {aGravar ? 'A gravar…' : 'Atribuir cartão'}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Depois de atribuir, ao ler um cartão em uso (só ver + «Dar saída») e depois da saída. */
export function ResultadoVisitante({ l, onSaida, onFechar }: {
  l: LeituraVisitante;
  onSaida?: (r: LeituraVisitante) => void;
  onFechar?: () => void;
}) {
  const v = l.visita!;
  const [aSair, setASair] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const darSaida = async () => {
    setErro(null);
    setASair(true);
    try {
      onSaida?.(await darSaidaVisitante(v.id));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível registar a saída.');
    } finally {
      setASair(false);
    }
  };

  return (
    <div className="text-center">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Visitante · {l.cartao.codigo}</div>
      <div className="mt-1 truncate text-2xl font-bold text-slate-900">{v.nome}</div>
      <div className="text-sm text-slate-600">{v.motivo}{v.visitado ? ` · com ${v.visitado}` : ''}{v.matricula ? ` · ${v.matricula}` : ''}</div>
      {l.accao === 'atribuido' && (
        <>
          <div className="mt-3 text-3xl font-extrabold text-emerald-700">Entrada {v.entrada}</div>
          {v.visitado && (
            <div className={`mt-1 text-sm font-semibold ${v.avisos_enviados ? 'text-emerald-700' : 'text-amber-700'}`}>
              {v.avisos_enviados ? `${v.visitado} foi avisado.` : `${v.visitado} não tem notificações activas: avise por telefone.`}
            </div>
          )}
        </>
      )}
      {l.accao === 'saida' && (
        <>
          <div className="mt-3 text-3xl font-extrabold text-sky-700">Saída {v.saida}</div>
          <div className="mt-1 text-sm text-sky-700">Esteve {v.duracao}. O cartão {l.cartao.codigo} ficou livre.</div>
        </>
      )}
      {l.accao === 'em_uso' && (
        <>
          <div className="mt-3 text-2xl font-extrabold text-blue-800">No recinto desde {v.entrada}</div>
          <div className="mt-1 text-sm text-blue-700">Há {v.duracao}</div>
          {erro && <div className="mt-2 rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">{erro}</div>}
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={onFechar} className="h-14 flex-1 rounded-lg border border-slate-300 bg-white font-semibold text-slate-600">Fechar</button>
            <button type="button" disabled={aSair} onClick={darSaida} className="h-14 flex-[2] rounded-lg bg-sky-600 text-lg font-bold text-white disabled:opacity-60">
              {aSair ? 'A registar…' : 'Dar saída'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
