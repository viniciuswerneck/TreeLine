// IPC de branches: create/checkout/rename/delete, listas (simples + detalhada),
// branches remotas e upstream. Escritas sempre na fila do repo; leituras fora.

import { ipcMain } from 'electron'
import { simpleGit } from './git'
import { mx, asLang } from '../messages'
import { tagError } from '../../shared/sync-errors'
import { enqueue, readOp, runGitCancellable } from './runner'
import { assertRefName, assertSafeRef } from './validate'
import { backupBundle } from './backup'
import { friendlySyncError } from './helpers'

ipcMain.handle('treeline:createBranch', (_event, repo: string, name: string, from: string, checkout: boolean, lang?: unknown) =>
  enqueue(repo, async () => {
    const l = asLang(lang)
    const n = name.trim()
    assertRefName(n, l)
    const start = from.trim() || 'HEAD'
    assertSafeRef(start, l)
    if (checkout) await simpleGit(repo).checkoutBranch(n, start)
    else await simpleGit(repo).branch([n, start])
  })
)

ipcMain.handle('treeline:checkoutBranch', (_event, repo: string, name: string, lang?: unknown) =>
  enqueue(repo, async () => {
    const l = asLang(lang)
    assertSafeRef(name.trim(), l)
    try {
      await simpleGit(repo).checkout(name)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (/local changes|would be overwritten|needs merge|unstaged changes/i.test(msg)) {
        throw new Error(tagError('handled', mx(l, 'checkoutDirty', { d: msg.split('\n')[0] as string })), { cause: e })
      }
      throw e instanceof Error ? e : new Error(msg)
    }
  })
)

ipcMain.handle('treeline:checkoutRemote', (_event, repo: string, remoteBranch: string, lang?: unknown) =>
  enqueue(repo, async () => {
    const rb = remoteBranch.trim()
    assertSafeRef(rb, asLang(lang))
    const slash = rb.indexOf('/')
    if (slash < 0) throw new Error(mx(asLang(lang), 'nameInvalid', { x: rb }))
    const local = rb.slice(slash + 1)
    assertRefName(local, asLang(lang))
    try {
      // Cria branch local com tracking; se já existir, só faz checkout dela.
      await simpleGit(repo).raw(['checkout', '--track', rb])
    } catch {
      await simpleGit(repo).checkout(local)
    }
  })
)

ipcMain.handle('treeline:checkoutTag', (_event, repo: string, tag: string, lang?: unknown) =>
  enqueue(repo, async () => {
    const l = asLang(lang)
    const t = tag.trim()
    assertRefName(t, l)
    // `tags/<n>` sem ambiguidade com branch de mesmo nome; destaca o HEAD.
    try {
      await simpleGit(repo).raw(['checkout', `tags/${t}`])
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (/local changes|would be overwritten|needs merge|unstaged changes/i.test(msg)) {
        throw new Error(tagError('handled', mx(l, 'checkoutDirty', { d: msg.split('\n')[0] as string })), { cause: e })
      }
      throw e instanceof Error ? e : new Error(msg)
    }
  })
)

ipcMain.handle('treeline:renameBranch', (_event, repo: string, oldName: string, newName: string, lang?: unknown) =>
  enqueue(repo, async () => {
    const l = asLang(lang)
    const n = newName.trim()
    assertRefName(n, l)
    assertSafeRef(oldName.trim(), l)
    await simpleGit(repo).branch(['-m', oldName, n])
  })
)

ipcMain.handle('treeline:deleteBranch', (_event, repo: string, name: string, force: boolean) =>
  enqueue(repo, async () => {
    // nome de branch vindo do renderer: `-D --foo` viraria flag do `git branch`.
    assertSafeRef(name.trim(), 'en')
    await backupBundle(repo)
    await simpleGit(repo).branch([force ? '-D' : '-d', name])
  })
)

