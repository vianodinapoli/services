export type Item = {
  id: number;
  nome: string;
  unidade: 'saco' | 'tonelada';
  unidade_label: string;
  peso_unitario_kg: number;
  plano: number;
  registado: number;
  saldo: number;
};

export type StatusCamiao = 'pending' | 'loaded' | 'in_transit' | 'weighing' | 'confirmed' | 'finished';

export type Tempos = {
  carregado_em: string | null;
  saiu_porto_em: string | null;
  chegou_balanca_em: string | null;
  saiu_descarga_em: string | null;
};

export type Discharge = {
  id: number;
  data: string;
  hora_saida_porto: string | null;
  motorista: string;
  matricula: string;
  transportadora: string;
  numero_guia: string;
  tipo_atrelado: 'normal' | 'link' | null;
  /** Tipo de carga (ex.: ALTA / BAIXA), mostrado por baixo do ícone do camião */
  tipo_carga?: string | null;
  matricula_atrelado_1?: string | null;
  matricula_atrelado_2?: string | null;
  status: StatusCamiao;
  total_sacos: number;
  peso_total_estimado: number;
  /** Lançado directamente na Central: sem saída do porto; ① registo, ③ e ④ da pesagem ficam nos tempos */
  lancado_central?: boolean;
} & Tempos;

export type Operation = {
  id: number;
  navio: string;
  empresa: string;
  bl: string | null;
  factura: string | null;
  data_chegada: string | null;
  status: string;
  /** Conferência no fim da descarga (marcada na central). */
  conferencia?: { estado: 'em_curso' | 'concluida'; em: string | null } | null;
  esperado_ton: number;
  /** Atrelado normal até este peso estimado (t); acima é link. Definido na central, por operação. */
  limite_atrelado_t?: number;
  recebido_ton: number;
  camioes_count: number;
  /** Camiões diferentes (matrículas sem repetir). */
  camioes_distintos?: number;
  pendentes_count: number;
  pendente_desde: number | null;
  transportadoras: string[];
  items: Item[];
  discharges?: Discharge[];
  locais?: { id: number; nome: string; tipo: 'armazem' | 'yard'; principal: boolean }[];
};

export const STATUS_LABEL: Record<StatusCamiao, string> = {
  pending: 'Pendente',
  loaded: 'Carregado',
  in_transit: 'Em trânsito',
  weighing: 'A pesar',
  confirmed: 'Confirmado',
  finished: 'Terminado',
};

