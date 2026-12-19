import type { IgnoreKind } from '../../shared/types'

/** Regras que fazem sentido oferecer para um caminho não rastreado. */
export function ignoreOptions(path: string): { kind: IgnoreKind; target: string }[] {
  const clean = path.replace(/\/+$/, '')
  const slash = clean.lastIndexOf('/')
  const name = clean.slice(slash + 1)
  const dot = name.lastIndexOf('.')
  const out: { kind: IgnoreKind; target: string }[] = [{ kind: 'file', target: name }]
  if (clean === path && dot > 0 && dot < name.length - 1) out.push({ kind: 'ext', target: `*${name.slice(dot)}` })
  if (slash > 0) out.push({ kind: 'folder', target: `${clean.slice(0, slash)}/` })
  return out
}
