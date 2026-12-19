// Tipos do store do renderer (estado + ações). Sem runtime: os slices e o
// `store.ts` importam daqui, e este módulo não importa nenhum deles.

import type { StoreApi } from 'zustand'
import type { Lang, DictKey } from '../i18n'
import type { ShortcutAction } from '../shortcuts'
import type { SyncState } from '../sync-state'
import type { PullMode } from '../../shared/sync-errors'
import type { MenuItem } from '../menu-types'
import type { BlameLine, BranchDetail, BranchInfo, CodeSearchChange, CodeSearchGroup, CodeSearchOptions, CodeSearchProgress, CodeSearchStats, CompareSummary, CommitDetail, CommitInfo, CommitOptions, ConflictFile, ConflictOp, ConflictSide, CredentialHelperInfo, FileHistoryEntry, GitIdentity, HunkInfo, LfsInfo, OpState, ReflogEntry, RemoteBranchInfo, RemoteInfo, RepoStatus, ResetMode, StashInfo, SubmoduleInfo, TagInfo, WorktreeInfo } from '../../shared/types'

export type DialogKind =
  | 'branch' | 'merge' | 'stash' | 'tag' | 'rebase'
  | 'pick' | 'flow' | 'reflog' | 'remotes'
  | 'reset' | 'rebaseInteractive' | 'blame' | 'fileHistory' | 'compare'
  | 'about' | 'custom' | 'lfs' | 'codeSearch' | 'upstream' | 'shortcuts' | 'gitignore'

export interface ContextMenuState {
  x: number
  y: number
  items: MenuItem[]
}

export interface ConfirmState {
  title: string
  message: string
  detail: string
  ok: string
}

export interface SelectedFile {
  path: string
  staged: boolean
}

