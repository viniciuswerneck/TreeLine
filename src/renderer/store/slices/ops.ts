// Operações e conflitos: revert/reset, resolvedor (ours/theirs/salvar), continue/abort/skip e hunks/linhas.
// Slice do store (ver `src/renderer/store.ts`): só move código, sem mudar comportamento.

import type { TreeLineState, StoreGet, StoreSet } from '../types'
import { fail, cleanErr } from '../helpers'
import { t } from '../../i18n'
import type { ConflictSide, ResetMode } from '../../../shared/types'

export const opsSlice = (set: StoreSet, get: StoreGet) =>
  ({
  doRevert: async (hash: string) => {
    // 3.4: reverte exatamente o repo que o usuário via ao confirmar.
    const repo = get().current
    const lang = get().lang
    if (!repo) return
    const ok = await get().confirmAction(
      t(lang, 'revert.title'), t(lang, 'revert.msg', { h: hash.slice(0, 7) }), t(lang, 'revert.detail'), t(lang, 'dlg.pick')
    )
    if (!ok) return
    if (await get().runOp((r, l) => window.treeline.revertCommit(r, hash, l), repo)) {
      set({ selectedCommit: null, commitDetail: null, commitDiff: '' })
    }
  },

  doReset: async (ref: string, mode: ResetMode) => {
    // 3.4: repo capturado antes da confirmação — reset não atinge outro repo.
    const repo = get().current
    const lang = get().lang
    if (!repo) return false
    const ok = await get().confirmAction(
      t(lang, 'reset.title'),
      t(lang, 'reset.msg', { m: mode, r: ref }),
      t(lang, 'reset.detail'),
      t(lang, 'dlg.undo')
    )
    if (!ok) return false
    return get().runOp((r, l) => window.treeline.resetTo(r, ref, mode, l), repo)
  },

  resolveOurs: async (path: string) => {
    await get().runOp((repo, l) => window.treeline.resolveOurs(repo, path, l))
  },

  resolveTheirs: async (path: string) => {
    await get().runOp((repo, l) => window.treeline.resolveTheirs(repo, path, l))
  },

  openResolver: async () => {
    const { current } = get()
    if (!current) return
    set({ conflictLoading: true, resolverOpen: true, conflictIndex: 0, conflictEpoch: get().conflictEpoch + 1 })
    const [files, op] = await Promise.all([
      fail(window.treeline.getConflictFiles(current), (e) => set({ error: e })),
      fail(window.treeline.getConflictOp(current), (e) => set({ error: e }))
    ])
    if (get().current !== current) return
    set({ conflictFiles: files ?? [], conflictOp: op ?? null, conflictLoading: false })
  },

  closeResolver: () => set({ resolverOpen: false, conflictIndex: 0, conflictFiles: [], conflictOp: null }),

  gotoConflictFile: async (index: number) => {
    const files = get().conflictFiles
    if (index < 0 || index >= files.length) return
    set({ conflictIndex: index, conflictLoading: true })
    const cur = get().current
    if (cur) await fail(window.treeline.getConflictStages(cur, files[index].path), (e) => set({ error: e }))
    if (get().current !== cur) return
    set({ conflictLoading: false })
  },

  resolveConflictBySide: async (path: string, side: ConflictSide) => {
    const ok = await get().runOp((repo, l) => window.treeline.resolveConflictSide(repo, path, side, l))
    if (!ok) return
    set({ message: get().tr('cr.applied', { f: path }) })
    await get().advanceAfterResolve(path)
  },

  saveConflictResult: async (path: string, content: string, del: boolean) => {
    const ok = await get().runOp((repo, lang) => window.treeline.applyConflictResult(repo, path, content, del, lang))
    if (!ok) return
    set({ message: del ? get().tr('cr.deleteApplied', { f: path }) : get().tr('cr.applied', { f: path }) })
    await get().advanceAfterResolve(path)
  },

  /**
   * Sai do arquivo resolvido e segue para o próximo em conflito; se era o
   * último, FICA no overlay mostrando "sem conflitos" — é ali que mora o
   * Continue da operação (no Revert é a única saída, não existe diálogo).
   * A lista é recarregada porque o `git add` remove o arquivo de
   * `conflictFiles` e pode destravar a operação.
   */
  advanceAfterResolve: async (_path: string) => {
    const { current, conflictIndex } = get()
    if (!current) return
    const remaining = await fail(window.treeline.getConflictFiles(current), (e) => set({ error: e }))
    if (!remaining || get().current !== current) return
    if (remaining.length === 0) {
      // NÃO fecha: o rodapé vira "0 conflitos" com Continue habilitado.
      set({ conflictFiles: [], conflictIndex: 0 })
      await get().refresh()
      return
    }
    // Mantém o cursor onde está: o `git add` REMOVEU o arquivo resolvido,
    // então `remaining[next]` é o que ocupou o lugar dele.
    const next = Math.min(conflictIndex, remaining.length - 1)
    set({ conflictFiles: remaining, conflictIndex: next })
    if (remaining[next]) await fail(window.treeline.getConflictStages(current, remaining[next].path), (e) => set({ error: e }))
    if (get().current !== current) return
    await get().refresh()
  },

  resolveAllRemaining: async (side: ConflictSide) => {
    const { current, conflictFiles } = get()
    if (!current) return
    const files = conflictFiles.map((f) => f.path)
    for (const p of files) {
      // Sequencial: um único lock por repo na fila do main, e o usuário vê
      // o progresso arquivo a arquivo em vez de tudo sumir de uma vez.
      await get().runOp((repo, l) => window.treeline.resolveConflictSide(repo, p, side, l))
    }
    set({ conflictFiles: [], conflictIndex: 0, message: get().tr('cr.applied', { f: `${files.length} file(s)` }) })
    // Igual a advanceAfterResolve: fica no overlay para o Continue da operação.
    if (get().current !== current) return
    await get().refresh()
  },

  toggleRerere: async (on: boolean) => {
    const ok = await get().runOp((repo) => window.treeline.setRerere(repo, on))
    if (ok) set({ rerere: on })
  },

  /**
   * Fecha a operação: `git <op> --continue` do jeito que o Git espera.
   * Fica no overlay porque é onde o usuário termina de resolver.
   */
  continueCurrentOp: async () => {
    const { current, conflictOp } = get()
    if (!current) return
    const op = conflictOp ?? 'merge'
    // `stash apply` não tem `--continue`: o resolve por lado/já feito deixou
    // tudo staged. Concluir é só sair do overlay; a entrada do stash continua
    // existindo e o drop (ou commit do resultado) é decisão do usuário.
    if (op === 'stash') {
      set({ resolverOpen: false, conflictFiles: [], conflictIndex: 0, message: get().tr('cr.stashDone') })
      await get().refresh()
      return
    }
    const ok = await get().runOp((repo, lang) => {
      if (op === 'rebase') return window.treeline.rebaseContinue(repo, lang)
      if (op === 'cherry-pick') return window.treeline.cherryPickContinue(repo, lang)
      if (op === 'revert') return window.treeline.revertContinue(repo, lang)
      return window.treeline.mergeContinue(repo, lang)
    })
    if (!ok) {
      // `runOp` já mostrou o erro (pode ser "commit vazio" ou "avancei e
      // parou em OUTRO conflito"). Se sobraram conflitos, a lista velha está
      // obsoleta: recarrega e mantém o overlay aberto mostrando os novos —
      // sem isso o usuário ficaria olhando marcadores que o rebase já jogou
      // fora. O bump de epoch faz o componente releer o mesmo caminho.
      const rest = await window.treeline.getConflictFiles(current).catch(() => null)
      if (rest && rest.length > 0) {
        set({ conflictFiles: rest, conflictIndex: 0, conflictEpoch: get().conflictEpoch + 1 })
        const first = rest[0]
        if (first) await fail(window.treeline.getConflictStages(current, first.path), (e) => set({ error: e }))
      }
      return
    }
    set({ resolverOpen: false, conflictFiles: [], conflictIndex: 0 })
    await get().refresh()
  },

  abortCurrentOp: async () => {
    const { current, conflictOp } = get()
    if (!current) return
    const op = conflictOp ?? 'merge'
    await get().runOp((repo) => {
      if (op === 'rebase') return window.treeline.abortRebase(repo)
      if (op === 'cherry-pick') return window.treeline.abortCherryPick(repo)
      if (op === 'revert') return window.treeline.abortRevert(repo)
      if (op === 'stash') return window.treeline.abortStash(repo)
      return window.treeline.abortMerge(repo)
    })
    set({ resolverOpen: false, conflictFiles: [], conflictIndex: 0 })
    await get().refresh()
  },

  skipCurrentOp: async () => {
    // 3.10: `--skip` (rebase/cherry-pick/revert): pula o commit que travou.
    const { current, conflictOp } = get()
    if (!current) return
    const op = conflictOp ?? 'merge'
    // Merge/stash não têm `--skip`: abort (desfaz tudo) ou continuar.
    if (op === 'merge' || op === 'stash') return
    const ok = await get().runOp((repo, lang) => {
      if (op === 'rebase') return window.treeline.skipRebase(repo, lang)
      if (op === 'cherry-pick') return window.treeline.skipCherryPick(repo, lang)
      return window.treeline.skipRevert(repo, lang)
    })
    if (ok) set({ resolverOpen: false, conflictFiles: [], conflictIndex: 0 })
    await get().refresh()
  },

  stageHunk: async (hunkIndex: number) => {
    const { current, selectedFile, lang } = get()
    if (!current || !selectedFile) return
    set({ error: null, busy: true })
    try {
      const ok = await fail(
        window.treeline.stageHunk(current, selectedFile.path, selectedFile.staged, hunkIndex, lang),
        (e) => set({ error: cleanErr(e, get().lang) })
      )
      if (ok !== null) await get().refresh()
    } finally {
      set({ busy: false })
    }
  },

  discardHunk: async (hunkIndex: number) => {
    const { current, selectedFile, lang } = get()
    if (!current || !selectedFile) return
    const ok = await get().confirmAction(
      t(lang, 'hunk.discardT'), t(lang, 'hunk.discardM', { f: selectedFile.path }), t(lang, 'hunk.discardD'), t(lang, 'dlg.drop')
    )
    if (!ok) return
    set({ error: null, busy: true })
    try {
      const done = await fail(
        window.treeline.discardHunk(current, selectedFile.path, selectedFile.staged, hunkIndex, lang),
        (e) => set({ error: cleanErr(e, get().lang) })
      )
      if (done !== null) await get().refresh()
    } finally {
      set({ busy: false })
    }
  },

  stageLines: async (hunkIndex: number, lines: number[]) => {
    const { current, selectedFile, lang } = get()
    if (!current || !selectedFile) return
    set({ error: null, busy: true })
    try {
      const ok = await fail(
        window.treeline.stageLines(current, selectedFile.path, selectedFile.staged, hunkIndex, lines, lang),
        (e) => set({ error: cleanErr(e, get().lang) })
      )
      if (ok !== null) await get().refresh()
    } finally {
      set({ busy: false })
    }
  }
  }) satisfies Partial<TreeLineState>
