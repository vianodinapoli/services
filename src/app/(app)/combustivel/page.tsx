'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchFuel, pessoasAvisarAbastecimento, postEntrada, postSaida } from '@/lib/fuelApi';
import AvisarTambem from '@/components/AvisarTambem';
import ModalPedidos from '@/components/ModalPedidos';
import Notificacoes from '@/components/Notificacoes';
import { pedidosPendentes } from '@/lib/pedidosApi';
import type { PedidoCombustivel } from '@/types/pedidos';
import { acharEquipamento, leituraDoTipo, TIPOS_EQUIPAMENTO } from '@/lib/equipamentos';
import type { Equipamento, FuelFiltros, LeituraSaida, MovimentoCombustivel, ResumoCombustivel, Tanque, TipoEquipamento } from '@/types/fuel';

import { Icon } from '@/components/icons';
// Data local (não UTC): em Maputo (UTC+2), toISOString() devolveria o dia anterior entre 00:00 e 02:00.
function hojeISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function fmtNum(v: number | string | null | undefined, dec = 0): string {
  const n = Number(v ?? 0);
  if (Number.isNaN(n)) return '0';
  return n.toLocaleString('pt-PT', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
}

const inputCls =
  'w-full h-12 rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-base text-gray-900 placeholder:text-gray-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 focus:bg-white';
const labelCls = 'block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1.5';

export default function CombustivelPage() {
  const [token, setToken] = useState<string>('');
  const [tokenPronto, setTokenPronto] = useState<boolean>(false);
  const [filtros, setFiltros] = useState<FuelFiltros>({
    data: hojeISO(),
    tipo: 'todos',
    tank_id: '',
    company: '',
    q: '',
  });

  const [tanques, setTanques] = useState<Tanque[]>([]);
  const [movimentos, setMovimentos] = useState<MovimentoCombustivel[]>([]);
  const [resumo, setResumo] = useState<ResumoCombustivel>({ saidas: 0, entradas: 0, registos: 0 });
  const [empresas, setEmpresas] = useState<string[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Formulário de saída (abastecimento)
  const [tankSaida, setTankSaida] = useState<string>('');
  const [dataSaida, setDataSaida] = useState<string>(hojeISO());
  const [plate, setPlate] = useState<string>('');
  const [startCounter, setStartCounter] = useState<string>('');
  const [endCounter, setEndCounter] = useState<string>('');
  const [company, setCompany] = useState<string>('');
  const [driver, setDriver] = useState<string>('');
  const [equipamentos, setEquipamentos] = useState<Equipamento[]>([]);
  const [tipo, setTipo] = useState<TipoEquipamento | ''>('');
  const [leituraTipo, setLeituraTipo] = useState<LeituraSaida>('km');
  const [leitura, setLeitura] = useState<string>('');
  const [semLeitura, setSemLeitura] = useState<string>('');
  const [destino, setDestino] = useState<string>('');
  const [destinos, setDestinos] = useState<string[]>([]);
  const [notas, setNotas] = useState<string>('');
  const [avisar, setAvisar] = useState<number[]>([]);

  // Modal / formulário de entrada (atesto)
  const [modalAtesto, setModalAtesto] = useState<boolean>(false);
  const [tankEntrada, setTankEntrada] = useState<string>('');
  const [dataEntrada, setDataEntrada] = useState<string>(hojeISO());
  const [quantityEntrada, setQuantityEntrada] = useState<string>('');
  const [supplierEntrada, setSupplierEntrada] = useState<string>('');

  useEffect(() => {
    const saved =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('token') || window.localStorage.getItem('auth_token') || ''
        : '';
    if (saved) setToken(saved);
    setTokenPronto(true);
  }, []);

  const carregar = useCallback(async (f: FuelFiltros, authToken?: string) => {
    setLoading(true);
    setErro(null);
    try {
      const res = await fetchFuel(f, authToken);
      setTanques(res.tanques || []);
      setMovimentos(res.movimentos || []);
      setResumo(res.resumo || { saidas: 0, entradas: 0, registos: 0 });
      setEmpresas(res.empresas || []);
      setEquipamentos(res.equipamentos || []);
      setDestinos(res.destinos || []);
      if (res.tanques?.length) {
        // Saída: só pré-seleciona um tanque que tenha stock; se todos estiverem a 0, fica por indicar.
        setTankSaida((prev) => prev || String(res.tanques.find((t) => Number(t.stock_atual) > 0)?.id ?? ''));
        setTankEntrada((prev) => prev || String(res.tanques[0].id));
      }
    } catch (e: unknown) {
      setErro(e instanceof Error ? e.message : 'Erro ao carregar dados de combustível.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!tokenPronto) return;
    carregar(filtros, token || undefined);
  }, [carregar, filtros, token, tokenPronto]);

  // Pedidos por atender: contador no botão, actualizado a cada 10 s
  const [pedidos, setPedidos] = useState<PedidoCombustivel[]>([]);
  const [porAprovar, setPorAprovar] = useState<number>(0);
  const [verPedidos, setVerPedidos] = useState<boolean>(false);

  const carregarPedidos = useCallback(async () => {
    try {
      const r = await pedidosPendentes();
      setPedidos(r.pedidos);
      setPorAprovar(r.por_aprovar ?? 0);
    } catch {
      /* sem rede: fica o último valor conhecido */
    }
  }, []);

  useEffect(() => {
    carregarPedidos();
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') carregarPedidos();
    }, 10000);
    return () => clearInterval(t);
  }, [carregarPedidos]);

  // Aberta por uma notificação: mostra logo os pedidos
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('pedidos')) {
      setVerPedidos(true);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  // Esconde a mensagem de sucesso sozinha
  useEffect(() => {
    if (!sucesso) return;
    const t = setTimeout(() => setSucesso(null), Math.max(4000, sucesso.length * 75)); // tempo para ler a média
    return () => clearTimeout(t);
  }, [sucesso]);

  // Se o tanque escolhido para saída ficar a 0 L, a seleção é limpa e o operador tem de indicar outro tanque.
  const tanqueSaida = useMemo(() => tanques.find((t) => String(t.id) === tankSaida), [tanques, tankSaida]);
  const tanqueSaidaVazio = !!tanqueSaida && Number(tanqueSaida.stock_atual) <= 0;

  useEffect(() => {
    if (tanqueSaidaVazio && tanqueSaida) {
      setTankSaida('');
      setErro(`O tanque ${tanqueSaida.nome} está a 0 L. Indique outro tanque com stock para abastecer.`);
    }
  }, [tanqueSaidaVazio, tanqueSaida]);

  const totalLitros = useMemo(() => {
    const ini = parseFloat(startCounter);
    const fim = parseFloat(endCounter);
    if (Number.isNaN(ini) || Number.isNaN(fim)) return 0;
    return fim - ini;
  }, [startCounter, endCounter]);

  // Com a matrícula conhecida, já se sabe o tipo e a última leitura
  const equipamento = useMemo(() => acharEquipamento(equipamentos, plate), [equipamentos, plate]);
  const motoristas = useMemo(() => [...new Set(equipamentos.map((x) => x.motorista).filter((m): m is string => !!m))].sort(), [equipamentos]);
  const ultimaLeitura = equipamento && leituraTipo !== 'nenhuma' ? equipamento[leituraTipo] : null;
  const leituraMenor = ultimaLeitura !== null && leitura !== '' && Number(leitura) < ultimaLeitura;

  // O que foi preenchido pela matrícula, para não apagar o que se escreve à mão
  const auto = useRef<{ tipo: string; company: string; driver: string; destino: string }>({ tipo: '', company: '', driver: '', destino: '' });

  function mudarTipo(t: TipoEquipamento | '') {
    setTipo(t);
    setLeituraTipo((a) => (a === 'nenhuma' ? a : leituraDoTipo(t)));
  }

  function mudarMatricula(v: string) {
    setPlate(v);
    const e = acharEquipamento(equipamentos, v);
    const novo = { tipo: e?.tipo ?? '', company: e?.empresa ?? '', driver: e?.motorista ?? '', destino: e?.destino ?? '' } as const;
    const antes = auto.current;
    // Só preenche o que está vazio ou foi preenchido por aqui: o que a pessoa escreveu fica
    const pode = (valor: string, posto: string) => valor === '' || valor === posto;
    if (pode(tipo, antes.tipo)) mudarTipo(novo.tipo);
    if (pode(company, antes.company)) setCompany(novo.company);
    if (pode(driver, antes.driver)) setDriver(novo.driver);
    if (pode(destino, antes.destino)) setDestino(novo.destino);
    auto.current = novo;
  }

  async function handleSubmitSaida(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);

    const tId = Number(tankSaida);
    const ini = Number(startCounter);
    const fim = Number(endCounter);

    if (!tId) {
      setErro('Indique o tanque de onde está a abastecer.');
      return;
    }
    const tanqueEscolhido = tanques.find((t) => t.id === tId);
    if (!tanqueEscolhido || Number(tanqueEscolhido.stock_atual) <= 0) {
      setTankSaida('');
      setErro(`O tanque ${tanqueEscolhido?.nome ?? ''} está a 0 L. Indique outro tanque com stock para abastecer.`);
      return;
    }
    if (!plate.trim() || Number.isNaN(ini) || Number.isNaN(fim)) {
      setErro('Preencha a matrícula e os contadores inicial e final.');
      return;
    }
    if (fim <= ini) {
      setErro('O contador final tem de ser maior que o inicial.');
      return;
    }

    if (!tipo) {
      setErro('Diga se é camião, viatura ou máquina.');
      return;
    }
    const valor = leituraTipo === 'nenhuma' ? undefined : Number(leitura);
    if (leituraTipo === 'nenhuma' ? semLeitura.trim().length < 5 : leitura.trim() === '' || Number.isNaN(valor) || valor! < 0) {
      setErro(leituraTipo === 'nenhuma' ? 'Diga porque não há leitura (mínimo 5 letras).' : 'Indique a leitura: km ou horímetro.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await postSaida(
        {
          tank_id: tId,
          date: dataSaida || hojeISO(),
          plate: plate.trim().toUpperCase(),
          start_counter: ini,
          end_counter: fim,
          company: company.trim() || undefined,
          driver: driver.trim() || undefined,
          tipo,
          leitura_tipo: leituraTipo,
          leitura: valor,
          sem_leitura: leituraTipo === 'nenhuma' ? semLeitura.trim() : undefined,
          km: leituraTipo === 'km' ? Math.round(valor!) : undefined,
          destino: destino.trim() || undefined,
          notes: notas.trim() || undefined,
          avisar: avisar.length ? avisar : undefined,
        },
        token || undefined
      );
      setSucesso(res.message);
      setPlate('');
      setStartCounter('');
      setEndCounter('');
      setDriver('');
      setDestino('');
      auto.current = { tipo: '', company, driver: '', destino: '' }; // a empresa fica, mas a próxima matrícula pode mudá-la
      setTipo('');
      setLeituraTipo('km');
      setLeitura('');
      setSemLeitura('');
      setNotas('');
      setAvisar([]);
      await carregar(filtros, token || undefined);
    } catch (e: unknown) {
      setErro(e instanceof Error ? e.message : 'Erro ao registar abastecimento.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitEntrada(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);

    const tId = Number(tankEntrada);
    const qtd = Number(quantityEntrada);

    if (!tId || Number.isNaN(qtd) || qtd < 1) {
      setErro('Selecione o tanque e informe uma quantidade válida (mínimo 1L).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await postEntrada(
        {
          tank_id: tId,
          date: dataEntrada || hojeISO(),
          quantity: qtd,
          supplier: supplierEntrada.trim() || undefined,
        },
        token || undefined
      );
      setSucesso(res.message);
      setQuantityEntrada('');
      setSupplierEntrada('');
      setModalAtesto(false);
      await carregar(filtros, token || undefined);
    } catch (e: unknown) {
      setErro(e instanceof Error ? e.message : 'Erro ao registar atesto.');
    } finally {
      setSubmitting(false);
    }
  }

  const tipos: { valor: FuelFiltros['tipo']; rotulo: string }[] = [
    { valor: 'todos', rotulo: 'Todos' },
    { valor: 'saidas', rotulo: 'Saídas' },
    { valor: 'entradas', rotulo: 'Entradas' },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-3 p-3 md:p-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
            Gestão de Combustível
          </h1>
          <p className="text-xs text-gray-500 md:text-sm">
            Abastecimentos, atestos e stock dos tanques
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              Saídas {fmtNum(resumo.saidas)} L
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Entradas {fmtNum(resumo.entradas)} L
            </span>
          </div>
          <button
            type="button"
            onClick={() => carregar(filtros, token || undefined)}
            className="h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 shadow-xs active:scale-[0.98] hover:bg-gray-50"
          >
            Atualizar
          </button>
          <button
            type="button"
            data-grava
            onClick={() => setModalAtesto(true)}
            disabled={tanques.length === 0}
            className="h-11 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs active:scale-[0.98] hover:bg-emerald-700 disabled:opacity-50"
          >
            + Atestar Tanque
          </button>
          <button
            type="button"
            onClick={() => setVerPedidos(true)}
            className="relative h-11 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-xs active:scale-[0.98] hover:bg-blue-700"
          >
            Pedidos
            {pedidos.length > 0 && (
              <span
                aria-label={`${pedidos.length} por atender`}
                className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-red-600 px-1.5 text-xs font-bold"
              >
                {pedidos.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <Notificacoes para="quando um pedido for feito, aprovado, recusado ou atendido" />

      {/* Alertas */}
      {erro && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <span>{erro}</span>
          <button type="button" onClick={() => setErro(null)} className="shrink-0 font-semibold" aria-label="Fechar">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}
      {sucesso && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {sucesso}
        </div>
      )}

      {/* Tanques (compactos; toque para escolher a origem) */}
      {!loading && tanques.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-3 py-3 text-center">
          <p className="text-sm text-gray-600">
            Ainda não há tanques registados. Peça à central para criar o tanque e toque em Atualizar.
          </p>
        </div>
      ) : (
        <div className="-mx-3 flex snap-x gap-2 overflow-x-auto px-3 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 xl:grid-cols-4">
          {tanques.map((t) => {
            const pct = Math.max(0, Math.min(100, Number(t.percentagem || 0)));
            const baixo = pct < 20;
            const selecionado = String(t.id) === tankSaida;
            const vazio = Number(t.stock_atual) <= 0;
            return (
              <button
                type="button"
                key={t.id}
                onClick={() => setTankSaida(String(t.id))}
                disabled={vazio}
                title={vazio ? 'Tanque a 0 L: não é possível abastecer' : t.owner || undefined}
                className={`min-w-[140px] shrink-0 snap-start rounded-lg border bg-white px-2.5 py-1.5 text-left transition active:scale-[0.98] md:min-w-0 ${
                  vazio ? 'cursor-not-allowed opacity-50' : ''
                } ${
                  selecionado
                    ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    {t.nome}
                  </span>
                  <span className={`text-xs font-bold ${baixo ? 'text-red-600' : 'text-emerald-600'}`}>
                    {fmtNum(pct, 0)}%
                  </span>
                </div>
                <div className="text-xs font-semibold text-gray-900">
                  {fmtNum(t.stock_atual)}
                  <span className="font-normal text-gray-400"> / {fmtNum(t.capacidade)} L</span>
                </div>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${baixo ? 'bg-red-500' : 'bg-emerald-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Formulário (esquerda) + Movimentos (direita). */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Registar abastecimento */}
        <form
          onSubmit={handleSubmitSaida}
          className="space-y-3.5 self-start rounded-2xl border border-gray-200 bg-white p-4 shadow-xs lg:sticky lg:top-4 lg:col-span-5"
        >
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Registar abastecimento (saída)
          </h2>

          <div>
            <label className={labelCls}>Tanque de origem</label>
            <select value={tankSaida} onChange={(e) => setTankSaida(e.target.value)} className={inputCls}>
              <option value="">Selecione o tanque...</option>
              {tanques.map((t) => {
                const vazio = Number(t.stock_atual) <= 0;
                return (
                  <option key={t.id} value={t.id} disabled={vazio}>
                    {t.nome} ({fmtNum(t.stock_atual)} L){vazio ? ' - vazio' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Data</label>
              <input type="date" value={dataSaida} onChange={(e) => setDataSaida(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Matrícula</label>
              <input
                type="text"
                placeholder="ABC-123-MC"
                list="equipamentos-list"
                maxLength={50}
                autoComplete="off"
                value={plate}
                onChange={(e) => mudarMatricula(e.target.value)}
                className={`${inputCls} uppercase`}
              />
              <datalist id="equipamentos-list">
                {equipamentos.map((x) => (
                  <option key={x.chave} value={x.matricula} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Contador inicial</label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                value={startCounter}
                onChange={(e) => setStartCounter(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Contador final</label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                value={endCounter}
                onChange={(e) => setEndCounter(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Total a abastecer</span>
            <span className="text-2xl font-extrabold tabular-nums text-emerald-700">
              {totalLitros > 0 ? fmtNum(totalLitros) : '0'} <span className="text-base font-bold">L</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Empresa</label>
              <input
                type="text"
                list="empresas-list"
                placeholder="Selecione ou digite"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className={inputCls}
              />
              <datalist id="empresas-list">
                {empresas.map((emp) => (
                  <option key={emp} value={emp} />
                ))}
              </datalist>
            </div>
            <div>
              <label className={labelCls}>Motorista</label>
              <input
                type="text"
                placeholder="Nome"
                list="motoristas-list"
                maxLength={100}
                value={driver}
                onChange={(e) => setDriver(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <datalist id="motoristas-list">
            {motoristas.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          {equipamento && (
            <p className="text-xs text-gray-500" aria-live="polite">
              Matrícula conhecida: preenchemos com o último abastecimento. Confirme e altere o que for preciso.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="sd-tipo">Equipamento</label>
              <select id="sd-tipo" value={tipo} onChange={(e) => mudarTipo(e.target.value as TipoEquipamento | '')} className={inputCls}>
                <option value="">Escolha...</option>
                {TIPOS_EQUIPAMENTO.map((t) => (
                  <option key={t.valor} value={t.valor}>{t.rotulo}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="sd-leitura-tipo">Leitura</label>
              <select id="sd-leitura-tipo" value={leituraTipo} onChange={(e) => setLeituraTipo(e.target.value as LeituraSaida)} className={inputCls}>
                <option value="km">Km</option>
                <option value="horimetro">Horímetro</option>
                <option value="nenhuma">Sem leitura</option>
              </select>
            </div>
            <div className="col-span-2">
              {leituraTipo === 'nenhuma' ? (
                <>
                  <label className={labelCls} htmlFor="sd-porque">Porque não há leitura?</label>
                  <input id="sd-porque" type="text" maxLength={150} placeholder="Ex.: conta-km avariado" value={semLeitura}
                    onChange={(e) => setSemLeitura(e.target.value)} className={inputCls} />
                </>
              ) : (
                <>
                  <label className={labelCls} htmlFor="sd-leitura">{leituraTipo === 'km' ? 'Km actual' : 'Horímetro actual (horas)'}</label>
                  <input id="sd-leitura" type="number" inputMode="decimal" min="0" step={leituraTipo === 'km' ? '1' : '0.1'} value={leitura}
                    onChange={(e) => setLeitura(e.target.value)} className={inputCls} />
                  {ultimaLeitura !== null && (
                    <p className={`mt-1 text-xs ${leituraMenor ? 'text-red-600' : 'text-gray-500'}`} aria-live="polite">
                      Última leitura: {fmtNum(ultimaLeitura, leituraTipo === 'km' ? 0 : 1)} {leituraTipo === 'km' ? 'km' : 'h'}.
                      {leituraMenor && ' A que escreveu é menor: confirme, senão não conta para a média.'}
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="col-span-2">
              <label className={labelCls} htmlFor="sd-destino">Destino</label>
              <input id="sd-destino" type="text" list="destinos-list" maxLength={100} autoComplete="off" placeholder="Ex.: Tete" value={destino}
                onChange={(e) => setDestino(e.target.value)} className={inputCls} />
              <datalist id="destinos-list">
                {destinos.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <div className="col-span-2">
              <label className={labelCls}>Nota</label>
              <input
                type="text"
                maxLength={255}
                placeholder="Opcional"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="col-span-2">
              <AvisarTambem
                valor={avisar}
                onChange={setAvisar}
                carregar={pessoasAvisarAbastecimento}
                titulo="Notificar no telemóvel"
                nota="Escolha quem recebe o aviso deste abastecimento."
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || tanques.length === 0 || !tankSaida}
            className="h-12 w-full rounded-xl bg-emerald-600 text-base font-bold text-white shadow-xs active:scale-[0.99] hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting ? 'A guardar...' : 'Confirmar saída'}
          </button>
        </form>

        {/* Movimentos */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs lg:col-span-7">
          <div className="space-y-2.5 border-b border-gray-100 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                Movimentos{' '}
                <span className="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
                  {movimentos.length}
                </span>
              </h2>
              <div className="inline-flex rounded-xl bg-gray-100 p-1">
                {tipos.map((t) => (
                  <button
                    type="button"
                    key={t.valor}
                    onClick={() => setFiltros((p) => ({ ...p, tipo: t.valor }))}
                    className={`h-9 rounded-lg px-3.5 text-sm font-semibold transition ${
                      (filtros.tipo || 'todos') === t.valor
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {t.rotulo}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              <input
                type="date"
                value={filtros.data || ''}
                onChange={(e) => setFiltros((p) => ({ ...p, data: e.target.value }))}
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm"
              />
              <select
                value={filtros.tank_id ?? ''}
                onChange={(e) =>
                  setFiltros((p) => ({ ...p, tank_id: e.target.value ? Number(e.target.value) : '' }))
                }
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm"
              >
                <option value="">Todos os tanques</option>
                {tanques.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>
              <select
                value={filtros.company || ''}
                onChange={(e) => setFiltros((p) => ({ ...p, company: e.target.value }))}
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm"
              >
                <option value="">Todas as empresas</option>
                {empresas.map((emp) => (
                  <option key={emp} value={emp}>
                    {emp}
                  </option>
                ))}
              </select>
              <input
                type="search"
                placeholder="Pesquisar..."
                value={filtros.q || ''}
                onChange={(e) => setFiltros((p) => ({ ...p, q: e.target.value }))}
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm"
              />
            </div>
          </div>

          <div className="max-h-[55vh] overflow-auto lg:max-h-[calc(100vh-18rem)]">
            <table className="w-full whitespace-nowrap border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-gray-50 text-[11px] uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Tipo</th>
                  <th className="px-3 py-2.5 font-semibold">Tanque</th>
                  <th className="px-3 py-2.5 font-semibold">Matrícula / ID / KM</th>
                  <th className="px-3 py-2.5 font-semibold">Empresa</th>
                  <th className="px-3 py-2.5 font-semibold">Motorista</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Litros</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      A carregar movimentos...
                    </td>
                  </tr>
                ) : movimentos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      Sem movimentos para os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  movimentos.map((m, idx) => (
                    <tr key={`${m.tipo}-${m.id}-${idx}`} className="hover:bg-gray-50">
                      <td className="px-3 py-3">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            m.tipo === 'SAÍDA' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {m.tipo}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-gray-700">{m.tanque || '-'}</td>
                      <td className="px-3 py-3 font-semibold text-gray-900">
                        {m.ident || '-'}
                        {m.km != null && (
                          <span className="ml-2 text-[11px] font-normal text-gray-500">· {fmtNum(m.km)} km</span>
                        )}
                        {m.horimetro != null && (
                          <span className="ml-2 text-[11px] font-normal text-gray-500">· {fmtNum(m.horimetro, 1)} h</span>
                        )}
                        {m.notes && (
                          <div className="mt-0.5 max-w-[220px] whitespace-normal text-[11px] font-normal italic text-gray-500">
                            {m.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-gray-700">{m.company || '-'}</td>
                      <td className="px-3 py-3 text-gray-700">{m.driver || '-'}</td>
                      <td className="px-3 py-3 text-right font-bold tabular-nums text-gray-900">
                        {fmtNum(m.quantity)} L
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {verPedidos && (
        <ModalPedidos
          pedidos={pedidos}
          porAprovar={porAprovar}
          tanques={tanques}
          empresas={empresas}
          equipamentos={equipamentos}
          onFechar={() => setVerPedidos(false)}
          onTratado={(msg) => {
            setSucesso(msg);
            carregarPedidos();
            carregar(filtros, token || undefined);
          }}
        />
      )}

      {/* Modal Atestar Tanque */}
      {modalAtesto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
          <form
            onSubmit={handleSubmitEntrada}
            className="w-full max-w-md space-y-3.5 rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">Atestar tanque (entrada)</h3>
              <button
                type="button"
                onClick={() => setModalAtesto(false)}
                className="h-9 rounded-lg px-3 text-sm font-semibold text-gray-500 hover:bg-gray-100"
              >
                Fechar
              </button>
            </div>

            <div>
              <label className={labelCls}>Tanque</label>
              <select value={tankEntrada} onChange={(e) => setTankEntrada(e.target.value)} className={inputCls}>
                {tanques.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({fmtNum(t.stock_atual)} L)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Data</label>
                <input type="date" value={dataEntrada} onChange={(e) => setDataEntrada(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Quantidade (L)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="1"
                  value={quantityEntrada}
                  onChange={(e) => setQuantityEntrada(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Fornecedor</label>
              <input
                type="text"
                placeholder="Ex.: Petromoc, Galp..."
                value={supplierEntrada}
                onChange={(e) => setSupplierEntrada(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalAtesto(false)}
                className="h-12 flex-1 rounded-xl border border-gray-200 text-base font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-12 flex-1 rounded-xl bg-emerald-600 text-base font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? 'A guardar...' : 'Confirmar entrada'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}