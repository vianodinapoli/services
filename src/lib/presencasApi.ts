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
  visitantes?: number;
  ultimos: { nome: string; empresa: string; entrada: string | null; saida: string | null; atrasado: boolean }[];
};

export type LeituraVisitante = {
  tipo: 'visitante';
  accao: 'livre' | 'em_uso' | 'saida' | 'atribuido';
  cartao: { codigo: string; token: string };
  visita: {
    id: number; nome: string; motivo: string; visitado: string | null; matricula: string | null;
    entrada: string; saida: string | null; duracao: string; avisos_enviados: number;
  } | null;
};

export type PessoaVisitada = { id: number; nome: string; detalhe: string | null; notificacoes: boolean };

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

export const lerCartao = (codigo: string, em?: string) => pedir<Leitura | LeituraVisitante>(`${URL_PRESENCAS}/scan`, { codigo, em });
export const presentesHoje = () => pedir<Hoje>(`${URL_PRESENCAS}/hoje`);
export const mudarViatura = (registoId: number, viaturaId: number) =>
  pedir<{ ok: boolean; matricula: string; outra_viatura: boolean }>(`${URL_PRESENCAS}/registos/${registoId}/viatura`, { viatura_id: viaturaId });
export const registarBafometro = (d: { pessoa_id: number; valor: number; observacoes?: string; testemunhas?: string[] }) =>
  pedir<{ ok: boolean; id: number; positivo: boolean }>(`${URL_PRESENCAS}/bafometro`, d);

export const pessoasParaVisita = () => pedir<PessoaVisitada[]>(`${URL_PRESENCAS}/visitas/pessoas`);
export const atribuirVisitante = (d: { cartao: string; nome: string; motivo: string; visitado_id?: number; matricula?: string; foto_viatura?: string }) =>
  pedir<LeituraVisitante>(`${URL_PRESENCAS}/visitas`, d);
export const darSaidaVisitante = (visitaId: number) => pedir<LeituraVisitante>(`${URL_PRESENCAS}/visitas/${visitaId}/saida`, {});

/** Foto da câmara → JPEG reduzido (cabe no envio e chega depressa). */
export function reduzirFoto(f: File, max = 1280): Promise<string> {
  return new Promise((ok, falha) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('Não foi possível ler a foto.')); };
    img.src = url;
  });
}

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
