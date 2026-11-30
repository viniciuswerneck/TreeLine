// Códigos estáveis de erro de sincronização (main → renderer).
//
// O main traduz a mensagem para o idioma da UI, então o renderer não pode
// classificar o erro por regex do texto (quebrava em pt/es). O main prefixa a
// mensagem com uma tag `[tl:<código>]`; o renderer lê o código, remove a tag e
// decide quais botões de ação o toast oferece.

/** `handled`: o main já traduziu a mensagem (sem botão; o renderer não repete a dica). */
export type SyncErrCode = 'auth' | 'divergent' | 'rejected' | 'noUpstream' | 'timeout' | 'conflict' | 'handled'

/** Modo do Pull: `ff-only` (padrão seguro), `rebase` (com autostash) ou `merge`. */
export type PullMode = 'ff-only' | 'rebase' | 'merge'

export const PULL_MODES: readonly PullMode[] = ['ff-only', 'rebase', 'merge']

export function asPullMode(v: unknown): PullMode {
  return PULL_MODES.includes(v as PullMode) ? (v as PullMode) : 'ff-only'
}

/** Ações que o toast de erro pode oferecer. */
export type SyncAction = 'pullRebase' | 'pullMerge' | 'pull' | 'pushLease' | 'publish' | 'credentials' | 'retry' | 'resolve'

const CODES: readonly SyncErrCode[] = ['auth', 'divergent', 'rejected', 'noUpstream', 'timeout', 'conflict', 'handled']
const TAG_RE = /\[tl:([a-zA-Z]+)\]\s*/

export function tagError(code: SyncErrCode, message: string): string {
  return `[tl:${code}] ${message}`
}

/** Código da tag (se houver e for conhecido). */
export function errCodeOf(raw: string): SyncErrCode | null {
  const m = TAG_RE.exec(raw)
  const c = m?.[1] as SyncErrCode | undefined
  return c && CODES.includes(c) ? c : null
}

/** Remove todas as tags de uma mensagem (antes de mostrar ao usuário). */
export function stripErrTag(raw: string): string {
  return raw.replace(new RegExp(TAG_RE.source, 'g'), '')
}

/** Botões que fazem sentido para cada falha. Ordem = prioridade na UI. */
export function syncActionsFor(op: 'push' | 'pull' | 'fetch' | 'clone', code: SyncErrCode | null): SyncAction[] {
  // Clone não tem "tentar de novo" no toast: a URL fica no formulário.
  if (op === 'clone') return code === 'auth' ? ['credentials'] : []
  switch (code) {
    case 'auth':
      return ['credentials', 'retry']
    case 'divergent':
      // Pull ff-only falhou: o próprio toast oferece integrar o remoto.
      return op === 'pull' ? ['pullRebase', 'pullMerge'] : ['pull']
    case 'rejected':
      // Remoto tem commits novos: trazer primeiro é o caminho seguro; o
      // force-with-lease fica como segunda opção, explícita.
      return ['pullRebase', 'pushLease']
    case 'noUpstream':
      return op === 'push' ? ['publish'] : []
    case 'timeout':
      return ['retry']
    case 'conflict':
      return ['resolve']
    default:
      return []
  }
}
