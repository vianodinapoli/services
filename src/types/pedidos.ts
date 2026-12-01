export type LeituraTipo = 'km' | 'horimetro';
export type LocalTipo = 'empresa' | 'localizacao';
export type EstadoPedido = 'pendente' | 'atendido' | 'recusado' | 'cancelado';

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
}
