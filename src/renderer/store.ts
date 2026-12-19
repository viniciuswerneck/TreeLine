import { create } from 'zustand'
import type { TreeLineState } from './store/types'
import { fail, dismissConfirmations } from './store/helpers'
import { workingCopySlice } from './store/slices/workingCopy'
import { syncSlice } from './store/slices/sync'
import { opsSlice } from './store/slices/ops'
import { settingsSlice } from './store/slices/settings'
import { viewsSlice } from './store/slices/views'
import { toolsSlice } from './store/slices/tools'
import { repoOpsSlice } from './store/slices/repoOps'
import { loadTheme } from './themes'
import { loadLang } from './i18n'
import { SYNC_IDLE } from './sync-state'
import { signoffOf } from './lib/signoff'
import type { BranchInfo, FlowType, IgnoreKind, RebasePlanEntry, RemoteBranchInfo, RepoStatus, ResetMode } from '../shared/types'
export type { SyncPhase, SyncState } from './sync-state'

export type { ConfirmState, ContextMenuState, DialogKind, SelectedFile } from './store/types'
export { SYNC_OP_LABEL } from './store/slices/sync'

/**
 * Refs do `git log`: seleção do combo de branches do history > modo "só
 * branch atual" > `--all` (undefined). Sempre qualificado (refs/heads/…,
 * refs/remotes/…) para o git nunca confundir com path ou tag de nome igual.
 */
function logRefs(s: {
  branchSel: string[]
  branchFilter: 'all' | 'current'
  branches: BranchInfo[]
  remoteBranches: RemoteBranchInfo[]
  status: RepoStatus | null
}): string[] | undefined {
  if (s.branchSel.length) {
    const remotes = new Set(s.remoteBranches.map((r) => r.name))
    return s.branchSel.map((n) => (remotes.has(n) ? `refs/remotes/${n}` : `refs/heads/${n}`))
  }
  if (s.branchFilter === 'current') {
    const cur = s.branches.find((b) => b.current)?.name
    if (cur) return [`refs/heads/${cur}`]
    // Fallback `status.branch`: pode ser hash em detached HEAD — manda cru.
    const st = s.status?.branch
    if (st && st !== '(detached)') return [st]
  }
  return undefined
}

// Sequência das chamadas de refresh(): se um refresh antigo termina depois de
// outro começar (troca de repo), ele NÃO pode zerar o `loading` do novo.
let refreshSeq = 0

