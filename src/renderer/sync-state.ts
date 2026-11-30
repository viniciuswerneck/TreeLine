// Estado do toast de sincronização + preferência de modo do Pull.
// Fora do `store.ts` (monólito congelado pelo `check:structure`): o store só
// importa daqui, este módulo não importa o store (sem ciclo no madge).

import { create } from 'zustand'
import type { SyncOp } from '../shared/types'
import { asPullMode, errCodeOf, syncActionsFor, type PullMode, type SyncAction } from '../shared/sync-errors'

export type SyncPhase = 'running' | 'success' | 'error'

export interface SyncState {
  op: SyncOp | null
  phase: SyncPhase | null
  message: string
  /** Botões de ação oferecidos no toast de erro (Pull com rebase, publicar…). */
  actions: SyncAction[]
}

export const SYNC_IDLE: SyncState = { op: null, phase: null, message: '', actions: [] }

/** Toast de erro: o código vem da tag `[tl:x]` que o main põe na mensagem. */
export function syncFail(op: SyncOp, e: unknown, message: string): SyncState {
  const raw = e instanceof Error ? e.message : String(e)
  return { op, phase: 'error', message: dedupeOpPrefix(message), actions: syncActionsFor(op, errCodeOf(raw)) }
}

/** "Push falhou: Push recusado: …" → "Push recusado: …". O wrapper
 * `sync.failed` ("{op} <verbo>: {e}") repete a operação quando a mensagem do
 * main já começa com ela; vale para en/pt/es (o formato é o mesmo). */
export function dedupeOpPrefix(message: string): string {
  const m = /^(\S+) [^:]{1,20}: (.*)$/s.exec(message)
  return m && m[2]!.startsWith(`${m[1]} `) ? m[2]! : message
}

const PULL_KEY = 'treeline-pull-mode'

function loadPullMode(): PullMode {
  try {
    return asPullMode(localStorage.getItem(PULL_KEY))
  } catch {
    return 'ff-only'
  }
}

interface PullPrefs {
  /** Modo padrão do botão Pull (Settings → Sincronização). */
  mode: PullMode
  setMode: (m: PullMode) => void
}

export const usePullPrefs = create<PullPrefs>((set) => ({
  mode: loadPullMode(),
  setMode: (m) => {
    const mode = asPullMode(m)
    try {
      localStorage.setItem(PULL_KEY, mode)
    } catch {
      /* ignora */
    }
    set({ mode })
  }
}))