ipcMain.handle('treeline:deleteRemoteBranch', (_event, repo: string, remoteBranch: string, lang?: unknown) =>
  enqueue(repo, async (): Promise<void> => {
    const l = asLang(lang)
    const rb = remoteBranch.trim()
    assertSafeRef(rb, l)
    const git = simpleGit(repo)
    // O nome do remoto pode ter `/`: vale o mais longo que casa, não o 1º slash.
    const remote = (await git.raw(['remote']))
      .split('\n')
      .filter((r) => r && rb.startsWith(`${r}/`))
      .sort((a, b) => b.length - a.length)[0]
    if (!remote) throw new Error(mx(l, 'nameInvalid', { x: rb }))
    const branch = rb.slice(remote.length + 1)
    assertRefName(branch, l)
    const head = await git.raw(['symbolic-ref', '--quiet', `refs/remotes/${remote}/HEAD`]).catch(() => '')
    if (branch === 'HEAD' || head.trim() === `refs/remotes/${rb}`) {
      throw new Error(tagError('handled', mx(l, 'remoteBranchDefault', { x: rb })))
    }
    const hash = (await git.raw(['rev-parse', '--verify', `refs/remotes/${rb}`])).trim()
    await backupBundle(repo)
    const ref = `refs/heads/${branch}`
    try {
      // Lease com o hash que o usuário vê: commit novo no remoto = recusa.
      await runGitCancellable(repo, 'Push', ['push', `--force-with-lease=${ref}:${hash}`, remote, `:${ref}`], l)
    } catch (e) {
      if (/stale info/i.test(e instanceof Error ? e.message : String(e))) {
        throw new Error(tagError('handled', mx(l, 'remoteBranchStale', { x: rb })), { cause: e })
      }
      throw friendlySyncError('Push', e, l)
    }
  })
)

ipcMain.handle('treeline:getBranches', (_event, repo: string) =>
  // READ: fora da fila de escrita (refresh não trava em sync longa).
  readOp(async (): Promise<import('../../shared/types').BranchInfo[]> => {
    const b = await simpleGit(repo).branchLocal()
    return b.all.map((name) => ({ name, current: name === b.current }))
  })
)

ipcMain.handle('treeline:getBranchesDetailed', (_event, repo: string) =>
  // READ: fora da fila de escrita (refresh não trava em sync longa).
  readOp(async (): Promise<import('../../shared/types').BranchDetail[]> => {
    const raw = await simpleGit(repo).raw(['branch', '-vv'])
    const out: import('../../shared/types').BranchDetail[] = []
    for (const line of raw.split('\n')) {
      const m = /^\*?\s*(\S+)\s+\S+(?:\s+\[([^\]]+)\])?/.exec(line)
      const name = m?.[1]
      if (!name || name === '(HEAD') continue
      const bracket = m?.[2] ?? ''
      const up = bracket.split(':')[0]?.trim() ?? ''
      const ahead = /ahead (\d+)/.exec(bracket)?.[1]
      const behind = /behind (\d+)/.exec(bracket)?.[1]
      out.push({
        name,
        current: line.startsWith('*'),
        upstream: up && !/^(gone|ahead|behind)/.test(up) ? up : null,
        ahead: ahead ? Number.parseInt(ahead, 10) : 0,
        behind: behind ? Number.parseInt(behind, 10) : 0
      })
    }
    return out
  })
)

ipcMain.handle('treeline:getRemoteBranches', (_event, repo: string) =>
  // READ: fora da fila de escrita (refresh não trava em sync longa).
  readOp(async (): Promise<import('../../shared/types').RemoteBranchInfo[]> => {
    const raw = await simpleGit(repo).raw(['branch', '-r'])
    // `origin/HEAD -> origin/main` aponta a branch padrão de cada remoto.
    const defaults = new Set([...raw.matchAll(/^\s*\S+\/HEAD -> (\S+)/gm)].map((m) => m[1]))
    return raw.split('\n').flatMap((line) => {
      const name = line.trim()
      if (!name || name.includes('->')) return []
      const slash = name.indexOf('/')
      return [{ name, remote: slash > 0 ? name.slice(0, slash) : 'origin', isDefault: defaults.has(name) }]
    })
  })
)

ipcMain.handle('treeline:setUpstream', (_event, repo: string, branch: string, upstream: string, lang?: unknown) =>
  enqueue(repo, async () => {
    const l = asLang(lang)
    const up = upstream.trim()
    const b = branch.trim()
    if (!up) throw new Error(mx(l, 'noUpstream', { b }))
    assertSafeRef(up, l, 'nameInvalid')
    assertSafeRef(b, l, 'nameInvalid')
    await simpleGit(repo).raw(['branch', `--set-upstream-to=${up}`, b])
  })
)