export const useStore = create<TreeLineState>()((set, get) => ({
  repos: [],
  current: null,
  openTabs: (() => {
    try {
      const raw = localStorage.getItem('treeline-tabs')
      const list = raw ? (JSON.parse(raw) as unknown) : []
      return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, 20) : []
    } catch {
      return []
    }
  })(),
  closeTab: async (path) => {
    const drop = new Set([path].flat()) // uma aba ou várias ("Fechar todas")
    const tabs = get().openTabs.filter((t) => !drop.has(t))
    try {
      localStorage.setItem('treeline-tabs', JSON.stringify(tabs))
    } catch {
      /* ignora */
    }
    set({ openTabs: tabs })
    if (!drop.has(get().current ?? '')) return
    if (tabs.length > 0) await get().selectRepo(tabs[0] as string)
    else set({ current: null, status: null, commits: [], branches: [] })
  },
moveTab: (from, to) => {
    const tabs = get().openTabs
    const a = tabs.indexOf(from)
    const b = tabs.indexOf(to)
    if (a === -1 || b === -1 || a === b) return
    const next = [...tabs]
    next.splice(a, 1)
    next.splice(b, 0, from)
    try {
      localStorage.setItem('treeline-tabs', JSON.stringify(next))
    } catch {
      /* ignora */
    }
    set({ openTabs: next })
  },
  status: null,
  commits: [],
  branches: [],
  branchesDetailed: [],
  remoteBranches: [],
  selectedFile: null,
  diff: '',
  hunks: [],
  message: '',
  amend: false,
  commitOpts: {},
  loading: false,
  error: null,
  filter: '',
  fileFilter: '',
  marked: [],
  branchFilter: 'all',
  branchSel: [],
  logPage: 0,
  hasMoreCommits: false,
  loadingMore: false,
  loadMoreCommits: async () => {
    const repo = get().current
    if (!repo || !get().hasMoreCommits || get().loadingMore) return
    set({ loadingMore: true })
    const PAGE = 300
    const ref = logRefs(get())
    const next = await fail(window.treeline.getLog(repo, PAGE, get().commits.length, ref), (e) => set({ error: e }))
    if (next !== null && get().current === repo) {
      // 3.2: dedupe/base pela lista ATUAL (não uma cópia capturada): um
      // refresh pode ter recarregado a página 0 no meio do load. Sem isso,
      // a cópia velha era reanexada e commits duplicados/deletados sumiam.
      const base = get().commits
      const seen = new Set(base.map((c) => c.hash))
      const fresh = next.filter((c) => !seen.has(c.hash))
      set({ commits: [...base, ...fresh], logPage: get().logPage + 1, hasMoreCommits: next.length >= PAGE })
    }
    // Se trocou de repo, a lista nova suplantou esta — não mexe em nada.
    set({ loadingMore: false })
  },
sync: SYNC_IDLE,
  syncRepo: null,
  busy: false,
  theme: loadTheme(),
  lang: loadLang(),

  loadRepos: async () => {
    const repos = await window.treeline.listRepos()
    set({ repos })
    if (!get().current && repos.length > 0) {
      await get().selectRepo(repos[0] as string)
    }
  },

  openDialog: async () => {
    const path = await window.treeline.openRepo()
    if (path) {
      set({ repos: [path, ...get().repos.filter((r) => r !== path)] })
      await get().selectRepo(path)
    }
  },

  selectRepo: async (path: string) => {
    // 3.6: confirmações pendentes do repo anterior são canceladas (não "vazam").
    dismissConfirmations()
    // Preserva a ordem manual das abas: só anexa se ainda não estiver aberta.
    const open = get().openTabs
    const tabs = open.includes(path) ? [...open] : [...open, path].slice(-20)
    try {
      localStorage.setItem('treeline-tabs', JSON.stringify(tabs))
    } catch {
      /* ignora */
    }
    // Amend/autor/no-verify de um repo nunca vazam para outro.
    set({ current: path, amend: false, commitOpts: { signoff: signoffOf(path) }, openTabs: tabs, status: null, commits: [], branches: [], branchSel: [], branchesDetailed: [], remoteBranches: [], stashes: [], tags: [], remotes: [], reflog: [], mergeState: { inProgress: false }, rebaseState: { inProgress: false }, pickState: { inProgress: false }, revertState: { inProgress: false }, worktree: null, lfs: null, submodules: [], selectedFile: null, diff: '', hunks: [], error: null, selectedCommit: null, commitDetail: null, commitDiff: '', blame: [], blameFile: null, blameLoading: false, fileHistory: [], fileHistoryPath: null, fhistLoading: false, compareA: null, compareB: null, compare: null, dialog: null, confirmState: null, filter: '', fileFilter: '', marked: [], branchFilter: 'all', resolverOpen: false, conflictFiles: [], conflictIndex: 0, conflictLoading: false, conflictOp: null, rerere: false, flowInstalled: false, sync: SYNC_IDLE, syncRepo: null, busy: false })
    await window.treeline.addRecent(path)
    await get().refresh()
  },

  // Stage/unstage só mexem no index: recarregar log/branches/reflog/LFS/
  // submodules/flow a cada clique era o maior custo de latência do operador.
  // Aqui lê só o status e reabre o diff do arquivo selecionado.
  refreshStatus: async () => {
    const repo = get().current
    if (!repo) return
    const status = await fail(window.treeline.getStatus(repo), (e) => set({ error: e }))
    if (get().current !== repo) return
    if (status) {
      // Poda marcas de arquivos que saíram do status (staged/unstaged mudou).
      const valid = new Set([
        ...status.staged.map((f) => `s:${f.path}`),
        ...status.unstaged.map((f) => `u:${f.path}`),
        ...status.untracked.map((p) => `u:${p}`)
      ])
      set({ status, marked: get().marked.filter((k) => valid.has(k)) })
    }
    const sel = get().selectedFile
    if (sel) await get().selectFile(sel)
  },

  refresh: async () => {
    const repo = get().current
    if (!repo) return
    const seq = ++refreshSeq
    set({ loading: true, error: null })
    // Fase 1: branch atual (para o log com ancestry real no modo current).
    const [status, branches] = await Promise.all([
      fail(window.treeline.getStatus(repo), (e) => set({ error: e })),
      fail(window.treeline.getBranches(repo), (e) => set({ error: e }))
    ])
    // 3.1: se trocou de repo durante a leitura, descarta — nunca mistura
    // dados do repo A numa tela que já mostra o repo B.
    if (get().current !== repo) {
      if (seq === refreshSeq) set({ loading: false })
      return
    }
    const ref = logRefs({ ...get(), branches: branches ?? [], status })
    const [commits, branchesDetailed, remoteBranches, stashes, tags, remotes, reflog, mergeState, rebaseState, pickState, revertState, worktree, lfs, submodules, flow] = await Promise.all([
      fail(window.treeline.getLog(repo, 300, 0, ref), (e) => set({ error: e })),
      fail(window.treeline.getBranchesDetailed(repo), (e) => set({ error: e })),
      fail(window.treeline.getRemoteBranches(repo), (e) => set({ error: e })),
      fail(window.treeline.getStashes(repo), (e) => set({ error: e })),
      fail(window.treeline.getTags(repo), (e) => set({ error: e })),
      fail(window.treeline.getRemotes(repo), (e) => set({ error: e })),
      fail(window.treeline.getReflog(repo, 50), (e) => set({ error: e })),
      fail(window.treeline.getMergeState(repo), (e) => set({ error: e })),
      fail(window.treeline.getRebaseState(repo), (e) => set({ error: e })),
      fail(window.treeline.getCherryPickState(repo), (e) => set({ error: e })),
      fail(window.treeline.getRevertState(repo), (e) => set({ error: e })),
      fail(window.treeline.getWorktreeInfo(repo), (e) => set({ error: e })),
      fail(window.treeline.getLfsInfo(repo), (e) => set({ error: e })),
      fail(window.treeline.getSubmodules(repo), (e) => set({ error: e })),
      fail(window.treeline.detectFlow(repo), (e) => set({ error: e }))
    ])
    // Conflitos: quando existe operação interrompida, e também enquanto o
    // overlay está aberto. `git stash pop` conflitante não deixa state file
    // (nem MERGE_HEAD), então sem este ramo o refresh disparado ao resolver o
    // último arquivo zerava a lista e apagava o `op` — o Continue do stash
    // ficava mudo para sempre, com "Nenhum arquivo em conflito".
    const resolverOpen = get().resolverOpen
    const wantConflicts =
      !!mergeState?.inProgress ||
      !!rebaseState?.inProgress ||
      !!pickState?.inProgress ||
      !!revertState?.inProgress ||
      resolverOpen
    const [conflictFiles, conflictOp, rerere] = wantConflicts
      ? await Promise.all([
          fail(window.treeline.getConflictFiles(repo), (e) => set({ error: e })),
          fail(window.treeline.getConflictOp(repo), (e) => set({ error: e })),
          fail(window.treeline.getRerere(repo), (e) => set({ error: e }))
        ])
      : [null, null, null]
    // 3.1: resposta atrasada do repo antigo não invade a tela do novo.
    if (get().current !== repo) {
      if (seq === refreshSeq) set({ loading: false })
      return
    }
    set({
      conflictFiles: conflictFiles ?? (wantConflicts ? get().conflictFiles : []),
      // `getConflictOp` só devolve 'stash' enquanto há unmerged no index: no
      // momento em que o último arquivo é staged ele vira null e some. Com o
      // overlay aberto o op é STICKY — ele só termina pelo Continue/Abort.
      conflictOp: conflictOp ?? (resolverOpen ? get().conflictOp : null),
      rerere: rerere ?? get().rerere,
      status: status ?? get().status,
      commits: commits ?? get().commits,
      logPage: 0,
      hasMoreCommits: (commits?.length ?? 0) >= 300,
      // Marca de arquivo que saiu do status (commit/stage mudou de grupo)
      // não pode sobreviver ao refresh completo.
      marked: status
        ? get().marked.filter(
            (k) =>
              new Set([
                ...status.staged.map((f) => `s:${f.path}`),
                ...status.unstaged.map((f) => `u:${f.path}`),
                ...status.untracked.map((p) => `u:${p}`)
              ]).has(k)
          )
        : get().marked,
      branches: branches ?? get().branches,
      branchesDetailed: branchesDetailed ?? get().branchesDetailed,
      remoteBranches: remoteBranches ?? get().remoteBranches,
      stashes: stashes ?? get().stashes,
      tags: tags ?? get().tags,
      remotes: remotes ?? get().remotes,
      reflog: reflog ?? get().reflog,
      mergeState: mergeState ?? get().mergeState,
      rebaseState: rebaseState ?? get().rebaseState,
      pickState: pickState ?? get().pickState,
      revertState: revertState ?? get().revertState,
      worktree: worktree ?? get().worktree,
      lfs: lfs ?? get().lfs,
      submodules: submodules ?? get().submodules,
      flowInstalled: flow?.installed ?? get().flowInstalled,
      loading: false
    })
    const sel = get().selectedFile
    if (sel) await get().selectFile(sel)
  },
  ...workingCopySlice(set, get),
  ...syncSlice(set, get),
  ...opsSlice(set, get),
  ...settingsSlice(set, get),
  ...viewsSlice(set, get),
  ...toolsSlice(set, get),
  ...repoOpsSlice(set, get),
}))

