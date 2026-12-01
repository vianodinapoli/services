import type { TipoEquipamento } from './fuel';

export type LeituraTipo = 'km' | 'horimetro';
export type LocalTipo = 'empresa' | 'localizacao';
export type EstadoPedido = 'pendente' | 'aprovado' | 'atendido' | 'recusado' | 'cancelado';

export interface PedidoCombustivel {
  id: number;
  matricula: string;
  leitura_tipo: LeituraTipo;
  leitura: number;
  leitura_texto: string;
  operador: string;
  referencia: string | null;
  quantidade: number;
  local: string;
  local_tipo: LocalTipo;
  estado: EstadoPedido;
  pedido_por: string | null;
  criado_em: string | null;
  aprovado_por?: string | null;
  aprovado_em?: string | null;
  tratado_por: string | null;
  tratado_em: string | null;
  motivo: string | null;
  litros_dados: number | null;
  /** Só na lista do operador da bomba. */
  ultimo_km?: number | null;
}

export interface NovoPedido {
  matricula: string;
  leitura_tipo: LeituraTipo;
  leitura: number;
  operador: string;
  referencia?: string;
  quantidade: number;
  local: string;
  local_tipo: LocalTipo;
}

export interface AtenderPedido {
  tank_id: number;
  start_counter: number;
  end_counter: number;
  company: string;
  notes?: string;
  motivo?: string;
  tipo?: TipoEquipamento;
  destino?: string;
}

export interface PassoPedido {
  acao: 'pedido' | 'reaberto' | Exclude<EstadoPedido, 'pendente'>;
  quem: string | null;
  em: string | null;
  litros?: number;
  tanque?: string;
  contadores?: string;
  empresa?: string;
  motivo?: string;
}

export interface FiltrosPedidos {
  estado: EstadoPedido | '';
  q: string;
  de: string;
  ate: string;
  meus: boolean;
  pagina: number;
}

export interface ListaPedidos {
  pedidos: (PedidoCombustivel & { passos: PassoPedido[]; meu: boolean })[];
  contagens: Partial<Record<EstadoPedido, number>>;
  total: number;
  pagina: number;
  paginas: number;
  /** false: só vê os seus pedidos. */
  todos: boolean;
  /** Ausentes num servidor ainda sem aprovação. */
  pode_aprovar?: boolean;
  pode_atender?: boolean;
  pode_pedir?: boolean;
}
