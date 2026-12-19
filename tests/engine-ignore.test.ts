// Integração do motor: apagar branch remota e editar o .gitignore da raiz.
import { afterEach, describe, expect, it } from 'vitest'
import { existsSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { simpleGit } from 'simple-git'
import { call, cleanup, commitFile, mkBare, mkRepo, read, write } from './engine-helpers'

const dirs: string[] = []
const keep = (r: string): string => {
  dirs.push(r)
  return r
}
afterEach(() => cleanup(...dirs.splice(0)))

async function withRemote(remote = 'origin'): Promise<{ repo: string; bare: string }> {
  const repo = keep(await mkRepo())
  const bare = keep(await mkBare())
  await commitFile(repo, 'a.txt', 'v\n', 'base')
  const git = simpleGit(repo)
  await git.addRemote(remote, bare)
  await git.raw(['branch', 'feat/x'])
  await git.raw(['push', remote, 'main', 'feat/x'])
  await git.raw(['remote', 'set-head', remote, 'main'])
  return { repo, bare }
}
const heads = (bare: string): Promise<string> => simpleGit(bare).raw(['for-each-ref', '--format=%(refname:short)', 'refs/heads'])

describe('motor: apagar branch remota', () => {
  it('apaga só no remoto, mantém a local e guarda backup', async () => {
    const { repo, bare } = await withRemote()
    await call('treeline:deleteRemoteBranch', repo, 'origin/feat/x', 'pt')
    expect((await heads(bare)).trim()).toBe('main')
    expect((await simpleGit(repo).branchLocal()).all).toContain('feat/x')
    const list = await call<{ name: string }[]>('treeline:getRemoteBranches', repo)
    expect(list.map((b) => b.name)).toEqual(['origin/main'])
    expect(await call<unknown[]>('treeline:listBackups', repo)).toHaveLength(1)
  })

  it('remoto com barra no nome', async () => {
    const { repo, bare } = await withRemote('team/fork')
    await call('treeline:deleteRemoteBranch', repo, 'team/fork/feat/x', 'pt')
    expect((await heads(bare)).trim()).toBe('main')
  })

  it('não confunde com tag de mesmo nome', async () => {
    const { repo, bare } = await withRemote()
    await simpleGit(repo).raw(['tag', 'feat/x'])
    await simpleGit(repo).raw(['push', 'origin', 'refs/tags/feat/x'])
    await call('treeline:deleteRemoteBranch', repo, 'origin/feat/x', 'pt')
    expect((await heads(bare)).trim()).toBe('main')
    expect(await simpleGit(bare).raw(['tag'])).toContain('feat/x')
  })

  it('recusa quando o remoto tem commits ainda não baixados', async () => {
    const { repo, bare } = await withRemote()
    const other = keep(mkdtempSync(join(tmpdir(), 'tl-clone-')))
    await simpleGit().clone(bare, other, ['-b', 'feat/x'])
    await simpleGit(other).addConfig('user.name', 'Other')
    await simpleGit(other).addConfig('user.email', 'other@example.com')
    await commitFile(other, 'b.txt', 'x\n', 'novo')
    await simpleGit(other).raw(['push', 'origin', 'feat/x'])
    await expect(call('treeline:deleteRemoteBranch', repo, 'origin/feat/x', 'pt')).rejects.toThrow(/Fetch/)
    expect(await heads(bare)).toContain('feat/x')
  })

  it('marca e protege a branch padrão; recusa ref inexistente', async () => {
    const { repo, bare } = await withRemote()
    const list = await call<{ name: string; isDefault: boolean }[]>('treeline:getRemoteBranches', repo)
    expect(list.find((b) => b.name === 'origin/main')?.isDefault).toBe(true)
    expect(list.find((b) => b.name === 'origin/feat/x')?.isDefault).toBe(false)
    await expect(call('treeline:deleteRemoteBranch', repo, 'origin/main', 'pt')).rejects.toThrow(/padrão/)
    await expect(call('treeline:deleteRemoteBranch', repo, 'origin/nada', 'pt')).rejects.toThrow()
    await expect(call('treeline:deleteRemoteBranch', repo, '--all', 'pt')).rejects.toThrow()
    expect(await heads(bare)).toContain('main')
  })
})

describe('motor: .gitignore', () => {
  const ignored = async (repo: string, p: string): Promise<boolean> => (await simpleGit(repo).checkIgnore([p])).length > 0

  it('ignora arquivo, extensão e pasta, sem duplicar', async () => {
    const repo = keep(await mkRepo())
    mkdirSync(join(repo, 'out/sub'), { recursive: true })
    write(repo, '.gitignore', 'node_modules') // sem newline final
    const ign = (p: string, k: string): Promise<{ added: boolean }> => call('treeline:ignorePath', repo, p, k, 'pt')
    expect((await ign('out/sub/a.log', 'file')).added).toBe(true)
    expect((await ign('out/sub/a.log', 'file')).added).toBe(false)
    await ign('x.tmp', 'ext')
    await ign('out/sub/a.log', 'folder')
    expect(read(repo, '.gitignore')).toBe('node_modules\n/out/sub/a.log\n*.tmp\n/out/sub/\n')
    expect(await ignored(repo, 'deep/y.tmp')).toBe(true)
    expect(await ignored(repo, 'out/sub/z')).toBe(true)
    expect(await ignored(repo, 'a.log')).toBe(false)
  })

  it('escapa caracteres especiais do padrão', async () => {
    const repo = keep(await mkRepo())
    for (const p of ['#n.txt', '!x.txt', 'a[1].txt', 'b*.txt', 'fim ']) {
      await call('treeline:ignorePath', repo, p, 'file', 'pt')
      expect(await ignored(repo, p), p).toBe(true)
    }
    expect(await ignored(repo, 'a1.txt')).toBe(false)
    expect(await ignored(repo, 'bb.txt')).toBe(false)
  })

  it('preserva CRLF e recusa path fora do repo ou sem extensão', async () => {
    const repo = keep(await mkRepo())
    write(repo, '.gitignore', 'a\r\n')
    await call('treeline:ignorePath', repo, 'b', 'file', 'pt')
    expect(read(repo, '.gitignore')).toBe('a\r\n/b\r\n')
    await expect(call('treeline:ignorePath', repo, '../x', 'file', 'pt')).rejects.toThrow()
    await expect(call('treeline:ignorePath', repo, '.env', 'ext', 'pt')).rejects.toThrow()
    await expect(call('treeline:ignorePath', repo, 'x', 'folder', 'pt')).rejects.toThrow()
  })

  it('lê, grava e recusa sobrescrever mudança externa', async () => {
    const repo = keep(await mkRepo())
    expect(await call('treeline:readGitignore', repo, 'pt')).toBeNull()
    await call('treeline:writeGitignore', repo, 'a\n', null, 'pt')
    expect(await call('treeline:readGitignore', repo, 'pt')).toBe('a\n')
    write(repo, '.gitignore', 'externo\n')
    await expect(call('treeline:writeGitignore', repo, 'b\n', 'a\n', 'pt')).rejects.toThrow(/fora do app/)
    expect(read(repo, '.gitignore')).toBe('externo\n')
  })

  it('usa a raiz mesmo com subpasta aberta', async () => {
    const repo = keep(await mkRepo())
    mkdirSync(join(repo, 'sub'))
    await call('treeline:ignorePath', join(repo, 'sub'), 'sub/a.txt', 'file', 'pt')
    expect(read(repo, '.gitignore')).toBe('/sub/a.txt\n')
    expect(existsSync(join(repo, 'sub/.gitignore'))).toBe(false)
  })

  it('não segue symlink para fora nem corrompe arquivo não UTF-8', async () => {
    const repo = keep(await mkRepo())
    const out = keep(mkdtempSync(join(tmpdir(), 'tl-out-')))
    writeFileSync(join(out, 'alvo'), 'x\n')
    symlinkSync(join(out, 'alvo'), join(repo, '.gitignore'))
    await expect(call('treeline:writeGitignore', repo, 'y\n', 'x\n', 'pt')).rejects.toThrow()
    const repo2 = keep(await mkRepo())
    writeFileSync(join(repo2, '.gitignore'), Buffer.from([0x61, 0xe7, 0x0a]))
    await expect(call('treeline:readGitignore', repo2, 'pt')).rejects.toThrow(/UTF-8/)
  })
})
