import type { AtenderPedido, FiltrosPedidos, ListaPedidos, PedidoCombustivel } from '@/types/pedidos';

export const URL_PEDIDOS = '/api/laravel/fuel/pedidos';

export class ErroApi extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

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

export const meusPedidos = () => pedir<{ pedidos: PedidoCombustivel[]; locais: string[] }>(URL_PEDIDOS);
export const pedidosPendentes = () => pedir<{ pedidos: PedidoCombustivel[]; por_aprovar?: number }>(`${URL_PEDIDOS}/pendentes`);
export const aprovarPedido = (id: number) => pedir<{ message: string }>(`${URL_PEDIDOS}/${id}/aprovar`, {});
export const cancelarPedido = (id: number) => pedir<{ message: string }>(`${URL_PEDIDOS}/${id}/cancelar`, {});
export const atenderPedido = (id: number, d: AtenderPedido) => pedir<{ message: string }>(`${URL_PEDIDOS}/${id}/atender`, d);
export const recusarPedido = (id: number, motivo: string) => pedir<{ message: string }>(`${URL_PEDIDOS}/${id}/recusar`, { motivo });

/** Só os filtros preenchidos vão no endereço. */
export function parametrosLista(f: FiltrosPedidos): string {
  const p = new URLSearchParams();
  if (f.estado) p.set('estado', f.estado);
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.de) p.set('de', f.de);
  if (f.ate) p.set('ate', f.ate);
  if (f.meus) p.set('meus', '1');
  if (f.pagina > 1) p.set('page', String(f.pagina));
  return p.toString();
}
export const listaPedidos = (f: FiltrosPedidos) => pedir<ListaPedidos>(`${URL_PEDIDOS}/lista?${parametrosLista(f)}`);