export const STATUS_COLOR: Record<StatusCamiao, string> = {
  pending: 'bg-gray-100 text-gray-700',
  loaded: 'bg-violet-100 text-violet-700',
  in_transit: 'bg-[#e0f7fc] text-[#0aa2c0]',
  weighing: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-[#e6f4ec] text-[#198754]',
  finished: 'bg-slate-200 text-slate-700',
};

export const fmt = (n: number, dec = 3) => n.toLocaleString('pt-PT', { maximumFractionDigits: dec });

export type EtapaTempo = { em: string | null; por: string | null };

export type DischargeDetail = {
  id: number;
  operation_id: number;
  navio: string | null;
  status: StatusCamiao;
  data: string;
  numero_guia: string;
  hora_saida_porto: string | null;
  tempos: {
    carregado: EtapaTempo;
    saiu_porto: EtapaTempo;
    chegou_balanca: EtapaTempo;
    saiu_descarga: EtapaTempo;
  };
  registado_por: string | null;
  motorista: string;
  matricula: string;
  transportadora: string;
  transportadora_extra: boolean;
  tipo_atrelado: 'normal' | 'link' | null;
  matricula_atrelado_1?: string | null;
  matricula_atrelado_2?: string | null;
  atrelado_aviso: string | null;
  assinatura: { imagem: string; nome: string; em: string | null } | null;
  items: {
    id: number;
    nome: string;
    unidade: 'saco' | 'tonelada';
    unidade_label: string;
    quantidade: number;
    kg_unidade: number;
    peso_kg: number;
    quantidade_confirmada: number | null;
  }[];
  total_sacos: number;
  peso_total_estimado: number;
  balanca: {
    hora_chegada: string | null;
    peso_bruto: number | null;
    tara: number | null;
    peso_liquido: number | null;
    confirmado_por: string | null;
    divergencia: boolean;
  } | null;
};

export type DischargeList = {
  data: Discharge[];
  meta: { pagina: number; ultima: number; por_pagina: number; total: number; de: number | null; ate: number | null };
  contagens: {
    todos: number;
    por_confirmar: number;
    loaded: number;
    in_transit: number;
    weighing: number;
    confirmed: number;
    finished?: number;
  };
  transportadoras: string[];
};

export type RelatorioProduto = {
  nome: string;
  unidade?: string | null;
  unidade_label: string;
  quantidade: number;
  /** kg de cada saco (tonelada = 1000) */
  kg_unidade?: number | null;
  /** quantidade × kg_unidade */
  peso_kg?: number | null;
  id?: number;
  /** Quantidade do plano (BL) */
  plano?: number | null;
  /** Lançado no porto dentro do intervalo */
  porto?: number | null;
  /** Lançado no porto desde o início até ao fim do intervalo */
  porto_acumulado?: number | null;
  /** Plano − lançado até ao fim do intervalo */
  falta?: number | null;
  plano_ton?: number | null;
  porto_ton?: number | null;
  acumulado_ton?: number | null;
};

export type RelatorioConfirmados = {
  descarregados: string | number | null | undefined;
  camioes: number;
  sacos: number;
  toneladas: number;

  carregados?: number | null;
  em_transito?: number | null;
  a_pesar?: number | null;

  esperada_ton?: number | null;
  em_transito_ton?: number | null;

  atrasados?: number | null;
  divergencias?: number | null;

  // Tipo(s) de carga confirmados no intervalo, com a quantidade de cada um
  produtos?: RelatorioProduto[];
  /** Soma de quantidade × kg de cada produto, em toneladas */
  recebido_plano_ton?: number | null;
  /** Lançado no porto no intervalo, pelo plano (sacos × kg), em t */
  porto_ton?: number | null;
  /** Lançado no porto até ao fim do intervalo, em t */
  acumulado_ton?: number | null;
  /** Total do plano (BL), em t */
  plano_ton?: number | null;
};
/** Operação arquivada, como aparece nos cards (só consulta). */
export interface OperacaoArquivada {
  id: number;
  navio: string;
  empresa: string;
  bl: string | null;
  arquivada_em: string | null;
  primeiro: string | null;
  ultimo: string | null;
  camioes: number;
  esperado_ton: number;
  recebido_ton: number;
  pct: number;
  produtos: string[];
  conferida: boolean;
}

/** Resumo de uma operação arquivada: os mesmos números do relatório da central. */
export interface ResumoArquivada {
  id: number;
  navio: string;
  empresa: string;
  bl: string | null;
  factura: string | null;
  data_chegada: string | null;
  iniciada_em: string | null;
  iniciada_por: string | null;
  arquivada_em: string | null;
  arquivada_por: string | null;
  locais: string[];
  conferencia: { estado: 'em_curso' | 'concluida'; em: string | null } | null;
  observacoes: string | null;
  resumo: {
    esperado_ton: number;
    porto_ton: number;
    balanca_ton: number;
    falta_ton: number;
    lancado_pct: number;
    progresso: number;
    camioes: number;
    confirmados: number;
    por_confirmar: number;
    divergencias: number;
    atrasos_just: number;
    atrasos_sem: number;
    editados: number;
    central: number;
    tempo_medio: number | null;
    ciclo_medio: number | null;
    liquido_medio: number | null;
    dif_peso_kg: number;
    sacos: number;
    primeiro: string | null;
    ultimo: string | null;
  };
  produtos: {
    nome: string;
    unidade_label: string;
    plano: number;
    registado: number;
    confirmado: number;
    dif: number;
    plano_ton: number;
    porto_ton: number;
    confirmado_ton: number;
  }[];
  transportadoras: {
    nome: string;
    camioes: number;
    confirmados: number;
    sacos: number;
    porto_ton: number;
    balanca_ton: number;
    tempo_medio: number | null;
    divergencias: number;
  }[];
}
