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

const PAGINAS: { caminho: string; quais: string[] }[] = [
  { caminho: '/operacoes', quais: [DESCARGAS] },
  { caminho: '/operations', quais: [DESCARGAS] },
  { caminho: '/discharges', quais: [DESCARGAS] },
  { caminho: '/contentores', quais: [CONTENTORES] },
  { caminho: '/combustivel', quais: [COMBUSTIVEL] },
  { caminho: '/pedidos/lista', quais: [PEDIR, LISTA, APROVAR] },
  { caminho: '/pedidos', quais: [PEDIR] },
];

export function podeAbrir(permissoes: string[] | null, caminho: string): boolean {
  const p = PAGINAS.find((x) => caminho === x.caminho || caminho.startsWith(x.caminho + '/'));
  return !p || pode(permissoes, ...p.quais);
}

/** Primeira página de cada um: a que pode mesmo abrir. */
export function paginaInicial(permissoes: string[] | null): string {
  if (pode(permissoes, DESCARGAS)) return '/operacoes';
  if (pode(permissoes, COMBUSTIVEL)) return '/combustivel';
  if (pode(permissoes, APROVAR)) return '/pedidos/lista?estado=pendente';
  if (pode(permissoes, PEDIR)) return '/pedidos';
  if (pode(permissoes, LISTA)) return '/pedidos/lista';
  return '/sem-acesso';
}
