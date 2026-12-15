'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import PageHeader from '@/components/PageHeader';
import LeitorQr from '@/components/LeitorQr';
import { AtribuirVisitante, ResultadoVisitante } from '@/components/PresencaVisitante';
import { ErroApi } from '@/lib/pedidosApi';
import {
  enviarFila,
  filaPresencas,
  guardarNaFila,
  lerCartao,
  mudarViatura,
  presentesHoje,
  registarBafometro,
  type Hoje,
  type Leitura,
  type LeituraVisitante,
} from '@/lib/presencasApi';

type Ecra =
  | { tipo: 'leitura'; l: Leitura }
  | { tipo: 'visitante'; v: LeituraVisitante }
  | { tipo: 'erro'; msg: string }
  | { tipo: 'offline' }
  | null;

/** Som curto: agudo = ok, grave = problema. */
function apito(ok: boolean) {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = ok ? 1046 : 220;
    o.type = ok ? 'sine' : 'square';
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (ok ? 0.25 : 0.5));
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + (ok ? 0.25 : 0.5));
  } catch { /* sem som */ }
}

const campo = 'h-12 w-full rounded-lg border border-gray-300 bg-white px-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200';

export default function PresencasPage() {
  const [ecra, setEcra] = useState<Ecra>(null);
  const [camara, setCamara] = useState(false); // só liga quando o porteiro toca no ícone
  const [hoje, setHoje] = useState<Hoje | null>(null);
  const [naFila, setNaFila] = useState(0);
  const [aOcupar, setAOcupar] = useState(false); // a escolher viatura ou a fazer bafómetro: não limpa o ecrã
  const [outra, setOutra] = useState(false);
  const [viaturaMsg, setViaturaMsg] = useState<string | null>(null);
  const [baf, setBaf] = useState<{ aberto: boolean; valor: string; t1: string; t2: string; obs: string; msg: string | null; positivo?: boolean }>({ aberto: false, valor: '', t1: '', t2: '', obs: '', msg: null });
  const limpar = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aLer = useRef(false);

  const actualizar = useCallback(() => {
    presentesHoje().then(setHoje).catch(() => {});
    setNaFila(filaPresencas().length);
  }, []);

  useEffect(() => {
    actualizar();
    const enviar = () => enviarFila().then((n) => { if (n) actualizar(); setNaFila(filaPresencas().length); });
    enviar();
    const i = setInterval(() => { enviar(); actualizar(); }, 30000);
    window.addEventListener('online', enviar);
    return () => { clearInterval(i); window.removeEventListener('online', enviar); };
  }, [actualizar]);

  const agendarLimpeza = (ms: number) => {
    if (limpar.current) clearTimeout(limpar.current);
    limpar.current = setTimeout(() => { setEcra(null); setOutra(false); setViaturaMsg(null); }, ms);
  };

  const onLer = useCallback(async (lido: string) => {
    if (aLer.current || aOcupar) return;
    // Fica só com o código do cartão. Os cartões impressos antes da correcção trazem os códigos
    // dos cartões anteriores no mesmo QR: o do próprio cartão é o último.
    const texto = lido.match(/FEM[PV]:[A-Za-z0-9]{32}/g)?.pop() ?? '';
    const visitante = texto.startsWith('FEMV:');
    if (!texto) {
      apito(false);
      setEcra({ tipo: 'erro', msg: 'Este código não é um cartão de acesso FEM.' });
      agendarLimpeza(4000);
      return;
    }
    aLer.current = true;
    try {
      const r = await lerCartao(texto);
      if ('tipo' in r && r.tipo === 'visitante') {
        apito(true);
        setEcra({ tipo: 'visitante', v: r });
        if (r.accao === 'livre') {
          // Fica no ecrã até gravar ou cancelar
          setAOcupar(true);
          if (limpar.current) clearTimeout(limpar.current);
        } else {
          // Em uso: mostra a visita e o botão «Dar saída»; sai sozinho se ninguém tocar
          agendarLimpeza(30000);
        }
        actualizar();
        return;
      }
      const l = r as Leitura;
      apito(l.accao !== 'repetida' && !l.atrasado);
      setOutra(false);
      setViaturaMsg(null);
      setBaf({ aberto: false, valor: '', t1: '', t2: '', obs: '', msg: null });
      setEcra({ tipo: 'leitura', l });
      agendarLimpeza(l.viaturas.length && l.accao === 'entrada' ? 25000 : 10000);
      actualizar();
    } catch (e) {
      if (e instanceof ErroApi && e.status === 0 && visitante) {
        apito(false);
        setEcra({ tipo: 'erro', msg: 'Sem rede: não é possível atribuir nem devolver cartões de visitante agora. Tente daqui a pouco.' });
      } else if (e instanceof ErroApi && e.status === 0) {
        guardarNaFila(texto);
        setNaFila(filaPresencas().length);
        apito(true);
        setEcra({ tipo: 'offline' });
      } else {
        apito(false);
        setEcra({ tipo: 'erro', msg: e instanceof Error ? e.message : 'Não foi possível ler o cartão.' });
      }
      agendarLimpeza(5000);
    } finally {
      aLer.current = false;
    }
  }, [aOcupar, actualizar]);

  // Só em desenvolvimento: simular uma leitura sem câmara (window.__lerCartao('FEMP:...'))
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    (window as unknown as { __lerCartao?: (t: string) => void }).__lerCartao = onLer;
  }, [onLer]);

  const escolherViatura = async (l: Leitura, id: number) => {
    try {
      const r = await mudarViatura(l.registo.id, id);
      setViaturaMsg(`Viatura registada: ${r.matricula}`);
      setOutra(false);
      setAOcupar(false);
      agendarLimpeza(4000);
    } catch (e) {
      setViaturaMsg(e instanceof Error ? e.message : 'Não foi possível gravar a viatura.');
    }
  };

  const gravarBafometro = async (l: Leitura) => {
    const valor = Number(baf.valor.replace(',', '.'));
    if (!baf.valor || !Number.isFinite(valor)) { setBaf({ ...baf, msg: 'Escreva o valor que o bafómetro mostrou.' }); return; }
    try {
      const r = await registarBafometro({ pessoa_id: l.pessoa.id, valor, observacoes: baf.obs || undefined, testemunhas: [baf.t1, baf.t2].filter(Boolean) });
      apito(!r.positivo);
      setBaf({ ...baf, aberto: false, positivo: r.positivo, msg: r.positivo
        ? 'POSITIVO. Todos foram avisados. Imprima o auto na central para a pessoa e as testemunhas assinarem.'
        : 'Teste negativo registado.' });
      setAOcupar(false);
      agendarLimpeza(r.positivo ? 20000 : 5000);
    } catch (e) {
      setBaf({ ...baf, msg: e instanceof Error ? e.message : 'Não foi possível gravar o teste.' });
    }
  };

  const l = ecra?.tipo === 'leitura' ? ecra.l : null;
  const vis = ecra?.tipo === 'visitante' ? ecra.v : null;
  const cor = !ecra ? 'border-slate-200 bg-white'
    : vis ? (vis.accao === 'livre' || vis.accao === 'em_uso' ? 'border-blue-300 bg-blue-50' : vis.accao === 'saida' ? 'border-sky-300 bg-sky-50' : 'border-emerald-300 bg-emerald-50')
    : ecra.tipo === 'erro' ? 'border-red-300 bg-red-50'
    : ecra.tipo === 'offline' ? 'border-amber-300 bg-amber-50'
    : l!.accao === 'repetida' ? 'border-slate-300 bg-slate-50'
    : l!.atrasado ? 'border-orange-300 bg-orange-50'
    : l!.accao === 'saida' ? 'border-sky-300 bg-sky-50'
    : 'border-emerald-300 bg-emerald-50';

  return (
    <>
      <PageHeader title="Presenças" subtitle="Leitura dos cartões de acesso" />
      <div className="grid gap-4 p-3 md:grid-cols-[1.25fr_1fr] md:p-5" style={{ minHeight: 'calc(100dvh - 72px)' }}>
        <div className="h-[46vh] md:h-[calc(100dvh-110px)]">
          {camara ? (
            <div className="relative h-full w-full">
              <LeitorQr onLer={onLer} parado={aOcupar} />
              <button type="button" onClick={() => setCamara(false)}
                className="absolute left-4 top-12 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-slate-800 shadow active:scale-95">
                Fechar câmara
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setCamara(true)}
              className="flex h-full w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-700 active:scale-[0.99]">
              <span className="flex h-36 w-36 items-center justify-center rounded-full bg-accent text-white shadow-lg md:h-44 md:w-44">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-20 w-20 md:h-24 md:w-24" aria-hidden="true">
                  <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
                  <rect x="8" y="8" width="3" height="3" /><rect x="13" y="8" width="3" height="3" /><rect x="8" y="13" width="3" height="3" /><path d="M13 13h3v3" />
                </svg>
              </span>
              <span className="text-xl font-bold">Ler cartão</span>
              <span className="text-sm text-slate-500">Toque para abrir a câmara</span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3">
          {/* Resultado da leitura */}
          <div className={`rounded-2xl border-2 p-4 transition-colors ${cor}`}>
            {!ecra && (
              <div className="py-8 text-center text-slate-500">
                <div className="text-lg font-semibold text-slate-700">Pronto a ler</div>
                <p className="mt-1 text-sm">A primeira leitura do dia é a entrada, a seguinte é a saída.</p>
              </div>
            )}
            {ecra?.tipo === 'erro' && <div className="py-6 text-center text-lg font-semibold text-red-700">{ecra.msg}</div>}
            {ecra?.tipo === 'offline' && (
              <div className="py-6 text-center">
                <div className="text-lg font-semibold text-amber-800">Sem rede: leitura guardada</div>
                <p className="mt-1 text-sm text-amber-700">Fica com a hora de agora e é enviada sozinha quando a rede voltar.</p>
              </div>
            )}
            {vis && vis.accao === 'livre' && (
              <AtribuirVisitante
                leitura={vis}
                onFeito={(r) => { apito(true); setAOcupar(false); setEcra({ tipo: 'visitante', v: r }); agendarLimpeza(10000); actualizar(); }}
                onCancelar={() => { setAOcupar(false); setEcra(null); }}
              />
            )}
            {vis && vis.accao !== 'livre' && vis.visita && (
              <ResultadoVisitante
                l={vis}
                onSaida={(r) => { apito(true); setEcra({ tipo: 'visitante', v: r }); agendarLimpeza(8000); actualizar(); }}
                onFechar={() => { if (limpar.current) clearTimeout(limpar.current); setEcra(null); }}
              />
            )}
            {l && (
              <div>
                <div className="flex items-center gap-4">
                  {l.pessoa.foto
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={l.pessoa.foto} alt="" className="h-20 w-20 rounded-2xl object-cover" />
                    : <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-slate-400">{l.pessoa.nome.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase()}</div>}
                  <div className="min-w-0">
                    <div className="truncate text-xl font-bold text-slate-900">{l.pessoa.nome}</div>
                    <div className="text-sm text-slate-600">{l.pessoa.empresa} · {l.pessoa.tipo === 'motorista' ? 'Motorista' : 'Trabalhador'}{l.pessoa.funcao ? ` · ${l.pessoa.funcao}` : ''}</div>
                    <div className="text-xs text-slate-500">{l.pessoa.codigo}</div>
                  </div>
                </div>

                <div className="mt-4 text-center">
                  {l.accao === 'entrada' && (
                    <>
                      <div className={`text-3xl font-extrabold ${l.atrasado ? 'text-orange-600' : 'text-emerald-700'}`}>Entrada {l.registo.entrada}</div>
                      {l.registo.meio_dia
                        ? <div className="mt-1 font-semibold text-sky-700">Entrou a meio do dia (hora {l.registo.hora_entrada})</div>
                        : l.atrasado
                          ? <div className="mt-1 font-semibold text-orange-700">Atrasado {l.registo.atraso_min} min · hora {l.registo.hora_entrada}. A central foi avisada.</div>
                          : <div className="mt-1 text-sm text-emerald-700">{l.registo.atraso_min < 0 ? `${-l.registo.atraso_min} min antes da hora` : 'A horas'}</div>}
                    </>
                  )}
                  {l.accao === 'saida' && <div className="text-3xl font-extrabold text-sky-700">Saída {l.registo.saida}</div>}
                  {l.accao === 'repetida' && <div className="text-xl font-bold text-slate-600">Já registado agora mesmo ({l.registo.saida ?? l.registo.entrada})</div>}
                </div>

                {/* Viatura do dia */}
                {l.accao === 'entrada' && l.viaturas.length > 0 && (
                  <div className="mt-4 rounded-xl bg-white p-3">
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Viatura de hoje</div>
                    {viaturaMsg && <div className="mb-2 text-sm font-semibold text-emerald-700">{viaturaMsg}</div>}
                    {!outra ? (
                      <div className="flex gap-2">
                        {l.pessoa.viatura && (
                          <button type="button" onClick={() => { setViaturaMsg(`Mesma viatura: ${l.pessoa.viatura!.matricula}`); agendarLimpeza(3000); }}
                            className="h-12 flex-1 rounded-lg border-2 border-emerald-500 bg-emerald-50 font-semibold text-emerald-800">
                            Mesma ({l.pessoa.viatura.matricula})
                          </button>
                        )}
                        <button type="button" onClick={() => { setOutra(true); setAOcupar(true); if (limpar.current) clearTimeout(limpar.current); }}
                          className="h-12 flex-1 rounded-lg border-2 border-slate-300 bg-white font-semibold text-slate-700">
                          {l.pessoa.viatura ? 'Outra viatura' : 'Escolher viatura'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <select className={campo} defaultValue="" onChange={(e) => e.target.value && escolherViatura(l, Number(e.target.value))}>
                          <option value="">Escolha a viatura…</option>
                          {l.viaturas.map((v) => <option key={v.id} value={v.id}>{v.matricula}{v.empresa ? ` · ${v.empresa}` : ''}</option>)}
                        </select>
                        <button type="button" onClick={() => { setOutra(false); setAOcupar(false); agendarLimpeza(5000); }} className="h-12 rounded-lg border border-slate-300 px-4 font-semibold text-slate-600">Cancelar</button>
                      </div>
                    )}
                  </div>
                )}

                {/* Bafómetro */}
                {l.accao !== 'repetida' && (
                  <div className="mt-3">
                    {baf.msg && <div className={`mb-2 rounded-lg p-3 text-sm font-semibold ${baf.positivo ? 'bg-red-600 text-white' : baf.aberto ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{baf.msg}</div>}
                    {!baf.aberto ? (
                      <button type="button" onClick={() => { setBaf({ ...baf, aberto: true, msg: null }); setAOcupar(true); if (limpar.current) clearTimeout(limpar.current); }}
                        className="h-11 w-full rounded-lg border-2 border-red-300 bg-white font-semibold text-red-700">
                        Teste de bafómetro
                      </button>
                    ) : (
                      <div className="space-y-2 rounded-xl bg-white p-3">
                        <input className={campo} inputMode="decimal" placeholder="Valor (g/L), ex. 0,00" value={baf.valor} onChange={(e) => setBaf({ ...baf, valor: e.target.value })} autoFocus />
                        <div className="grid grid-cols-2 gap-2">
                          <input className={campo} placeholder="Testemunha 1" value={baf.t1} onChange={(e) => setBaf({ ...baf, t1: e.target.value })} />
                          <input className={campo} placeholder="Testemunha 2" value={baf.t2} onChange={(e) => setBaf({ ...baf, t2: e.target.value })} />
                        </div>
                        <input className={campo} placeholder="Observações (opcional)" value={baf.obs} onChange={(e) => setBaf({ ...baf, obs: e.target.value })} />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => { setBaf({ ...baf, aberto: false, msg: null }); setAOcupar(false); agendarLimpeza(4000); }} className="h-12 flex-1 rounded-lg border border-slate-300 font-semibold text-slate-600">Cancelar</button>
                          <button type="button" onClick={() => gravarBafometro(l)} className="h-12 flex-1 rounded-lg bg-red-600 font-semibold text-white">Gravar teste</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Resumo de hoje */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex gap-3">
              <div className="flex-1 rounded-xl bg-emerald-50 p-3 text-center"><div className="text-2xl font-bold text-emerald-700">{hoje?.presentes ?? '–'}</div><div className="text-xs text-emerald-800">presentes</div></div>
              <div className="flex-1 rounded-xl bg-slate-50 p-3 text-center"><div className="text-2xl font-bold text-slate-700">{hoje?.sairam ?? '–'}</div><div className="text-xs text-slate-600">já saíram</div></div>
              {(hoje?.visitantes ?? 0) > 0 && <div className="flex-1 rounded-xl bg-blue-50 p-3 text-center"><div className="text-2xl font-bold text-blue-700">{hoje!.visitantes}</div><div className="text-xs text-blue-800">visitantes</div></div>}
              {naFila > 0 && <div className="flex-1 rounded-xl bg-amber-50 p-3 text-center"><div className="text-2xl font-bold text-amber-700">{naFila}</div><div className="text-xs text-amber-800">por enviar</div></div>}
            </div>
            {hoje && hoje.ultimos.length > 0 && (
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {hoje.ultimos.map((u, i) => (
                  <li key={i} className="flex items-center justify-between py-2">
                    <span className="truncate"><b className="text-slate-800">{u.nome}</b> <span className="text-slate-400">{u.empresa}</span></span>
                    <span className="shrink-0 tabular-nums text-slate-600">
                      <span className={u.atrasado ? 'font-semibold text-orange-600' : ''}>{u.entrada}</span>{u.saida ? ` – ${u.saida}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
