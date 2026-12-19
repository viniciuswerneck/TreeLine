// Repos em que o usuário deixou "signoff" ligado (projetos que exigem DCO).
const KEY = 'treeline-signoff'

function list(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export const signoffOf = (repo: string): boolean => list().includes(repo)

export function saveSignoff(repo: string, on: boolean): void {
  const rest = list().filter((r) => r !== repo)
  try {
    localStorage.setItem(KEY, JSON.stringify(on ? [...rest, repo] : rest))
  } catch {
    /* sem localStorage: vale só nesta sessão */
  }
}
