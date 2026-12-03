export interface Tanque {
  id: number;
  nome: string;
  owner?: string | null;
  stock_atual: number;
  capacidade: number;
  percentagem: number;
}

export type TipoEquipamento = 'camiao' | 'viatura' | 'maquina';
export type LeituraSaida = 'km' | 'horimetro' | 'nenhuma';

export interface Equipamento {
  chave: string;
  matricula: string;
  tipo: TipoEquipamento | null;
  /** Do último abastecimento. */
  empresa: string | null;
  motorista: string | null;
  destino?: string | null;
  /** Últimas leituras registadas. */
  km: number | null;
  horimetro: number | null;
}

export type TipoMovimento = 'SAÍDA' | 'ENTRADA';

export interface MovimentoCombustivel {
  id: number;
  tipo: TipoMovimento;
  date: string;
  ident: string | null;
  company: string | null;
  quantity: number | string;
  driver: string | null;
  operator: string | null;
  start_counter: number | string | null;
  end_counter: number | string | null;
  km?: number | string | null;
  horimetro?: number | string | null;
  destino?: string | null;
  notes?: string | null;
  tanque: string | null;
  created_at: string | null;
}

export interface ResumoCombustivel {
  saidas: number;
  entradas: number;
  registos: number;
}

export interface FuelIndexResponse {
  tanques: Tanque[];
  movimentos: MovimentoCombustivel[];
  resumo: ResumoCombustivel;
  empresas: string[];
  /** Só nas versões do servidor com médias. */
  equipamentos?: Equipamento[];
  destinos?: string[];
}

export interface FuelFiltros {
  data?: string;
  tipo?: 'todos' | 'saidas' | 'entradas';
  tank_id?: number | '';
  company?: string;
  q?: string;
}

export interface StoreSaidaPayload {
  tank_id: number;
  date: string;
  plate: string;
  start_counter: number;
  end_counter: number;
  company?: string;
  driver?: string;
  tipo?: TipoEquipamento;
  leitura_tipo: LeituraSaida;
  leitura?: number;
  sem_leitura?: string;
  destino?: string;
  /** O mesmo que leitura, para um servidor ainda sem médias. */
  km?: number;
  notes?: string;
  /** Quem é avisado no telemóvel. */
  avisar?: number[];
}

export interface StoreEntradaPayload {
  tank_id: number;
  date: string;
  quantity: number;
  supplier?: string;
}

export interface FuelMutateResponse {
  success: boolean;
  message: string;
  tanques: Tanque[];
}
