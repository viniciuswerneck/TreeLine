import { afterEach, describe, expect, it, vi } from 'vitest'
import type { StoreGet, StoreSet, TreeLineState } from './types'
import { workingCopySlice } from './slices/workingCopy'

function setup(commit: () => Promise<void>): TreeLineState {
  vi.stubGlobal('window', { treeline: { commit } })
  const state = {} as TreeLineState
  const set = ((p: Partial<TreeLineState>) => void Object.assign(state, p)) as StoreSet
  const get = (() => state) as StoreGet
  return Object.assign(state, workingCopySlice(set, get), {
    current: '/r',
    lang: 'pt' as const,
    message: 'msg',
    amend: true,
    commitOpts: { signoff: true, noVerify: true, author: 'A <a@b>' },
    refresh: async () => undefined
  })
}

afterEach(() => vi.unstubAllGlobals())

describe('doCommit: opções valem para um commit só', () => {
  it('sucesso desmarca Amend e mantém só o signoff', async () => {
    const s = setup(async () => undefined)
    await s.doCommit()
    expect(s.amend).toBe(false)
    expect(s.commitOpts).toEqual({ signoff: true })
  })

  it('falha mantém mensagem, Amend e opções para tentar de novo', async () => {
    const s = setup(() => Promise.reject(new Error('x')))
    await s.doCommit()
    expect(s.message).toBe('msg')
    expect(s.amend).toBe(true)
    expect(s.commitOpts.noVerify).toBe(true)
  })
})
