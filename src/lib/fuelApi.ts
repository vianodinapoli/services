import type {
  FuelFiltros,
  FuelIndexResponse,
  FuelMutateResponse,
  StoreEntradaPayload,
  StoreSaidaPayload,
} from '@/types/fuel';

const BASE = '/api/laravel/fuel';

function buildHeaders(token?: string): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

async function parseResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Erros de validação do Laravel (422): mostrar todas as mensagens dos campos,
    // em vez do "(and N more errors)" genérico de data.message.
    const errosCampos = data?.errors ? Object.values(data.errors).flat().join(' ') : '';
    const msg = errosCampos || data?.message || `Erro HTTP ${res.status}`;
    throw new Error(String(msg));
  }
  return data as T;
}

export async function fetchFuel(filtros: FuelFiltros = {}, token?: string): Promise<FuelIndexResponse> {
  const params = new URLSearchParams();
  if (filtros.data) params.set('data', filtros.data);
  if (filtros.tipo) params.set('tipo', filtros.tipo);
  if (filtros.tank_id !== undefined && filtros.tank_id !== '') {
    params.set('tank_id', String(filtros.tank_id));
  }
  if (filtros.company) params.set('company', filtros.company);
  if (filtros.q && filtros.q.trim() !== '') params.set('q', filtros.q.trim());

  const qs = params.toString();
  const res = await fetch(`${BASE}${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: buildHeaders(token),
    credentials: 'include',
    cache: 'no-store',
  });

  return parseResponse<FuelIndexResponse>(res);
}

export async function postSaida(payload: StoreSaidaPayload, token?: string): Promise<FuelMutateResponse> {
  const res = await fetch(`${BASE}/saidas`, {
    method: 'POST',
    headers: buildHeaders(token),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return parseResponse<FuelMutateResponse>(res);
}

/** Quem se pode escolher para avisar de um abastecimento. */
export async function pessoasAvisarAbastecimento(): Promise<{ pessoas: { id: number; name: string }[] }> {
  const res = await fetch(`${BASE}/pessoas`, { headers: buildHeaders(), credentials: 'include', cache: 'no-store' });
  return parseResponse(res);
}

export async function postEntrada(payload: StoreEntradaPayload, token?: string): Promise<FuelMutateResponse> {
  const res = await fetch(`${BASE}/entradas`, {
    method: 'POST',
    headers: buildHeaders(token),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return parseResponse<FuelMutateResponse>(res);
}