// Detalhe do commit, menu de contexto, ações de arquivo, dialogs, blame, file history e compare.
// Slice do store (ver `src/renderer/store.ts`): só move código, sem mudar comportamento.

import type { TreeLineState, StoreGet, StoreSet } from '../types'
import { fail, cleanErr } from '../helpers'
import { t } from '../../i18n'

export const viewsSlice = (set: StoreSet, get: StoreGet) =>
  ({
  selectedCommit: null,
  commitDetail: null,
  commitDiff: '',

  selectCommit: async (hash) => {
    set({ selectedCommit: hash, commitDetail: null, commitDiff: '', selectedFile: null, diff: '' })
    const { current } = get()
    if (!current || !hash) return
    const detail = await fail(window.treeline.getCommitDetail(current, hash), (e) => set({ error: e }))
    if (get().current !== current) return
    if (detail !== null) {
      set({ commitDetail: detail })
      if (detail.files.length === 1) await get().selectCommitFile(detail.files[0] as string)
    }
  },

  selectCommitFile: async (path) => {
    set({ commitDiff: '' })
    const { current, selectedCommit } = get()
    if (!current || !selectedCommit) return
    const diff = await fail(window.treeline.getCommitDiff(current, selectedCommit, path), (e) =>
      set({ error: e })
    )
    if (get().current !== current || get().selectedCommit !== selectedCommit) return
    set({ commitDiff: diff ?? '' })
  },

  menu: null,
  openMenu: (x, y, items) => set({ menu: { x, y, items } }),
  closeMenu: () => set({ menu: null }),

  copyText: async (text) => {
    await fail(window.treeline.copyText(text), (e) => set({ error: e }))
  },

  revealRepoFile: async (path) => {
    const { current } = get()
    if (!current) return
    await fail(window.treeline.reveal(`${current}/${path}`), (e) => set({ error: e }))
  },

  revealFullPath: async (path) => {
    await fail(window.treeline.reveal(path), (e) => set({ error: e }))
  },

  removeBookmark: async (path) => {
    const repos = await fail(window.treeline.removeRecent(path), (e) => set({ error: e }))
    // Sessão de terminal órfã não serve para nada: mata o pty.
    await fail(window.treeline.termStop(path), () => undefined)
    if (repos !== null) {
      set({ repos })
      if (get().current === path) {
        if (repos.length > 0) await get().selectRepo(repos[0] as string)
        else set({ current: null, status: null, commits: [], branches: [] })
      }
    }
  },

  discardFile: async (path, tracked) => {
    const { current, lang } = get()
    if (!current) return
    const ok = await get().confirmAction(
      t(lang, 'file.discardT'),
      t(lang, 'file.discardM', { f: path }),
      t(lang, tracked ? 'file.discardTrackedD' : 'file.discardUntrackedD'),
      t(lang, 'dlg.discard')
    )
    if (!ok) return
    await fail(window.treeline.discard(current, path, tracked, get().lang), (e) => set({ error: e }))
    await get().refresh()
  },

  dialog: null,
  openDlg: (kind) => {
    // Erro global é contexto antigo: não pode pintar dentro do dialog que abre.
    set({ dialog: kind, error: null })
    // Dialogs mostram estado (listas, conflito, reflog): recarrega ao abrir.
    void get().refresh()
  },
  closeDlg: () => set({ dialog: null, upstreamBranch: null }),
  refPreset: null,
  setRefPreset: (p) => set({ refPreset: p }),
  upstreamBranch: null,
  setUpstreamPrompt: (branch) => {
    set({ upstreamBranch: branch, dialog: 'upstream' })
    void get().refresh()
  },
  blame: [],
  blameFile: null,
  blameLoading: false,
  loadBlame: async (path, rev) => {
    const { current } = get()
    if (!current) return
    set({ blame: [], blameFile: path, blameLoading: true, error: null })
    const rows = await fail(window.treeline.getBlame(current, path, rev, get().lang), (e) => set({ error: cleanErr(e, get().lang) }))
    if (get().current !== current) return
    set({ blame: rows ?? [], blameLoading: false })
  },
  closeBlame: () => set({ blame: [], blameFile: null, blameLoading: false, dialog: get().dialog === 'blame' ? null : get().dialog }),
  fileHistory: [],
  fileHistoryPath: null,
  fhistLoading: false,
  loadFileHistory: async (path) => {
    const { current } = get()
    if (!current) return
    set({ fileHistory: [], fileHistoryPath: path, fhistLoading: true, error: null })
    const rows = await fail(window.treeline.getFileHistory(current, path, 100), (e) => set({ error: cleanErr(e, get().lang) }))
    if (get().current !== current) return
    set({ fileHistory: rows ?? [], fhistLoading: false })
  },
  closeFileHistory: () => set({ fileHistory: [], fileHistoryPath: null, fhistLoading: false, dialog: get().dialog === 'fileHistory' ? null : get().dialog }),
  loadCommitDiffFile: async (hash, path) => {
    const { current } = get()
    if (!current || !hash || !path) return ''
    const diff = await fail(window.treeline.getCommitDiff(current, hash, path), (e) => set({ error: cleanErr(e, get().lang) }))
    if (get().current !== current) return ''
    return diff ?? ''
  },
  compareA: null,
  compareB: null,
  compare: null,
  compareFile: null,
  compareDiffText: '',
  setCompareEnd: async (hash) => {
    const { compareA, current } = get()
    if (!compareA) { set({ compareA: hash, compareB: null, compare: null }); return }
    if (compareA === hash) return
    set({ compareB: hash, compare: null, compareFile: null, compareDiffText: '', error: null })
    if (!current) return
    const sum = await fail(window.treeline.compareCommits(current, compareA, hash, get().lang), (e) => set({ error: cleanErr(e, get().lang) }))
    if (get().current !== current || get().compareA !== compareA || get().compareB !== hash) return
    if (sum !== null) {
      set({ compare: sum })
      if (sum.files.length === 1) await get().selectCompareFile(sum.files[0] as string)
    }
  },
  clearCompare: () => set({ compareA: null, compareB: null, compare: null, compareFile: null, compareDiffText: '', dialog: get().dialog === 'compare' ? null : get().dialog }),
  selectCompareFile: async (path) => {
    const { current, compareA, compareB } = get()
    if (!current || !compareA || !compareB) return
    set({ compareFile: path, compareDiffText: '' })
    const d = await fail(window.treeline.compareDiff(current, compareA, compareB, path, get().lang), (e) => set({ error: cleanErr(e, get().lang) }))
    if (get().current !== current || get().compareA !== compareA || get().compareB !== compareB) return
    set({ compareDiffText: d ?? '' })
  }
  }) satisfies Partial<TreeLineState>
