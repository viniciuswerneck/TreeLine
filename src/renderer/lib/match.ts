// Busca tolerante da paleta de comandos (sem I/O, testável).

/** Busca por palavras em qualquer ordem, sem acento/caixa ("pull reb" acha "Pull com rebase"). */
export function paletteMatch(label: string, q: string): boolean {
  const norm = (x: string): string => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const l = norm(label)
  return norm(q).split(/\s+/).filter(Boolean).every((w) => l.includes(w))
}
