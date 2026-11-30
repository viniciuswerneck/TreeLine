import { describe, expect, it } from 'vitest'
import { asPullMode, errCodeOf, stripErrTag, syncActionsFor, tagError } from './sync-errors'

describe('sync-errors', () => {
  it('tag ida e volta, inclusive embrulhada pelo IPC do Electron', () => {
    const msg = tagError('divergent', 'Pull falhou: local e remoto divergiram')
    const ipc = `Error invoking remote method 'treeline:pull': Error: ${msg}`
    expect(errCodeOf(ipc)).toBe('divergent')
    expect(stripErrTag(ipc)).toBe("Error invoking remote method 'treeline:pull': Error: Pull falhou: local e remoto divergiram")
  })

  it('código desconhecido ou ausente vira null', () => {
    expect(errCodeOf('fatal: algo')).toBeNull()
    expect(errCodeOf('[tl:hack] x')).toBeNull()
  })

  it('ações por falha', () => {
    expect(syncActionsFor('pull', 'divergent')).toEqual(['pullRebase', 'pullMerge'])
    expect(syncActionsFor('push', 'rejected')).toEqual(['pullRebase', 'pushLease'])
    expect(syncActionsFor('push', 'noUpstream')).toEqual(['publish'])
    expect(syncActionsFor('pull', 'noUpstream')).toEqual([])
    expect(syncActionsFor('fetch', 'auth')).toEqual(['credentials', 'retry'])
    expect(syncActionsFor('clone', 'auth')).toEqual(['credentials'])
    expect(syncActionsFor('clone', 'timeout')).toEqual([])
    expect(syncActionsFor('pull', 'conflict')).toEqual(['resolve'])
    expect(syncActionsFor('fetch', null)).toEqual([])
  })

  it('asPullMode só aceita os modos conhecidos', () => {
    expect(asPullMode('rebase')).toBe('rebase')
    expect(asPullMode('merge')).toBe('merge')
    expect(asPullMode('--exec=rm')).toBe('ff-only')
    expect(asPullMode(null)).toBe('ff-only')
  })
})
