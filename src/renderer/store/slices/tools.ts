// Paleta, Ir para arquivo, busca no código, auto-fetch e atalhos.
// Slice do store (ver `src/renderer/store.ts`): só move código, sem mudar comportamento.

import type { TreeLineState, StoreGet, StoreSet } from '../types'
import { cleanErr } from '../helpers'
import { eventShortcut, loadShortcuts, saveShortcuts, SHORTCUT_DEFAULTS } from '../../shortcuts'
import type { ShortcutAction } from '../../shortcuts'

export const toolsSlice = (set: StoreSet, get: StoreGet) =>
  ({
  paletteOpen: false,
  setPalette: (open) => set({ paletteOpen: open }),
  gotoFileOpen: false,
  gotoFileList: [],
  setGoToFileOpen: (open) => {
    if (open) void get().refreshFileIndex()
    set({ gotoFileOpen: open })
  },
  refreshFileIndex: async () => {
    const { current, status } = get()
    if (!current) return
    try {
      const tracked = await window.treeline.getTrackedFiles(current).catch(() => [] as string[])
      if (get().current !== current) return
      const untracked = status?.untracked ?? []
      const unstaged = (status?.unstaged ?? []).map((f) => f.path)
      const staged = status?.staged ?? []
      const stagedPaths = staged.map((f) => f.path)
      const files = new Set<string>([...tracked, ...untracked, ...unstaged, ...stagedPaths])
      set({ gotoFileList: [...files].sort((a, b) => a.localeCompare(b)) })
    } catch {
      try {
        const s = get().status
        const files = new Set<string>([...(s?.untracked ?? []), ...(s?.unstaged ?? []).map((f) => f.path), ...(s?.staged ?? []).map((f) => f.path)])
        set({ gotoFileList: [...files].sort((a, b) => a.localeCompare(b)) })
      } catch {
        /* ignora */
      }
    }
  },
  csQuery: '',
  setCsQuery: (q) => set({ csQuery: q }),
  csOpts: { caseSensitive: false, regex: false, remotes: false },
  setCsOpt: (k, v) => set({ csOpts: { ...get().csOpts, [k]: v } }),
  csGroups: [],
  csChanges: {},
  csLoading: false,
  csStats: null,
  csToken: 0,
  runCodeSearch: async () => {
    const { current, csQuery, csOpts, csToken } = get()
    const token = csToken + 1
    set({ csToken: token, csGroups: [], csChanges: {}, csLoading: true, csStats: null })
    if (csToken > 0) void window.treeline.cancelSearch(csToken).catch(() => undefined)
    if (!current || !csQuery.trim()) {
      set({ csLoading: false })
      return
    }
    try {
      const stats = await window.treeline.searchCode(current, csQuery, csOpts, token)
      if (get().csToken === token) set({ csLoading: false, csStats: stats })
    } catch (e) {
      if (get().csToken === token) {
        set({ csLoading: false, csStats: { totalHits: 0, branches: 0, truncated: false, durationMs: 0, cancelled: false, error: cleanErr(e, get().lang) } })
      }
    }
  },
  applyCsProgress: (p) => {
    if (p.token !== get().csToken) return
    if (p.kind === 'group' && p.group) set({ csGroups: [...get().csGroups, p.group] })
    else if (p.kind === 'change' && p.path) set({ csChanges: { ...get().csChanges, [p.path]: p.change ?? null } })
    else if (p.kind === 'done' && p.stats) set({ csLoading: false, csStats: p.stats })
  },
  cancelCodeSearch: async () => {
    const { csToken } = get()
    // Invalida o token: eventos de progresso que ainda estão voando do main
    // não pintam em cima da nova busca.
    set((st) => ({ csLoading: false, csToken: st.csToken + 1 }))
    if (csToken > 0) await window.treeline.cancelSearch(csToken).catch(() => undefined)
  },
  openCodeResult: async (path, ref, current) => {
    const st = get()
    st.openDlg('blame')
    // Branch atual: blame do working tree; outras refs: conteúdo naquela branch.
    await st.loadBlame(path, current || !ref ? undefined : ref)
  },
  closeCodeSearch: () => {
    const { csToken } = get()
    if (csToken > 0) void window.treeline.cancelSearch(csToken).catch(() => undefined)
    set({ dialog: get().dialog === 'codeSearch' ? null : get().dialog })
  },
  resetCodeSearch: () =>
    set((st) => ({ csGroups: [], csChanges: {}, csLoading: false, csStats: null, csQuery: '', csToken: st.csToken + 1 })),
  autoFetchMin: (() => {
    try {
      const v = Number(localStorage.getItem('treeline-autofetch'))
      return Number.isFinite(v) && v > 0 ? Math.min(v, 240) : 0
    } catch {
      return 0
    }
  })(),
  setAutoFetchMin: (min) => {
    const v = Math.max(0, Math.min(Math.round(min) || 0, 240))
    try {
      localStorage.setItem('treeline-autofetch', String(v))
    } catch {
      /* ignora */
    }
    set({ autoFetchMin: v })
  },
  autoFetchBg: (() => {
    try {
      const v = localStorage.getItem('treeline-autofetch-bg')
      return v === 'true'
    } catch {
      return false
    }
  })(),
  setAutoFetchBg: (v: boolean) => {
    try {
      localStorage.setItem('treeline-autofetch-bg', String(v))
    } catch {
      /* ignora */
    }
    set({ autoFetchBg: v })
  },
  shortcuts: loadShortcuts(),
  setShortcut: (action, key) => {
    const next = { ...get().shortcuts, [action]: key.trim().toLowerCase() }
    saveShortcuts(next)
    set({ shortcuts: next })
  },
  resetShortcuts: () => {
    const defs = { ...SHORTCUT_DEFAULTS } as Record<ShortcutAction, string>
    saveShortcuts(defs)
    set({ shortcuts: defs })
  },
  matchShortcut: (action, e) => get().shortcuts[action] === eventShortcut(e)
  }) satisfies Partial<TreeLineState>
