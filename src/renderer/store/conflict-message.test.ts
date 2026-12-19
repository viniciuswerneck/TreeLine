import { afterEach, describe, expect, it, vi } from 'vitest'
import type { StoreGet, StoreSet, TreeLineState } from './types'
import { opsSlice } from './slices/ops'

/** Slice real sobre um estado mínimo; `message` é o rascunho da mensagem de commit. */
function setup(conflictOp: string): TreeLineState {
  vi.stubGlobal('window', { treeline: { getConflictFiles: async () => [] } })
  let state = {} as TreeLineState
  const set = ((p: Partial<TreeLineState> | ((s: TreeLineState) => Partial<TreeLineState>)) => {
    state = Object.assign(state, typeof p === 'function' ? p(state) : p)
  }) as StoreSet
  const get = (() => state) as StoreGet
  Object.assign(state, opsSlice(set, get), {
    current: '/r',
    message: 'meu rascunho',
    conflictOp,
    conflictIndex: 0,
    conflictFiles: [{ path: 'a.txt' }],
    tr: (k: string) => k,
    runOp: async () => true,
    refresh: async () => undefined
  })
  return state
}

afterEach(() => vi.unstubAllGlobals())

describe('resolver conflito preserva a mensagem de commit', () => {
  it.each<[string, (s: TreeLineState) => Promise<unknown>]>([
    ['por lado', (s) => s.resolveConflictBySide('a.txt', 'ours')],
    ['salvar resultado', (s) => s.saveConflictResult('a.txt', 'x', false)],
    ['apagar arquivo', (s) => s.saveConflictResult('a.txt', '', true)],
    ['resolver todos', (s) => s.resolveAllRemaining('theirs')],
    ['concluir stash', (s) => s.continueCurrentOp()]
  ])('%s', async (_n, act) => {
    const s = setup('stash')
    await act(s)
    expect(s.message).toBe('meu rascunho')
    expect(s.conflictFiles).toEqual([])
  })
})
