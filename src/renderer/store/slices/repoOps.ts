// Checkout (branch/remoto/tag), sidebar/terminal, listas do repo, confirmações e runOp.
// Slice do store (ver `src/renderer/store.ts`): só move código, sem mudar comportamento.

import type { TreeLineState, StoreGet, StoreSet } from '../types'
import { cleanErr, confirms } from '../helpers'
import { t } from '../../i18n'

export const repoOpsSlice = (set: StoreSet, get: StoreGet) =>
  ({
  headPing: 0,
  checkoutBranch: async (name) => {
    const { lang } = get()
    const ok = await get().runOp((repo, l) => window.treeline.checkoutBranch(repo, name, l))
    if (ok) {
      // Volta p/ Working Copy e avisa o grafo p/ rolar até o novo HEAD.
      set({ selectedCommit: null, commitDetail: null, commitDiff: '', headPing: get().headPing + 1 })
      return true
    }
    // Checkout barrado por worktree suja: oferece stash + retry em 1 clique.
    const err = get().error ?? ''
    if (!/bloqueado|blocked|local changes|overwritten/i.test(err)) return false
    const go = await get().confirmAction(
      t(lang, 'checkout.stashT'),
      t(lang, 'checkout.stashM', { n: name }),
      t(lang, 'checkout.stashD'),
      t(lang, 'stash.title')
    )
    if (!go) return false
    const stashed = await get().runOp((repo, l) =>
      window.treeline.createStash(repo, t(l, 'checkout.stashMsg', { n: name }), true, l)
    )
    if (!stashed) return false
    const ok2 = await get().runOp((repo, l) => window.treeline.checkoutBranch(repo, name, l))
    if (ok2) {
      set({ selectedCommit: null, commitDetail: null, commitDiff: '', headPing: get().headPing + 1 })
    }
    return ok2
  },
  checkoutRemote: async (remoteBranch) => {
    const ok = await get().runOp((repo, l) => window.treeline.checkoutRemote(repo, remoteBranch, l))
    if (ok) {
      set({ selectedCommit: null, commitDetail: null, commitDiff: '', headPing: get().headPing + 1 })
    }
    return ok
  },
  checkoutTag: async (tag) => {
    const { lang } = get()
    // HEAD destacado: avisa que commits novos aqui ficam órfãos sem branch.
    const go = await get().confirmAction(
      t(lang, 'tag.checkoutT'),
      t(lang, 'tag.checkoutM', { n: tag }),
      t(lang, 'tag.checkoutD'),
      t(lang, 'dlg.checkout')
    )
    if (!go) return false
    const ok = await get().runOp((repo, l) => window.treeline.checkoutTag(repo, tag, l))
    if (ok) {
      set({ selectedCommit: null, commitDetail: null, commitDiff: '', headPing: get().headPing + 1 })
    }
    return ok
  },
  sidebarCollapsed: (() => {
    try {
      return localStorage.getItem('treeline-sidebar') === 'collapsed'
    } catch {
      return false
    }
  })(),
  toggleSidebar: () => {
    const next = !get().sidebarCollapsed
    try {
      localStorage.setItem('treeline-sidebar', next ? 'collapsed' : 'open')
    } catch {
      /* ignora */
    }
    set({ sidebarCollapsed: next })
  },
  terminalOpen: false,
  toggleTerminal: () => set({ terminalOpen: !get().terminalOpen }),
  openTerminalDrawer: () => set({ terminalOpen: true }),
  closeTerminalDrawer: () => set({ terminalOpen: false }),
  stashes: [],
  tags: [],
  remotes: [],
  reflog: [],
  mergeState: { inProgress: false },
  rebaseState: { inProgress: false },
  pickState: { inProgress: false },
  revertState: { inProgress: false },
  worktree: null,
  lfs: null,
  submodules: [],
  flowInstalled: false,
  conflictFiles: [],
  conflictOp: null,
  conflictIndex: 0,
  resolverOpen: false,
  conflictLoading: false,
  conflictEpoch: 0,
  rerere: false,

  confirmAction: (title, message, detail, ok) =>
    new Promise<boolean>((resolve) => {
      confirms.queue.push({ title, message, detail, ok, resolve })
      if (confirms.queue.length === 1) set({ confirmState: { title, message, detail, ok } })
    }),

  confirmState: null,
  resolveConfirm: (v) => {
    const cur = confirms.queue[0]
    if (cur) {
      cur.resolve(v)
      // shift() antes de montar a próxima: evita reentrada de resolveConfirm.
      confirms.queue.shift()
    }
    const next = confirms.queue[0]
    set({ confirmState: next ? { title: next.title, message: next.message, detail: next.detail, ok: next.ok } : null })
  },

  runOp: async (op, repo?) => {
    // `repo` opcional: chamadas que confirmaram antes (reach/reset/push)
    // passam o repo capturado; o resto usa a aba atual.
    const target = repo ?? get().current
    const lang = get().lang
    if (!target) return false
    set({ error: null, busy: true })
    try {
      await op(target, lang)
    } catch (e) {
      set({ error: cleanErr(e, get().lang) })
      return false
    } finally {
      set({ busy: false })
    }
    // 3.1: refresh só se ainda estamos olhando o repo alvo da operação.
    if (get().current === target) await get().refresh()
    return true
  }
  }) satisfies Partial<TreeLineState>
