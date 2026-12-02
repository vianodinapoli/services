import { ErroApi } from '@/lib/pedidosApi';
import type { PassoInterno, PedidoInterno } from '@/types/internos';

export const URL_INTERNOS = '/api/laravel/pedidos-internos';

async function pedir<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      credentials: 'include',
      cache: 'no-store',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ErroApi('Sem ligação ao servidor. Verifique a rede e tente novamente.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const campos = data?.errors ? Object.values(data.errors).flat().join(' ') : '';
    throw new ErroApi(String(campos || data?.message || `Erro HTTP ${res.status}`), res.status);
  }
  return data as T;
}

export const meusInternos = () => pedir<{ pedidos: PedidoInterno[]; destinos: string[] }>(URL_INTERNOS);
export const verInterno = (id: number) => pedir<PedidoInterno>(`${URL_INTERNOS}/${id}`);
export const escreverInterno = (id: number, texto: string, avisar: number[] = []) => pedir<{ linha: PassoInterno[] }>(`${URL_INTERNOS}/${id}/mensagens`, { texto, avisar });
export interface PendenteInterno {
  id: number;
  pedido_por: string | null;
  urgencia: string;
  dias: number;
  criado_em: string | null;
  artigos: string[];
  justificacao: { texto: string; quem: string | null; em: string | null } | null;
}
export const pendentesInternos = () => pedir<{ pedidos: PendenteInterno[] }>(`${URL_INTERNOS}/pendentes`);
export type GrupoInterno = 'pendentes' | 'andamento' | 'recusados' | 'resolvidos' | 'todos';
export const GRUPOS_INTERNOS: { id: GrupoInterno; label: string }[] = [
  { id: 'pendentes', label: 'Pendentes' },
  { id: 'andamento', label: 'Em andamento' },
  { id: 'recusados', label: 'Recusados' },
  { id: 'resolvidos', label: 'Resolvidos' },
  { id: 'todos', label: 'Todos' },
];
export const todosInternos = (grupo: GrupoInterno) =>
  pedir<{ grupo: GrupoInterno; contagens: Record<GrupoInterno, number>; pedidos: PedidoInterno[] }>(`${URL_INTERNOS}/todos?grupo=${grupo}`);
export const justificarInterno =(id: number, texto: string) => pedir<{ message: string }>(`${URL_INTERNOS}/${id}/justificar`, { texto });
export const pessoasParaAvisar = () => pedir<{ pessoas: { id: number; name: string }[] }>(`${URL_INTERNOS}/pessoas`);

export const ESTADOS_INTERNOS: Record<string, string> = {
  Pendente: 'bg-amber-100 text-amber-800',
  'Em processo': 'bg-blue-100 text-blue-800',
  Aprovado: 'bg-emerald-100 text-emerald-800',
  Rejeitado: 'bg-red-100 text-red-700',
  Finalizado: 'bg-gray-200 text-gray-700',
};
export const URGENCIAS: Record<string, string> = { Normal: 'text-gray-600', Alta: 'text-amber-700', Crítica: 'text-red-700' };
