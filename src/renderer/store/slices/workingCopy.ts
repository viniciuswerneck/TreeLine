// Working copy: seleção de arquivo, stage/unstage (tudo, marcados, selecionado) e commit.
// Slice do store (ver `src/renderer/store.ts`): só move código, sem mudar comportamento.

import type { TreeLineState, StoreGet, StoreSet } from '../types'
import { cleanErr, fail } from '../helpers'
import { saveSignoff } from '../../lib/signoff'

export const workingCopySlice = (set: StoreSet, get: StoreGet) =>
  ({
  selectFile: async (f) => {
    set({ selectedFile: f, diff: '', hunks: [], selectedCommit: null, commitDetail: null, commitDiff: '' })
    const repo = get().current
    if (!repo || !f) return
    const [diff, hunks] = await Promise.all([
      fail(window.treeline.getDiff(repo, f.path, f.staged, get().lang), (e) => set({ error: e })),
      fail(window.treeline.getHunks(repo, f.path, f.staged), (e) => set({ error: e }))
    ])
    // 3.1: diff demorado não pinta se trocou de repo/arquivo/staged no meio.
    const sel = get().selectedFile
    if (get().current !== repo || !sel || sel.path !== f.path || sel.staged !== f.staged) return
    set({ diff: diff ?? '', hunks: hunks ?? [] })
  },

  setMessage: (m) => set({ message: m }),
  setAmend: (a) => set({ amend: a }),
  setCommitOpts: (patch) => {
    const { current, commitOpts } = get()
    if (current && patch.signoff !== undefined) saveSignoff(current, patch.signoff)
    set({ commitOpts: { ...commitOpts, ...patch } })
  },
  setFilter: (f) => set({ filter: f }),
  setBranchFilter: async (f) => {
    // Modos mutuamente exclusivos: "só branch atual" zera a seleção do combo.
    set({ branchFilter: f, ...(f === 'current' ? { branchSel: [] } : {}) })
    // O log vem com ancestry real do servidor: trocar o filtro recarrega.
    await get().refresh()
  },

  setBranchSel: async (sel) => {
    // Seleção explícita no combo desliga o modo "só branch atual".
    set({ branchSel: sel, ...(sel.length ? { branchFilter: 'all' as const } : {}) })
    await get().refresh()
  },

  stageAll: async () => {
    const { current, status } = get()
    if (!current || !status) return
    set({ error: null, busy: true })
    try {
      const ok = await fail(window.treeline.stageAll(current), (e) => set({ error: e }))
      if (ok === null) return
      await get().refreshStatus()
    } finally {
      set({ busy: false })
    }
  },

  unstageAll: async () => {
    const { current, status } = get()
    if (!current || !status) return
    set({ error: null, busy: true })
    try {
      const ok = await fail(window.treeline.unstageAll(current), (e) => set({ error: e }))
      if (ok === null) return
      await get().refreshStatus()
    } finally {
      set({ busy: false })
    }
  },

  setFileFilter: (f) => set({ fileFilter: f }),

  toggleMark: (key) =>
    set((st) => ({
      marked: st.marked.includes(key) ? st.marked.filter((k) => k !== key) : [...st.marked, key]
    })),

  clearMarks: () => set({ marked: [] }),

  stageMarked: async () => {
    const { current, marked } = get()
    if (!current) return
    const files = marked.filter((k) => k.startsWith('u:')).map((k) => k.slice(2))
    if (files.length === 0) return
    set({ error: null, busy: true })
    try {
      const ok = await fail(window.treeline.stageFiles(current, files), (e) => set({ error: e }))
      if (ok !== null) {
        // Remove só as marcas que processamos: apagar `s:` também descartaria
        // a seleção de unstage que o usuário tinha montado em paralelo.
        set({ marked: get().marked.filter((k) => !k.startsWith('u:')) })
        await get().refreshStatus()
      }
    } finally {
      set({ busy: false })
    }
  },

  unstageMarked: async () => {
    const { current, marked } = get()
    if (!current) return
    const files = marked.filter((k) => k.startsWith('s:')).map((k) => k.slice(2))
    if (files.length === 0) return
    set({ error: null, busy: true })
    try {
      const ok = await fail(window.treeline.unstageFiles(current, files), (e) => set({ error: e }))
      if (ok !== null) {
        set({ marked: get().marked.filter((k) => !k.startsWith('s:')) })
        await get().refreshStatus()
      }
    } finally {
      set({ busy: false })
    }
  },

  stageSelected: async () => {
    const { current, selectedFile } = get()
    if (!current || !selectedFile) return
    set({ error: null, busy: true })
    try {
      const ok = await fail(window.treeline.stage(current, selectedFile.path), (e) => set({ error: e }))
      if (ok !== null) {
        await get().refreshStatus()
        await get().selectFile({ path: selectedFile.path, staged: true })
      }
    } finally {
      set({ busy: false })
    }
  },

  unstageSelected: async () => {
    const { current, selectedFile } = get()
    if (!current || !selectedFile) return
    set({ error: null, busy: true })
    try {
      const ok = await fail(window.treeline.unstage(current, selectedFile.path), (e) => set({ error: e }))
      if (ok !== null) {
        await get().refreshStatus()
        await get().selectFile({ path: selectedFile.path, staged: false })
      }
    } finally {
      set({ busy: false })
    }
  },

  doCommit: async () => {
    const { current, message, amend, lang, commitOpts } = get()
    if (!current) return
    set({ error: null, busy: true })
    try {
      const ok = await window.treeline.commit(current, message, amend, lang, commitOpts).then(
        () => true,
        (e: unknown) => {
          set({ error: cleanErr(e, lang) })
          return false
        }
      )
      if (ok) {
        // Só o signoff persiste: Amend ligado reescreveria o commit recém-feito.
        set({ message: '', amend: false, commitOpts: { signoff: get().commitOpts.signoff }, selectedFile: null, diff: '' })
        await get().refresh()
      }
    } finally {
      set({ busy: false })
    }
  }
  }) satisfies Partial<TreeLineState>
