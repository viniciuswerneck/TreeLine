import { describe, expect, it } from 'vitest'
import { explainGitError, gitErrorHint } from './git-errors'

const ipc = (m: string): Error => new Error(`Error invoking remote method 'treeline:x': Error: ${m}`)

describe('git-errors', () => {
  it('reconhece os erros comuns do git', () => {
    expect(gitErrorHint('fatal: Unable to create \'/r/.git/index.lock\': File exists.')).toBe('err.lock')
    expect(gitErrorHint('error: The branch \'feat\' is not fully merged.')).toBe('err.notMerged')
    expect(gitErrorHint("fatal: a branch named 'x' already exists")).toBe('err.exists')
    expect(gitErrorHint('*** Please tell me who you are.')).toBe('err.identity')
    expect(gitErrorHint('merge: nope - not something we can merge')).toBe('err.badRef')
    expect(gitErrorHint('CONFLICT (content): Merge conflict in a.txt')).toBe('err.conflict')
    expect(gitErrorHint('error: Your local changes to the following files would be overwritten by merge')).toBe('err.dirty')
    expect(gitErrorHint('fatal: refusing to merge unrelated histories')).toBe('err.unrelated')
    expect(gitErrorHint('fatal: whatever')).toBeNull()
  })

  it('mensagem já traduzida pelo main (tag) não ganha dica repetida', () => {
    expect(gitErrorHint('[tl:handled] Não dá para trocar: alterações locais seriam sobrescritas (would be overwritten)')).toBeNull()
    expect(explainGitError(ipc('[tl:handled] Não dá para trocar'), 'pt')).toBe('Não dá para trocar')
  })

  it('dica no idioma + detalhe original em 1 linha', () => {
    const out = explainGitError(ipc("fatal: Unable to create '/r/.git/index.lock': File exists.\n\nAnother git process"), 'pt')
    expect(out.startsWith('Outro processo do Git')).toBe(true)
    expect(out).toContain("index.lock': File exists. — Another git process")
    expect(explainGitError(ipc('fatal: whatever'), 'en')).toBe('fatal: whatever')
  })
})
