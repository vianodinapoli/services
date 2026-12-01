/**
 * Permissões guardadas no cookie "user" ao entrar. Servem só para mostrar os menus certos:
 * quem decide o acesso é sempre o Laravel.
 */
export const DESCARGAS = 'acesso discharges';
export const COMBUSTIVEL = 'acesso combustivel';

/** null = sessão antiga, sem permissões no cookie: mostra tudo, como antes. */
export function lerPermissoes(raw?: string): string[] | null {
  if (!raw) return null;
  for (const ler of [() => raw, () => decodeURIComponent(raw)]) {
    try {
      const u = JSON.parse(ler());
      return Array.isArray(u.permissions) ? u.permissions.map(String) : null;
    } catch { /* tenta a forma seguinte */ }
  }
  return null;
}

export const pode = (permissoes: string[] | null, p: string) => permissoes === null || permissoes.includes(p);

/** Primeira página de cada um: a que pode mesmo abrir. */
export function paginaInicial(permissoes: string[] | null): string {
  if (pode(permissoes, DESCARGAS)) return '/operacoes';
  if (pode(permissoes, COMBUSTIVEL)) return '/combustivel';
  return '/pedidos';
}
