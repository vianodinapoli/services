'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import SignatureCanvas from 'react-signature-canvas';
import { fmt, type Operation } from '@/lib/laravel-types';
import { registarDescarga, listar } from '@/lib/offline';
import CartaNovaAviso from '@/components/CartaNovaAviso';
import MatriculaInput from '@/components/MatriculaInput';
import MotoristaInput from '@/components/MotoristaInput';
import ObservacoesCampo from '@/components/ObservacoesCampo';
import { nomesParecidos } from '@/lib/parecidas';

import { Icon } from '@/components/icons';
const input =
  'h-14 w-full rounded-lg border border-gray-300 bg-white px-4 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-red-200';
/** Limite por defeito de um atrelado normal, em toneladas (DischargeOperation::LIMITE_ATRELADO_T_PADRAO). */
const LIMITE_T_PADRAO = 28.8;
const fmtT = (t: number) => t.toLocaleString('pt-PT', { maximumFractionDigits: 2 });

const card = 'space-y-4 rounded-xl border border-[#e9ecef] bg-white p-5';

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</span>
      {children}
      {error && <span className="mt-1 block text-sm text-red-600">{error}</span>}
    </label>
  );
}

export default function NovaDescargaForm({ operation }: { operation: Operation }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const sig = useRef<SignatureCanvas>(null);
  const [qtys, setQtys] = useState<Record<number, string>>({});
  const [matricula, setMatricula] = useState('');
  const [motorista, setMotorista] = useState('');
  const [atrelado, setAtrelado] = useState<'' | 'normal' | 'link'>('');
  const [assinou, setAssinou] = useState(false);

  // A caixa da assinatura acompanha a largura do ecrã. Só se redimensiona quando a largura muda
  // (rodar o tablet), e mantém o que já foi assinado: abrir o teclado no Android muda só a altura
  // da janela e não pode apagar a assinatura.
  useEffect(() => {
    const ajustar = () => {
      const s = sig.current;
      if (!s) return;
      const c = s.getCanvas();
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      if (Math.round(c.offsetWidth * ratio) === c.width) return;
      const tracos = s.toData();
      s._resizeCanvas();
      if (tracos.length) s.fromData(tracos);
    };
    window.addEventListener('resize', ajustar);
    return () => window.removeEventListener('resize', ajustar);
  }, []);
  const [obsKey, setObsKey] = useState(0);
  const [guia, setGuia] = useState('');
  const [guiaEstado, setGuiaEstado] = useState<
    null | { existe: false } | { existe: true; camiao: { matricula: string; navio: string | null; data: string | null } | null }
  >(null);
  const [transportadora, setTransportadora] = useState('');
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const err = (k: string) => errors[k]?.[0];
  const hoje = new Date().toLocaleDateString('en-CA');

  // Peso estimado deste camião (sacos × kg do plano), comparado com o limite da operação,
  // definido na central: normal até esse peso, link acima. Só avisa, não bloqueia (como na central).
  const limiteT = operation.limite_atrelado_t || LIMITE_T_PADRAO;
  const estimadoT =
    operation.items.reduce((t, it) => {
      const q = parseFloat(String(qtys[it.id] ?? '').replace(',', '.')) || 0;
      return t + q * (it.unidade === 'tonelada' ? 1000 : it.peso_unitario_kg || 0);
    }, 0) / 1000;
  const avisoAtrelado =
    atrelado && estimadoT > 0
      ? atrelado === 'normal' && estimadoT > limiteT + 0.0005
        ? `${fmtT(estimadoT)} t é mais do que um atrelado normal (até ${fmtT(limiteT)} t). Confirme o tipo.`
        : atrelado === 'link' && estimadoT <= limiteT + 0.0005
          ? `${fmtT(estimadoT)} t não passa de ${fmtT(limiteT)} t. É mesmo um atrelado link?`
          : null
      : null;

  // Número da guia: pergunta ao servidor, enquanto se escreve, se já está registado
  useEffect(() => {
    setGuiaEstado(null);
    const n = guia.trim();
    if (n.length < 3) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/laravel/discharges/verificar-guia?numero=${encodeURIComponent(n)}`, {
        headers: { Accept: 'application/json' },
        signal: ctl.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => j && setGuiaEstado(j))
        .catch(() => {}); // sem rede: o servidor confirma ao enviar
    }, 350);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [guia]);

  // Transportadora: aceita se for igual a uma registada na operação (sem contar maiúsculas/espaços)
  const norm = (v: string) => v.trim().replace(/\s+/g, ' ').toLowerCase();
  const registadas = operation.transportadoras;
  const transpOk = registadas.some((t) => norm(t) === norm(transportadora));
  const transpNaoRegistada =
    registadas.length > 0 &&
    norm(transportadora) !== '' &&
    !transpOk &&
    !registadas.some((t) => norm(t).startsWith(norm(transportadora)));

  const sugestoesTransp = transpNaoRegistada ? nomesParecidos(transportadora, registadas) : [];

  function mudarTransportadora(v: string) {
    const igual = registadas.find((t) => norm(t) === norm(v));
    setTransportadora(igual ?? v.toUpperCase());
  }

  // Guarda esta página no tablet para abrir sem rede (a cópia vem do que foi carregado com rede)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.active?.postMessage({ tipo: 'cachear', urls: [location.pathname + location.search] }))
      .catch(() => {});
  }, []);

  function limparFormulario() {
    formRef.current?.reset();
    setQtys({});
    setMatricula('');
    setMotorista('');
    setAtrelado('');
    setGuia('');
    setTransportadora('');
    setObsKey((k) => k + 1);
    setErrors({});
    sig.current?.clear();
    setAssinou(false);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    if (!atrelado) {
      setErrors({ tipo_atrelado: ['Escolha o tipo de atrelado (normal ou link).'] });
      document.getElementById('campo-atrelado')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!sig.current || sig.current.isEmpty()) {
      setErrors({ assinatura: ['A assinatura do motorista é obrigatória.'] });
      return;
    }

    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErrors({});
    setAviso(null);

    try {
      const r = await registarDescarga(
        {
          operation_id: operation.id,
          data: f.get('data'),
          motorista: f.get('motorista'),
          matricula: f.get('matricula'),
          transportadora: f.get('transportadora'),
          numero_guia: f.get('numero_guia'),
          tipo_atrelado: atrelado,
          observacoes: String(f.get('observacoes') ?? '').trim() || null,
          matricula_atrelado_1: String(f.get('matricula_atrelado_1') ?? '').trim().toUpperCase() || null,
          matricula_atrelado_2:
            atrelado === 'link' ? String(f.get('matricula_atrelado_2') ?? '').trim().toUpperCase() || null : null,
          items: qtys,
          assinatura: sig.current.getCanvas().toDataURL('image/png'),
          // Hora do toque no tablet: o servidor deve usá-la em vez da hora de recepção
          carregado_em: new Date().toISOString(),
        },
        operation.id,
        `${f.get('matricula')} · ${f.get('motorista')}`,
      );

      if (r.r === 'ok') {
        const msg = encodeURIComponent('Camião registado como carregado. Aguarda a saída do porto.');
        router.push(`/operacoes/${operation.id}?ok=${msg}`);
        router.refresh();
        return;
      }

      if (r.r === 'rejeitado') {
        setErrors(r.erros ?? { geral: [r.msg ?? 'Dados inválidos.'] });
        return;
      }

      if (r.r === 'sessao') {
        router.push('/login'); // o registo fica guardado e é enviado depois de entrar
        return;
      }

      // offline: ficou guardado no tablet
      const n = await listar().then((l) => l.filter((i) => i.estado === 'pendente').length).catch(() => 1);
      setAviso(`Guardado no tablet (${n} por enviar). Será enviado quando o servidor voltar. Pode registar o próximo camião.`);
      limparFormulario();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErrors({ geral: ['Não foi possível registar. Verifique a ligação e tente de novo.'] });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="mx-auto max-w-3xl space-y-5 p-6 pb-28">
      {aviso && <p className="rounded-lg bg-amber-50 p-3 text-amber-800">{aviso}</p>}
      {err('geral') && <p className="rounded-lg bg-red-50 p-3 text-red-700">{err('geral')}</p>}

      <section className={card}>
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-gray-500">Carregamento</h2>
        <Field label="Data">
          <input type="date" name="data" defaultValue={hoje} required className={input} suppressHydrationWarning />
        </Field>
        <p className="text-sm text-gray-500">A hora de carregamento fica registada automaticamente no momento em que carrega em Registar.</p>
      </section>

      <section className={card}>
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-gray-500">Camião</h2>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Matrícula" error={err('matricula')}>
            <MatriculaInput
              operationId={operation.id}
              value={matricula}
              onChange={(v) => setMatricula(v.toUpperCase())}
              onPick={(s) => {
                setMatricula(s.matricula.toUpperCase());
                setMotorista(s.nome_completo.toUpperCase());
              }}
              className={input}
            />
          </Field>
          <Field label="Número da guia" error={err('numero_guia')}>
            <input
              name="numero_guia"
              required
              value={guia}
              onChange={(e) => setGuia(e.target.value.toUpperCase())}
              autoCapitalize="characters"
              inputMode="numeric"
              autoComplete="off"
              className={`${input} ${guiaEstado?.existe ? 'border-red-500 ring-2 ring-red-200' : guiaEstado ? 'border-green-500' : ''}`}
            />
            {guiaEstado?.existe && (
              <span className="mt-1 block rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                Guia {guia.trim()} já registada
                {guiaEstado.camiao &&
                  ` — ${guiaEstado.camiao.matricula}${guiaEstado.camiao.navio ? ` · ${guiaEstado.camiao.navio}` : ''}${guiaEstado.camiao.data ? ` · ${guiaEstado.camiao.data}` : ''}`}
              </span>
            )}
            {guiaEstado && !guiaEstado.existe && (
              <span className="mt-1 block text-sm font-semibold text-green-700"><Icon name="check" className="mr-1 inline h-4 w-4 align-[-3px]" />Guia livre</span>
            )}
          </Field>
        </div>

        <CartaNovaAviso operationId={operation.id} matricula={matricula} />

        <Field label="Motorista" error={err('motorista')}>
          <MotoristaInput value={motorista} onChange={setMotorista} className={input} />
        </Field>

        <Field label="Transportadora" error={err('transportadora')}>
          <input
            name="transportadora"
            list="transportadoras"
            required
            autoComplete="off"
            autoCapitalize="characters"
            value={transportadora}
            onChange={(e) => mudarTransportadora(e.target.value)}
            className={`${input} ${transpNaoRegistada ? 'border-red-500 ring-2 ring-red-200' : transpOk ? 'border-green-500' : ''}`}
          />
          {transpNaoRegistada && (
            <span className="mt-1 block rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
              Transportadora não registada - Contactar a central.
              {sugestoesTransp.length > 0 && (
                <span className="mt-2 block font-normal text-slate-700">
                  Queria dizer:
                  <span className="mt-1 flex flex-wrap gap-2">
                    {sugestoesTransp.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setTransportadora(t);
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 active:bg-slate-100"
                      >
                        {t}
                      </button>
                    ))}
                  </span>
                </span>
              )}
            </span>
          )}
          {transpOk && <span className="mt-1 block text-sm font-semibold text-green-700"><Icon name="check" className="mr-1 inline h-4 w-4 align-[-3px]" />{transportadora}</span>}
        </Field>
        <datalist id="transportadoras">
          {operation.transportadoras.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <div id="campo-atrelado">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Tipo de atrelado</span>
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Tipo de atrelado">
            {([
              ['normal', 'Normal', `até ${fmtT(limiteT)} t`],
              ['link', 'Link', `mais de ${fmtT(limiteT)} t`],
            ] as const).map(([v, rotulo, sub]) => {
              const ativo = atrelado === v;
              return (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  onClick={() => {
                    setAtrelado(v);
                    setErrors(({ tipo_atrelado: _, ...resto }) => resto);
                  }}
                  className={`relative flex h-16 flex-col items-center justify-center rounded-xl border-2 text-base font-bold transition active:scale-[0.98] ${
                    v === 'link'
                      ? ativo
                        ? 'border-accent bg-accent text-white shadow-md shadow-red-900/20'
                        : 'border-red-300 bg-red-50 text-accent'
                      : ativo
                        ? 'border-blue-700 bg-blue-700 text-white shadow-md shadow-blue-900/20'
                        : 'border-blue-300 bg-blue-50 text-blue-800'
                  } ${atrelado && !ativo ? 'opacity-60' : ''}`}
                >
                  {ativo && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="absolute right-3 top-3 h-5 w-5" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                  {rotulo}
                  <span className={`text-xs font-medium ${ativo ? 'text-white/85' : v === 'link' ? 'text-red-700/80' : 'text-blue-700/80'}`}>{sub}</span>
                </button>
              );
            })}
          </div>
          {err('tipo_atrelado') && <span className="mt-1 block text-sm text-red-600">{err('tipo_atrelado')}</span>}
          {avisoAtrelado && (
            <p className="mt-2 rounded-lg bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700">{avisoAtrelado}</p>
          )}
        </div>

        {atrelado && (
          <div className={`grid gap-4 ${atrelado === 'link' ? 'grid-cols-2' : ''}`}>
            <Field
              label={atrelado === 'link' ? 'Matrícula do 1.º atrelado' : 'Matrícula do atrelado'}
              error={err('matricula_atrelado_1')}
            >
              <input
                name="matricula_atrelado_1"
                maxLength={20}
                autoCapitalize="characters"
                placeholder="Opcional"
                className={`${input} uppercase`}
              />
            </Field>
            {atrelado === 'link' && (
              <Field label="Matrícula do 2.º atrelado" error={err('matricula_atrelado_2')}>
                <input
                  name="matricula_atrelado_2"
                  maxLength={20}
                  autoCapitalize="characters"
                  placeholder="Opcional"
                  className={`${input} uppercase`}
                />
              </Field>
            )}
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-gray-500">Quantidades</h2>
        {operation.items.map((it) => (
          <div key={it.id}>
            <label className="flex items-center justify-between gap-4">
              <span className="text-slate-800">
                <span className="font-semibold">{it.nome}</span>
                <span className={`block text-xs ${it.saldo < 0 ? 'font-semibold text-violet-700' : 'text-gray-500'}`}>
                  {it.saldo < 0 ? `Já acima do plano: +${fmt(-it.saldo)}` : `Saldo: ${fmt(it.saldo)}`} {it.unidade_label}
                </span>
              </span>
              <input
                inputMode="decimal"
                value={qtys[it.id] ?? ''}
                onChange={(e) => setQtys({ ...qtys, [it.id]: e.target.value })}
                className={`${input} !w-40 text-right`}
              />
            </label>
            {(() => {
              const q = parseFloat(String(qtys[it.id] ?? '').replace(',', '.')) || 0;
              const mais = q - Math.max(it.saldo, 0);
              return q > 0 && mais > 0.0005 ? (
                <p className="mt-1 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700">
                  Acima do plano: +{fmt(mais)} {it.unidade_label} de carga a mais. O registo continua normalmente.
                </p>
              ) : null;
            })()}
            {err(`items.${it.id}`) && <p className="mt-1 text-sm text-red-600">{err(`items.${it.id}`)}</p>}
          </div>
        ))}
        {err('items') && <p className="text-sm text-red-600">{err('items')}</p>}
      </section>

      <section className={card}>
        <ObservacoesCampo key={obsKey} erro={err('observacoes')} />
      </section>

      <section className={card}>
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-gray-500">Assinatura do motorista</h2>
        <div
          className={`relative select-none overflow-hidden overscroll-contain rounded-xl border-2 border-dashed bg-slate-50 ${
            err('assinatura') ? 'border-red-400' : 'border-slate-300'
          }`}
        >
          {/* Sem width/height: a biblioteca ajusta o desenho à largura da caixa e à densidade do ecrã */}
          <SignatureCanvas
            ref={sig}
            clearOnResize={false}
            // Afinado para o dedo: regista todos os pontos (curvas suaves), traço fino como uma caneta,
            // e a espessura varia pouco com a velocidade, para não falhar nas curvas rápidas.
            throttle={0}
            minDistance={2}
            minWidth={0.8}
            maxWidth={2}
            dotSize={1.6}
            velocityFilterWeight={0.5}
            penColor="#0f172a"
            onBegin={() => {
              setAssinou(true);
              setErrors(({ assinatura: _, ...resto }) => resto);
            }}
            canvasProps={{
              // Sem deslocar a página, sem lupa nem menu de copiar ao segurar o dedo (iPad)
              style: {
                display: 'block',
                width: '100%',
                height: 260,
                touchAction: 'none',
                userSelect: 'none',
                WebkitUserSelect: 'none',
                WebkitTouchCallout: 'none',
              },
              'aria-label': 'Caixa para a assinatura do motorista',
            }}
          />
          <div className="pointer-events-none absolute inset-x-6 bottom-12 border-b border-slate-300" />
          {!assinou && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-slate-400">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              <span className="text-base font-medium">Assinatura</span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            sig.current?.clear();
            setAssinou(false);
          }}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 active:bg-gray-50"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          Limpar assinatura
        </button>
        {err('assinatura') && <p className="text-sm text-red-600">{err('assinatura')}</p>}
      </section>

      <button disabled={busy} className="h-16 w-full rounded-xl bg-accent text-lg font-semibold text-white shadow-sm disabled:opacity-50">
        {busy ? 'A registar...' : 'Registar camião'}
      </button>
    </form>
  );
}