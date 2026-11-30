// Helpers compartilhados pelos slices do store (sem estado React).

import type { ConfirmState } from './types'
import type { Lang } from '../i18n'
import { explainGitError } from '../git-errors'

export async function fail<T>(p: Promise<T>, set: (e: string | null) => void): Promise<T | null> {
  try {
    return await p
  } catch (e) {
    set(e instanceof Error ? e.message : String(e))
    return null
  }
}

// Fila de confirmações: se duas chegam juntas (ex.: reset + discard), a
// primeira não "some" — o dialog mostra a seguinte ao resolver a atual.
export interface PendingConfirm extends ConfirmState {
  resolve: (v: boolean) => void
}

/** Fila de confirmações: se duas chegam juntas (ex.: reset + discard), a
 * primeira não "some" — o dialog mostra a seguinte ao resolver a atual. */
export const confirms: { queue: PendingConfirm[] } = { queue: [] }

/** Cancela confirmações pendentes (ex.: troca de repo) sem travar o caller. */
export function dismissConfirmations() {
  const pending = confirms.queue
  confirms.queue = []
  for (const c of pending) c.resolve(false)
}

/** Erro cru → orientação no idioma da UI + detalhe (ver `git-errors.ts`). */
export function cleanErr(e: unknown, lang: Lang): string {
  return explainGitError(e, lang)
}
