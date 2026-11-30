// Checklist da primeira execução: tipos + parsers puros (main e renderer).

export interface SetupCheck {
  /** "2.53.0" ou '' se o git não rodou. */
  gitVersion: string
  /** git >= 2.40 (mínimo suportado, ver AGENTS.md). */
  gitOk: boolean
  /** user.name e user.email globais. */
  name: string
  email: string
  /** credential.helper efetivo (global + system), na ordem do git. */
  helpers: string[]
  /** `git-credential-libsecret` disponível (chaveiro do GNOME). */
  libsecretAvailable: boolean
  /** Algum arquivo do helper `store` (~/.git-credentials ou o `--file=`) tem
   * conteúdo: só o TAMANHO é checado, o conteúdo nunca é lido. Arquivo vazio
   * não conta (nada salvo, nada vazado). */
  plainCredentialsFile: boolean
  /** ssh-agent: com chaves carregadas, sem chaves, ou não encontrado. */
  sshAgent: 'keys' | 'empty' | 'none'
}

export const MIN_GIT: readonly [number, number] = [2, 40]

/** "git version 2.53.0" → "2.53.0" ('' se não reconhecer). */
export function parseGitVersion(out: string): string {
  return /git version (\d+\.\d+(?:\.\d+)?)/.exec(out)?.[1] ?? ''
}

export function gitVersionOk(v: string): boolean {
  const [maj = 0, min = 0] = v.split('.').map((n) => Number(n))
  return maj > MIN_GIT[0] || (maj === MIN_GIT[0] && min >= MIN_GIT[1])
}

/** `ssh-add -l`: exit 0 = chaves, 1 = agente sem chaves, 2/outro = sem agente. */
export function sshAgentState(exitCode: number | null): SetupCheck['sshAgent'] {
  return exitCode === 0 ? 'keys' : exitCode === 1 ? 'empty' : 'none'
}

/** Arquivos que o helper `store` usa: `--file=<path>` ou o padrão ~/.git-credentials. */
export function storeFiles(helpers: string[], home: string): string[] {
  const out = new Set<string>()
  for (const h of helpers) {
    if (!/^store(\s|$)/.test(h) && !/git-credential-store/.test(h)) continue
    const m = /--file[= ](\S+)/.exec(h)
    out.add(m ? (m[1] as string).replace(/^~(?=\/)/, home) : `${home}/.git-credentials`)
  }
  out.add(`${home}/.git-credentials`)
  return [...out]
}

/** Nomes curtos e sem repetição: "store --file=/x" → "store", "!…/gh auth git-credential" → "GitHub CLI (gh)". */
export function describeHelpers(helpers: string[]): string[] {
  const name = (h: string): string => {
    if (/gh auth git-credential/.test(h)) return 'GitHub CLI (gh)'
    if (/git-credential-manager|manager(-core)?\b/.test(h)) return 'Git Credential Manager'
    const first = h.replace(/^!/, '').split(/\s+/)[0] ?? h
    return first.split('/').pop()?.replace(/^git-credential-/, '') || h
  }
  return [...new Set(helpers.filter(Boolean).map(name))]
}

/** Helper que grava senha/token em texto plano. */
export function usesPlainStore(helpers: string[]): boolean {
  return helpers.some((h) => /^store(\s|$)/.test(h) || /git-credential-store/.test(h))
}

export type SetupIssue = 'git' | 'identity' | 'plainStore' | 'noHelper'

/** Pendências que merecem aviso (ordem = prioridade). SSH é só informativo. */
export function setupIssues(c: SetupCheck): SetupIssue[] {
  const out: SetupIssue[] = []
  if (!c.gitOk) out.push('git')
  if (!c.name || !c.email) out.push('identity')
  // Só avisa com segredo de fato salvo em texto plano: um helper `store`
  // configurado com arquivo vazio (ex.: GitHub via `gh` no chaveiro) não vaza nada.
  if (c.plainCredentialsFile) out.push('plainStore')
  else if (c.helpers.length === 0) out.push('noHelper')
  return out
}
