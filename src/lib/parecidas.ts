/** Sugestões de nomes parecidos (ex.: transportadoras), sem depender de maiúsculas, espaços ou pontuação. */

const compacto = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const palavras = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length >= 3);

function levenshtein(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let anterior = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const guardado = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
      anterior = guardado;
    }
  }
  return d[b.length];
}

/** Semelhança de 0 a 1 entre o que se escreveu e um nome da lista. */
function semelhanca(escrito: string, nome: string): number {
  const a = compacto(escrito);
  const b = compacto(nome);
  if (!a || !b) return 0;
  if (a === b) return 1;

  // Ex.: «porto cargas» ↔ «PORTOCARGAS», «coelho» ↔ «TRANS COELHO»
  let s = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
  if (a.length >= 3 && (b.includes(a) || a.includes(b))) s = Math.max(s, 0.8);

  // Ex.: «J,mateus» ↔ «JOAO MATEUS» (uma palavra igual ou quase igual)
  const pb = palavras(nome);
  for (const p of palavras(escrito)) {
    for (const q of pb) {
      const sp = 1 - levenshtein(p, q) / Math.max(p.length, q.length);
      if (sp >= 0.75) s = Math.max(s, 0.55 + 0.3 * sp);
    }
  }
  return s;
}

/** Até `max` nomes da lista mais parecidos com o que se escreveu (só os razoavelmente parecidos). */
export function nomesParecidos(escrito: string, lista: string[], max = 3): string[] {
  return lista
    .map((nome) => ({ nome, s: semelhanca(escrito, nome) }))
    .filter((x) => x.s >= 0.5)
    .sort((x, y) => y.s - x.s)
    .slice(0, max)
    .map((x) => x.nome);
}
