export type EstadoInterno = 'Pendente' | 'Em processo' | 'Aprovado' | 'Rejeitado' | 'Finalizado';
export type Urgencia = 'Normal' | 'Alta' | 'Crítica';

export interface ArtigoInterno {
  id: number;
  nome: string;
  quantidade: number;
  destino: string;
  estado: 'purchased' | 'rejected' | null;
  estado_texto: string;
}

export interface PassoInterno {
  id: number;
  tipo: 'criado' | 'estado' | 'item' | 'editado' | 'mensagem' | 'justificacao';
  quem: string | null;
  eu: boolean;
  do_pedinte: boolean;
  texto: string | null;
  dados: { de?: string; para?: string; artigo?: string; avisados?: string[]; dias?: number } | null;
  em: string | null;
}

export interface PedidoInterno {
  id: number;
  estado: EstadoInterno;
  urgencia: Urgencia;
  fornecedor: string | null;
  descricao: string | null;
  pedido_por: string | null;
  criado_em: string | null;
  artigos: ArtigoInterno[];
  resumo: { total: number; comprados: number; recusados: number };
  ultima_mensagem: { quem: string | null; texto: string; em: string | null } | null;
  /** A central mudou ou escreveu algo que ainda não viu. */
  novo: boolean;
  linha?: PassoInterno[];
  meu?: boolean;
}
