// Integração do motor: opções de commit (signoff, no-verify, autor, vazio).
import { afterEach, describe, expect, it } from 'vitest'
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { simpleGit } from 'simple-git'
import { call, cleanup, commitFile, mkRepo, write } from './engine-helpers'

const dirs: string[] = []
afterEach(() => cleanup(...dirs.splice(0)))

async function repoWithStage(): Promise<string> {
  const repo = await mkRepo()
  dirs.push(repo)
  await commitFile(repo, 'a.txt', '1\n', 'base')
  write(repo, 'a.txt', '2\n')
  await simpleGit(repo).add('a.txt')
  return repo
}
const last = async (repo: string, f: string): Promise<string> => (await simpleGit(repo).raw(['log', '-1', `--format=${f}`])).trim()
const commit = (repo: string, opts: unknown, amend = false): Promise<void> => call('treeline:commit', repo, 'msg', amend, 'pt', opts)

describe('motor: opções de commit', () => {
  it('signoff e autor', async () => {
    const repo = await repoWithStage()
    await commit(repo, { signoff: true, author: 'Ana Souza <ana@example.com>' })
    expect(await last(repo, '%B')).toContain('Signed-off-by: Test User <test@example.com>')
    expect(await last(repo, '%an <%ae>|%cn')).toBe('Ana Souza <ana@example.com>|Test User')
  })

  it('autor também vale no amend; formato inválido é recusado', async () => {
    const repo = await repoWithStage()
    await commit(repo, { author: 'Ana <ana@example.com>' }, true)
    expect(await last(repo, '%an')).toBe('Ana')
    for (const author of ['Ana', 'ana@example.com', '<a@b>', 'A <a@b>\nX', 'A <a b>']) {
      await expect(commit(repo, { author, allowEmpty: true }), author).rejects.toThrow(/Nome <email>/)
    }
  })

  it('no-verify pula o pre-commit; sem a opção o hook barra', async () => {
    const repo = await repoWithStage()
    const hooks = join(repo, '.git/hooks')
    mkdirSync(hooks, { recursive: true })
    // simple-git bloqueia essa chave; sem ela um hooksPath global mascararia o teste.
    execFileSync('git', ['-C', repo, 'config', 'core.hooksPath', hooks])
    writeFileSync(join(hooks, 'pre-commit'), '#!/bin/sh\nexit 1\n')
    chmodSync(join(hooks, 'pre-commit'), 0o755)
    await expect(commit(repo, {})).rejects.toThrow()
    expect(await last(repo, '%s')).toBe('base')
    await commit(repo, { noVerify: true })
    expect(await last(repo, '%s')).toBe('msg')
  })

  it('commit vazio só com a opção ligada', async () => {
    const repo = await repoWithStage()
    await commit(repo, undefined)
    await expect(commit(repo, {})).rejects.toThrow()
    await commit(repo, { allowEmpty: true })
    expect(await last(repo, '%T')).toBe((await simpleGit(repo).raw(['rev-parse', 'HEAD~1^{tree}'])).trim())
  })
})
