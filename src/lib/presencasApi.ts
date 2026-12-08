import { ErroApi } from '@/lib/pedidosApi';

export const URL_PRESENCAS = '/api/laravel/presencas';

export type Viatura = { id: number; matricula: string; empresa?: string | null; tipo?: string | null };

export type Leitura = {
  accao: 'entrada' | 'saida' | 'repetida';
  atrasado: boolean;
  pessoa: {
    id: number; nome: string; tipo: 'motorista' | 'trabalhador'; funcao: string | null; codigo: string;
    empresa: string; foto: string | null; viatura: { id: number; matricula: string } | null;
  };
  registo: {
    id: number; entrada: string | null; saida: string | null; atraso_min: number; meio_dia: boolean;
    hora_entrada: string; viatura_id: number | null; outra_viatura: boolean;
  };
  viaturas: Viatura[];
};

export type Hoje = {
  presentes: number;
  sairam: number;
  ultimos: { nome: string; empresa: string; entrada: string | null; saida: string | null; atrasado: boolean }[];
};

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
    throw new ErroApi('Sem rede.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const campos = data?.errors ? Object.values(data.errors).flat().join(' ') : '';
    throw new ErroApi(String(campos || data?.message || `Erro HTTP ${res.status}`), res.status);
  }
  return data as T;
}

export const lerCartao = (codigo: string, em?: string) => pedir<Leitura>(`${URL_PRESENCAS}/scan`, { codigo, em });
export const presentesHoje = () => pedir<Hoje>(`${URL_PRESENCAS}/hoje`);
export const mudarViatura = (registoId: number, viaturaId: number) =>
  pedir<{ ok: boolean; matricula: string; outra_viatura: boolean }>(`${URL_PRESENCAS}/registos/${registoId}/viatura`, { viatura_id: viaturaId });
export const registarBafometro = (d: { pessoa_id: number; valor: number; observacoes?: string; testemunhas?: string[] }) =>
  pedir<{ ok: boolean; id: number; positivo: boolean }>(`${URL_PRESENCAS}/bafometro`, d);

/* ── Leituras feitas sem rede: guardadas no tablet e enviadas quando a rede voltar ── */

const FILA = 'presencas-fila';
type NaFila = { codigo: string; em: string };

export function filaPresencas(): NaFila[] {
  try { return JSON.parse(localStorage.getItem(FILA) || '[]'); } catch { return []; }
}

export function guardarNaFila(codigo: string) {
  const f = filaPresencas();
  f.push({ codigo, em: new Date().toISOString() });
  localStorage.setItem(FILA, JSON.stringify(f));
}

/** Envia o que ficou guardado. Devolve quantas leituras foram enviadas. */
export async function enviarFila(): Promise<number> {
  const f = filaPresencas();
  if (!f.length) return 0;
  const falta: NaFila[] = [];
  let enviadas = 0;
  for (const l of f) {
    try {
      await lerCartao(l.codigo, l.em);
      enviadas++;
    } catch (e) {
      // Sem rede: tenta de novo mais tarde. Cartão inválido ou desactivado: deita fora.
      if (e instanceof ErroApi && e.status === 0) falta.push(l);
    }
  }
  localStorage.setItem(FILA, JSON.stringify(falta));
  return enviadas;
}