/** Atalhos de operação para os dialogs (retornam true = OK, pode fechar). */
export const dialogOps = {
  createBranch: (name: string, from: string, checkout: boolean) =>
    useStore.getState().runOp((repo, lang) => window.treeline.createBranch(repo, name, from, checkout, lang)),
  checkoutBranch: (name: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.checkoutBranch(repo, name, lang)),
  checkoutRemote: (remoteBranch: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.checkoutRemote(repo, remoteBranch, lang)),
  renameBranch: (oldName: string, newName: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.renameBranch(repo, oldName, newName, lang)),
  deleteBranch: (name: string, force: boolean) =>
    useStore.getState().runOp((repo, lang) => window.treeline.deleteBranch(repo, name, force, lang)),
  deleteRemoteBranch: (name: string, repo: string) =>
    useStore.getState().runOp((r, lang) => window.treeline.deleteRemoteBranch(r, name, lang), repo),
  ignorePath: async (path: string, kind: IgnoreKind) => {
    const repo = useStore.getState().current
    const ok = await useStore.getState().runOp((r, lang) => window.treeline.ignorePath(r, path, kind, lang))
    // O arquivo some da lista; mostra a regra criada no diff do .gitignore.
    if (ok && useStore.getState().current === repo) {
      await useStore.getState().selectFile({ path: '.gitignore', staged: false })
    }
    return ok
  },
  mergeBranch: (ref: string, noFf: boolean) =>
    useStore.getState().runOp((repo, lang) => window.treeline.mergeBranch(repo, ref, noFf, lang)),
  mergeContinue: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.mergeContinue(repo, lang)),
  abortMerge: () =>
    useStore.getState().runOp((repo) => window.treeline.abortMerge(repo)),
  createStash: (message: string, includeUntracked: boolean) =>
    useStore.getState().runOp((repo, lang) => window.treeline.createStash(repo, message, includeUntracked, lang)),
  applyStash: (ref: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.applyStash(repo, ref, lang)),
  popStash: (ref: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.popStash(repo, ref, lang)),
  dropStash: (ref: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.dropStash(repo, ref, lang)),
  createTag: (name: string, message: string, commit: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.createTag(repo, name, message, commit, lang)),
  pushTag: (name: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.pushTag(repo, name, lang)),
  deleteTag: (name: string, remoteToo: boolean) =>
    useStore.getState().runOp((repo, lang) => window.treeline.deleteTag(repo, name, remoteToo, lang)),
  rebaseOnto: (ref: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.rebaseOnto(repo, ref, lang)),
  rebaseOntoStash: (ref: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.rebaseOnto(repo, ref, lang, true)),
  rebaseContinue: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.rebaseContinue(repo, lang)),
  skipRebase: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.skipRebase(repo, lang)),
  abortRebase: () =>
    useStore.getState().runOp((repo) => window.treeline.abortRebase(repo)),
  cherryPick: (hash: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.cherryPick(repo, hash, lang)),
  cherryPickContinue: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.cherryPickContinue(repo, lang)),
  skipCherryPick: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.skipCherryPick(repo, lang)),
  abortCherryPick: () =>
    useStore.getState().runOp((repo) => window.treeline.abortCherryPick(repo)),
  flowStart: (type: FlowType, name: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.flowStart(repo, type, name, lang)),
  flowFinish: (type: FlowType, name: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.flowFinish(repo, type, name, lang)),
  openTerminal: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.openTerminal(repo, lang)),
  undoToReflog: (ref: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.undoToReflog(repo, ref, lang)),
  restoreBackup: (file: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.restoreBackup(repo, file, lang)),
  updateSubmodules: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.updateSubmodules(repo, lang)),
  addRemote: (name: string, url: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.addRemote(repo, name, url, lang)),
  removeRemote: (name: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.removeRemote(repo, name, lang)),
  editRemote: (name: string, url: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.editRemote(repo, name, url, lang)),
  setUpstream: (branch: string, upstream: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.setUpstream(repo, branch, upstream, lang)),
  resetTo: (ref: string, mode: ResetMode) =>
    useStore.getState().runOp((repo, lang) => window.treeline.resetTo(repo, ref, mode, lang)),
  revertCommit: (hash: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.revertCommit(repo, hash, lang)),
  rebaseInteractive: (base: string, plan: RebasePlanEntry[]) =>
    useStore.getState().runOp((repo, lang) => window.treeline.rebaseInteractive(repo, base, plan, lang)),
  rebaseInteractiveStash: (base: string, plan: RebasePlanEntry[]) =>
    useStore.getState().runOp((repo, lang) => window.treeline.rebaseInteractive(repo, base, plan, lang, true)),
  skipRevert: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.skipRevert(repo, lang)),
  abortRevert: () =>
    useStore.getState().runOp((repo) => window.treeline.abortRevert(repo)),
  openPR: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.openPR(repo, lang)),
  lfsPull: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.lfsPull(repo, lang)),
  lfsPush: () =>
    useStore.getState().runOp((repo, lang) => window.treeline.lfsPush(repo, lang)),
  lfsTrack: (pattern: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.lfsTrack(repo, pattern, lang)),
  lfsUntrack: (pattern: string) =>
    useStore.getState().runOp((repo, lang) => window.treeline.lfsUntrack(repo, pattern, lang)),
}