export interface TreeLineState {
  repos: string[]
  current: string | null
  openTabs: string[]
  closeTab: (path: string | string[]) => Promise<void>
  moveTab: (from: string, to: string) => void
  status: RepoStatus | null
  commits: CommitInfo[]
  branches: BranchInfo[]
  branchesDetailed: BranchDetail[]
  remoteBranches: RemoteBranchInfo[]
  selectedFile: SelectedFile | null
  diff: string
  hunks: HunkInfo[]
  message: string
  amend: boolean
  commitOpts: CommitOptions
  loading: boolean
  error: string | null
  filter: string
  branchFilter: 'all' | 'current'
  /** Seleção do combo de branches do history (vazio = todos os branches). */
  branchSel: string[]
  logPage: number
  hasMoreCommits: boolean
  loadingMore: boolean
  loadMoreCommits: () => Promise<void>
  sync: SyncState
  syncRepo: string | null
  theme: string
  lang: Lang
  loadRepos: () => Promise<void>
  openDialog: () => Promise<void>
  selectRepo: (path: string) => Promise<void>
  refresh: () => Promise<void>
  /** Recarrega só o status (stage/unstage): evita log/branches/reflog/LFS a cada clique. */
  refreshStatus: () => Promise<void>
  selectFile: (f: SelectedFile | null) => Promise<void>
  setMessage: (m: string) => void
  setAmend: (a: boolean) => void
  setCommitOpts: (patch: Partial<CommitOptions>) => void
  setFilter: (f: string) => void
  setBranchFilter: (f: 'all' | 'current') => Promise<void>
  setBranchSel: (sel: string[]) => Promise<void>
  stageSelected: () => Promise<void>
  unstageSelected: () => Promise<void>
  stageAll: () => Promise<void>
  unstageAll: () => Promise<void>
  fileFilter: string
  setFileFilter: (f: string) => void
  /** Chaves de arquivo marcadas: `${'s'|'u'}:${path}` (staged/unstaged). */
  marked: string[]
  toggleMark: (key: string) => void
  clearMarks: () => void
  stageMarked: () => Promise<void>
  unstageMarked: () => Promise<void>
  doCommit: () => Promise<void>
  doPush: () => Promise<void>
  doPushForce: () => Promise<void>
  doPushPublish: () => Promise<void>
  /** Sem `mode`, usa o padrão do Settings (`usePullPrefs`). */
  doPull: (mode?: PullMode) => Promise<void>
  doFetch: () => Promise<void>
  doRevert: (hash: string) => Promise<void>
  doReset: (ref: string, mode: ResetMode) => Promise<boolean>
  resolveOurs: (path: string) => Promise<void>
  resolveTheirs: (path: string) => Promise<void>
  // Resolvedor de conflito de 3 vias (overlay em tela cheia)
  conflictFiles: ConflictFile[]
  conflictOp: ConflictOp
  conflictIndex: number
  resolverOpen: boolean
  conflictLoading: boolean
  /**
   * Sobe sempre que o overlay reabre ou o `continue` avança para um conflito
   * novo (rebase multi-commit). O componente usa para invalidar o cache de
   * "arquivo já carregado": sem isso ele mostraria os marcadores antigos do
   * mesmo caminho recém-reconflitado.
   */
  conflictEpoch: number
  rerere: boolean
  openResolver: () => Promise<void>
  closeResolver: () => void
  gotoConflictFile: (index: number) => Promise<void>
  /** Resolve o arquivo por um lado e avança para o próximo. */
  resolveConflictBySide: (path: string, side: ConflictSide) => Promise<void>
  /** Salva o resultado editado no editor 3-vias e avança. */
  saveConflictResult: (path: string, content: string, del: boolean) => Promise<void>
  /** Aplica uma escolha a todos os arquivos restantes. */
  resolveAllRemaining: (side: ConflictSide) => Promise<void>
  advanceAfterResolve: (path: string) => Promise<void>
  toggleRerere: (on: boolean) => Promise<void>
  abortCurrentOp: () => Promise<void>
  continueCurrentOp: () => Promise<void>
  skipCurrentOp: () => Promise<void>
  stageHunk: (hunkIndex: number) => Promise<void>
  discardHunk: (hunkIndex: number) => Promise<void>
  stageLines: (hunkIndex: number, lines: number[]) => Promise<void>
  clearSync: () => void
  cancelSync: () => Promise<void>
  setTheme: (t: string) => void
  setLang: (l: Lang) => void
  tr: (key: DictKey, vars?: Record<string, string | number>) => string
  settingsOpen: boolean
  identity: GitIdentity
  identityScope: 'global' | 'local'
  identityEffectiveScope: 'global' | 'local' | 'none'
  identitySaving: boolean
  identityError: string | null
  identitySaved: boolean
  openSettings: () => Promise<void>
  closeSettings: () => void
  setIdentityScope: (s: 'global' | 'local') => void
  saveIdentity: (id: GitIdentity) => Promise<void>
  credHelper: CredentialHelperInfo | null
  setCredHelper: (h: '' | 'libsecret' | 'cache') => Promise<void>
  selectedCommit: string | null
  commitDetail: CommitDetail | null
  commitDiff: string
  selectCommit: (hash: string | null) => Promise<void>
  selectCommitFile: (path: string) => Promise<void>
  menu: ContextMenuState | null
  openMenu: (x: number, y: number, items: MenuItem[]) => void
  closeMenu: () => void
  copyText: (text: string) => Promise<void>
  revealRepoFile: (path: string) => Promise<void>
  revealFullPath: (path: string) => Promise<void>
  removeBookmark: (path: string) => Promise<void>
  discardFile: (path: string, tracked: boolean) => Promise<void>
  dialog: DialogKind | null
  openDlg: (kind: DialogKind) => void
  closeDlg: () => void
  /** Branch que o próximo dialog consome e limpa. */
  refPreset: string | null
  setRefPreset: (p: string | null) => void
  /** Branch alvo do dialog "Set upstream" (sem prompt(), não existe no Electron). */
  upstreamBranch: string | null
  setUpstreamPrompt: (branch: string) => void
  stashes: StashInfo[]
  tags: TagInfo[]
  remotes: RemoteInfo[]
  reflog: ReflogEntry[]
  mergeState: OpState
  rebaseState: OpState
  pickState: OpState
  revertState: OpState
  worktree: WorktreeInfo | null
  lfs: LfsInfo | null
  submodules: SubmoduleInfo[]
  flowInstalled: boolean
  confirmAction: (title: string, message: string, detail: string, ok: string) => Promise<boolean>
  confirmState: ConfirmState | null
  resolveConfirm: (v: boolean) => void
  runOp: (op: (repo: string, lang: Lang) => Promise<unknown>, repo?: string) => Promise<boolean>
  busy: boolean
  cloneRepo: (url: string) => Promise<boolean>
  initRepo: () => Promise<boolean>
  terminalOpen: boolean
  toggleTerminal: () => void
  openTerminalDrawer: () => void
  closeTerminalDrawer: () => void
  // Blame / file-history / compare / paleta
  blame: BlameLine[]
  blameFile: string | null
  blameLoading: boolean
  loadBlame: (path: string, rev?: string) => Promise<void>
  closeBlame: () => void
  fileHistory: FileHistoryEntry[]
  fileHistoryPath: string | null
  fhistLoading: boolean
  loadFileHistory: (path: string) => Promise<void>
  closeFileHistory: () => void
  loadCommitDiffFile: (hash: string, path: string) => Promise<string>
  compareA: string | null
  compareB: string | null
  compare: CompareSummary | null
  compareFile: string | null
  compareDiffText: string
  setCompareEnd: (hash: string) => Promise<void>
  clearCompare: () => void
  selectCompareFile: (path: string) => Promise<void>
  paletteOpen: boolean
  setPalette: (open: boolean) => void
  gotoFileOpen: boolean
  gotoFileList: string[]
  setGoToFileOpen: (open: boolean) => void
  refreshFileIndex: () => Promise<void>
  // Busca de código em todas as branches (Ctrl+Shift+F)
  csQuery: string
  setCsQuery: (q: string) => void
  csOpts: CodeSearchOptions
  setCsOpt: (k: keyof CodeSearchOptions, v: boolean) => void
  csGroups: CodeSearchGroup[]
  csChanges: Record<string, CodeSearchChange | null>
  csLoading: boolean
  csStats: CodeSearchStats | null
  csToken: number
  runCodeSearch: () => Promise<void>
  applyCsProgress: (p: CodeSearchProgress) => void
  cancelCodeSearch: () => Promise<void>
  openCodeResult: (path: string, ref: string, current: boolean) => Promise<void>
  closeCodeSearch: () => void
  resetCodeSearch: () => void
  autoFetchMin: number
  setAutoFetchMin: (min: number) => void
  autoFetchBg: boolean
  setAutoFetchBg: (v: boolean) => void
  shortcuts: Record<ShortcutAction, string>
  setShortcut: (action: ShortcutAction, key: string) => void
  resetShortcuts: () => void
  matchShortcut: (action: ShortcutAction, e: KeyboardEvent | React.KeyboardEvent) => boolean
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  /** Incrementado a cada checkout bem-sucedido: HistoryGraph rola até o HEAD. */
  headPing: number
  checkoutBranch: (name: string) => Promise<boolean>
  checkoutRemote: (remoteBranch: string) => Promise<boolean>
  checkoutTag: (tag: string) => Promise<boolean>
}

export type StoreSet = StoreApi<TreeLineState>['setState']
export type StoreGet = StoreApi<TreeLineState>['getState']
