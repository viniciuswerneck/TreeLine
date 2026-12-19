import { describe, expect, it } from 'vitest'
import { ignoreOptions } from './ignore'

describe('ignoreOptions', () => {
  it('oferece arquivo, extensão e pasta conforme o caminho', () => {
    expect(ignoreOptions('out/sub/a.log')).toEqual([
      { kind: 'file', target: 'a.log' },
      { kind: 'ext', target: '*.log' },
      { kind: 'folder', target: 'out/sub/' }
    ])
    expect(ignoreOptions('.env').map((o) => o.kind)).toEqual(['file'])
    expect(ignoreOptions('Makefile').map((o) => o.kind)).toEqual(['file'])
    expect(ignoreOptions('vendor/repo.git/').map((o) => o.kind)).toEqual(['file', 'folder'])
  })
})
