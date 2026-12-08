/**
 * Permissões guardadas no cookie "user". Servem só para mostrar as páginas certas:
 * quem decide o acesso é sempre o Laravel.
 */
export const DESCARGAS = 'acesso discharges';
export const CONTENTORES = 'acesso contentores';
export const COMBUSTIVEL = 'acesso combustivel';
export const PEDIR = 'combustivel pedir';
export const LISTA = 'combustivel lista';
/** Gestor com a página atribuída, ou super-admin. Vem calculado do servidor. */
export const APROVAR = 'aprovar-combustivel';
export const INTERNOS = 'pedidos internos tablet';
/** Quem trata os pedidos internos na central: abre-os a partir dos avisos. */
export const CENTRAL_PEDIDOS = 'acesso pedidos';
/** Ler os cartões de acesso (presenças) no tablet. */
export const PRESENCAS = 'presencas tablet';

/** null = sessão antiga, sem permissões no cookie: mostra tudo, como antes. */
export function lerPermissoes(raw?: string): string[] | null {
  if (!raw) return null;
  for (const ler of [() => raw, () => decodeURIComponent(raw)]) {
    try {
      const u = JSON.parse(ler());
      if (!Array.isArray(u.permissions)) return null;
      const p: string[] = u.permissions.map(String);
      if (u.paginas) return u.aprova_combustivel ? [...p, APROVAR] : p;
      // Servidor ainda sem permissões por página: o que mostrava antes
      return [...p, PEDIR, ...(p.includes(COMBUSTIVEL) ? [LISTA] : []), ...(p.includes(DESCARGAS) ? [CONTENTORES] : [])];
    } catch { /* tenta a forma seguinte */ }
  }
  return null;
}

/** Basta ter uma delas. */
export const pode = (permissoes: string[] | null, ...quais: string[]) => permissoes === null || quais.some((p) => permissoes.includes(p));

const PAGINAS: { caminho: string; quais: string[]; exacto?: boolean }[] = [
  { caminho: '/operacoes', quais: [DESCARGAS] },
  { caminho: '/operations', quais: [DESCARGAS] },
  { caminho: '/discharges', quais: [DESCARGAS] },
  { caminho: '/contentores', quais: [CONTENTORES] },
  { caminho: '/combustivel', quais: [COMBUSTIVEL] },
  { caminho: '/pedidos/lista', quais: [PEDIR, LISTA, APROVAR] },
  { caminho: '/pedidos', quais: [PEDIR] },
  { caminho: '/pedidos-internos', quais: [INTERNOS], exacto: true },
  { caminho: '/pedidos-internos/novo', quais: [INTERNOS] },
  { caminho: '/pedidos-internos/pendentes', quais: [CENTRAL_PEDIDOS] },
  { caminho: '/pedidos-internos', quais: [INTERNOS, CENTRAL_PEDIDOS] },
  { caminho: '/presencas', quais: [PRESENCAS] },
];

export function podeAbrir(permissoes: string[] | null, caminho: string): boolean {
  const p = PAGINAS.find((x) => caminho === x.caminho || (!x.exacto && caminho.startsWith(x.caminho + '/')));
  return !p || pode(permissoes, ...p.quais);
}

/** Primeira página de cada um: a que pode mesmo abrir. */
export function paginaInicial(permissoes: string[] | null): string {
  if (pode(permissoes, DESCARGAS)) return '/operacoes';
  if (pode(permissoes, COMBUSTIVEL)) return '/combustivel';
  if (pode(permissoes, APROVAR)) return '/pedidos/lista?estado=pendente';
  if (pode(permissoes, PEDIR)) return '/pedidos';
  if (pode(permissoes, LISTA)) return '/pedidos/lista';
  if (pode(permissoes, INTERNOS)) return '/pedidos-internos';
  if (pode(permissoes, PRESENCAS)) return '/presencas';
  return '/sem-acesso';
}
