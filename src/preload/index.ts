import { contextBridge, ipcRenderer } from 'electron'
import type { TreeLineAPI } from '../shared/types'

// Bridge mínima e tipada. Renderer nunca acessa Node/Electron direto.
const api: TreeLineAPI = {
  listRepos: () => ipcRenderer.invoke('treeline:listRepos'),
  openRepo: () => ipcRenderer.invoke('treeline:openRepo'),
  addRecent: (path: string) => ipcRenderer.invoke('treeline:addRecent', path),
  getStatus: (repo: string) => ipcRenderer.invoke('treeline:getStatus', repo),
  getLog: (repo: string, limit?: number, skip?: number, ref?: string | string[]) => ipcRenderer.invoke('treeline:getLog', repo, limit, skip, ref),
  getBranches: (repo: string) => ipcRenderer.invoke('treeline:getBranches', repo),
  getDiff: (repo: string, file: string, staged: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:getDiff', repo, file, staged, lang),
  getHunks: (repo: string, file: string, staged: boolean) =>
    ipcRenderer.invoke('treeline:getHunks', repo, file, staged),
  stageHunk: (repo: string, file: string, staged: boolean, hunkIndex: number, lang?: string) =>
    ipcRenderer.invoke('treeline:stageHunk', repo, file, staged, hunkIndex, lang),
  discardHunk: (repo: string, file: string, staged: boolean, hunkIndex: number, lang?: string) =>
    ipcRenderer.invoke('treeline:discardHunk', repo, file, staged, hunkIndex, lang),
  stageLines: (repo: string, file: string, staged: boolean, hunkIndex: number, lineIndexes: number[], lang?: string) =>
    ipcRenderer.invoke('treeline:stageLines', repo, file, staged, hunkIndex, lineIndexes, lang),
  revertCommit: (repo: string, hash: string, lang?: string) =>
    ipcRenderer.invoke('treeline:revertCommit', repo, hash, lang),
  resetTo: (repo: string, ref: string, mode: string, lang?: string) =>
    ipcRenderer.invoke('treeline:resetTo', repo, ref, mode, lang),
  resolveOurs: (repo: string, file: string, lang?: string) =>
    ipcRenderer.invoke('treeline:resolveOurs', repo, file, lang),
  resolveTheirs: (repo: string, file: string, lang?: string) =>
    ipcRenderer.invoke('treeline:resolveTheirs', repo, file, lang),
  getConflictFiles: (repo: string) => ipcRenderer.invoke('treeline:getConflictFiles', repo),
  getConflictStages: (repo: string, file: string) => ipcRenderer.invoke('treeline:getConflictStages', repo, file),
  getConflictOp: (repo: string) => ipcRenderer.invoke('treeline:getConflictOp', repo),
  resolveConflictSide: (repo: string, file: string, side: string, lang?: string) =>
    ipcRenderer.invoke('treeline:resolveConflictSide', repo, file, side, lang),
  applyConflictResult: (repo: string, file: string, content: string, del: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:applyConflictResult', repo, file, content, del, lang),
  setRerere: (repo: string, on: boolean) => ipcRenderer.invoke('treeline:setRerere', repo, on),
  getRerere: (repo: string) => ipcRenderer.invoke('treeline:getRerere', repo),
  pushForce: (repo: string, forceLease: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:pushForce', repo, forceLease, lang),
  pushPublish: (repo: string, lang?: string) =>
    ipcRenderer.invoke('treeline:pushPublish', repo, lang),
  cancelSync: (repo: string, op: string) => ipcRenderer.invoke('treeline:cancelSync', repo, op),
  getBranchesDetailed: (repo: string) => ipcRenderer.invoke('treeline:getBranchesDetailed', repo),
  getRemoteBranches: (repo: string) => ipcRenderer.invoke('treeline:getRemoteBranches', repo),
  setUpstream: (repo: string, branch: string, upstream: string, lang?: string) =>
    ipcRenderer.invoke('treeline:setUpstream', repo, branch, upstream, lang),
  editRemote: (repo: string, name: string, url: string, lang?: string) =>
    ipcRenderer.invoke('treeline:editRemote', repo, name, url, lang),
  getBlame: (repo: string, file: string, rev?: string, lang?: string) =>
    ipcRenderer.invoke('treeline:getBlame', repo, file, rev, lang),
  getFileHistory: (repo: string, file: string, limit?: number) =>
    ipcRenderer.invoke('treeline:getFileHistory', repo, file, limit),
  getRebasePlan: (repo: string, base: string) => ipcRenderer.invoke('treeline:getRebasePlan', repo, base),
  rebaseInteractive: (repo: string, base: string, plan: unknown, lang?: string, autostash?: boolean) =>
    ipcRenderer.invoke('treeline:rebaseInteractive', repo, base, plan, lang, autostash),
  compareCommits: (repo: string, a: string, b: string, lang?: string) =>
    ipcRenderer.invoke('treeline:compareCommits', repo, a, b, lang),
  compareDiff: (repo: string, a: string, b: string, file: string, lang?: string) =>
    ipcRenderer.invoke('treeline:compareDiff', repo, a, b, file, lang),
  openPR: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:openPR', repo, lang),
  stage: (repo: string, file: string) => ipcRenderer.invoke('treeline:stage', repo, file),
  unstage: (repo: string, file: string) => ipcRenderer.invoke('treeline:unstage', repo, file),
  stageAll: (repo: string) => ipcRenderer.invoke('treeline:stageAll', repo),
  unstageAll: (repo: string) => ipcRenderer.invoke('treeline:unstageAll', repo),
  stageFiles: (repo: string, files: string[]) => ipcRenderer.invoke('treeline:stageFiles', repo, files),
  unstageFiles: (repo: string, files: string[]) => ipcRenderer.invoke('treeline:unstageFiles', repo, files),
  getTrackedFiles: (repo: string) => ipcRenderer.invoke('treeline:getTrackedFiles', repo),
  searchCode: (repo: string, query: string, opts: import('../shared/types').CodeSearchOptions, token: number) =>
    ipcRenderer.invoke('treeline:searchCode', repo, query, opts, token),
  cancelSearch: (token: number) => ipcRenderer.invoke('treeline:cancelSearch', token),
  onSearchProgress: (cb: (p: import('../shared/types').CodeSearchProgress) => void): (() => void) => {
    const fn = (_e: unknown, p: import('../shared/types').CodeSearchProgress): void => cb(p)
    ipcRenderer.on('treeline:searchProgress', fn)
    return () => ipcRenderer.removeListener('treeline:searchProgress', fn)
  },
  commit: (repo: string, message: string, amend?: boolean, lang?: string, opts?: import('../shared/types').CommitOptions) =>
    ipcRenderer.invoke('treeline:commit', repo, message, amend, lang, opts),
  push: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:push', repo, lang),
  pull: (repo: string, lang?: string, mode?: string) => ipcRenderer.invoke('treeline:pull', repo, lang, mode),
  fetch: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:fetch', repo, lang),
  getCustomActions: () => ipcRenderer.invoke('treeline:getCustomActions'),
  saveCustomAction: (a: unknown) => ipcRenderer.invoke('treeline:saveCustomAction', a),
  deleteCustomAction: (id: string) => ipcRenderer.invoke('treeline:deleteCustomAction', id),
  runCustomAction: (repo: string, id: string, ctx?: unknown, lang?: string) =>
    ipcRenderer.invoke('treeline:runCustomAction', repo, id, ctx, lang),
  getIdentity: () => ipcRenderer.invoke('treeline:getIdentity'),
  setIdentity: (id: { name: string; email: string }, lang?: string) =>
    ipcRenderer.invoke('treeline:setIdentity', id, lang),
  setLang: (lang: string) => ipcRenderer.invoke('treeline:setLang', lang),
  getEffectiveIdentity: (repo: string) => ipcRenderer.invoke('treeline:getEffectiveIdentity', repo),
  getCredentialHelper: () => ipcRenderer.invoke('treeline:getCredentialHelper'),
  setupCheck: () => ipcRenderer.invoke('treeline:setupCheck'),
  setCredentialHelper: (helper: string, lang?: string) => ipcRenderer.invoke('treeline:setCredentialHelper', helper, lang),
  setRepoIdentity: (repo: string, id: { name: string; email: string }, lang?: string) =>
    ipcRenderer.invoke('treeline:setRepoIdentity', repo, id, lang),
  getVersion: () => ipcRenderer.invoke('treeline:getVersion'),
  checkUpdates: () => ipcRenderer.invoke('treeline:checkUpdates'),
  openRelease: (url: string) => ipcRenderer.invoke('treeline:openRelease', url),
  canSelfUpdate: () => ipcRenderer.invoke('treeline:canSelfUpdate'),
  installUpdate: (version: string) => ipcRenderer.invoke('treeline:installUpdate', version),
  restartApp: () => ipcRenderer.invoke('treeline:restartApp'),
  onUpdateProgress: (cb: (p: { phase: 'download' | 'verify' | 'install'; pct?: number }) => void) => {
    const fn = (_e: unknown, p: { phase: 'download' | 'verify' | 'install'; pct?: number }): void => cb(p)
    ipcRenderer.on('treeline:updateProgress', fn)
    return () => ipcRenderer.removeListener('treeline:updateProgress', fn)
  },
  aiDetect: () => ipcRenderer.invoke('treeline:aiDetect'),
  aiServerStart: () => ipcRenderer.invoke('treeline:aiServerStart'),
  aiServerStop: () => ipcRenderer.invoke('treeline:aiServerStop'),
  aiServerStatus: () => ipcRenderer.invoke('treeline:aiServerStatus'),
  aiServerRestart: () => ipcRenderer.invoke('treeline:aiServerRestart'),
  aiAgents: () => ipcRenderer.invoke('treeline:aiAgents'),
  aiModels: () => ipcRenderer.invoke('treeline:aiModels'),
  aiSessions: (directory?: string) => ipcRenderer.invoke('treeline:aiSessions', directory),
  aiSessionCreate: (directory: string, opts?: { title?: string; agent?: string; model?: { providerID: string; modelID: string } }) =>
    ipcRenderer.invoke('treeline:aiSessionCreate', directory, opts),
  aiSessionDelete: (sessionID: string) => ipcRenderer.invoke('treeline:aiSessionDelete', sessionID),
  aiMessages: (sessionID: string, directory?: string) =>
    ipcRenderer.invoke('treeline:aiMessages', sessionID, directory),
  aiSend: (sessionID: string, directory: string, text: string, opts?: { agent?: string; model?: { providerID: string; modelID: string } }) =>
    ipcRenderer.invoke('treeline:aiSend', sessionID, directory, text, opts),
  aiAbort: (sessionID: string) => ipcRenderer.invoke('treeline:aiAbort', sessionID),
  aiPermissionReply: (sessionID: string, requestID: string, response: 'once' | 'always' | 'reject') =>
    ipcRenderer.invoke('treeline:aiPermissionReply', sessionID, requestID, response),
  onAiEvent: (cb: (ev: import('../shared/types').AiEvent) => void): (() => void) => {
    const fn = (_e: unknown, ev: import('../shared/types').AiEvent): void => cb(ev)
    ipcRenderer.on('treeline:aiEvent', fn)
    return () => ipcRenderer.removeListener('treeline:aiEvent', fn)
  },
  aiCommitMessage: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:aiCommitMessage', repo, lang),
  aiReviewStaged: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:aiReviewStaged', repo, lang),
  aiExplainConflict: (repo: string, file: string, lang?: string) =>
    ipcRenderer.invoke('treeline:aiExplainConflict', repo, file, lang),
  getCommitDetail: (repo: string, hash: string) => ipcRenderer.invoke('treeline:getCommitDetail', repo, hash),
  getCommitDiff: (repo: string, hash: string, file: string) =>
    ipcRenderer.invoke('treeline:getCommitDiff', repo, hash, file),
  reveal: (path: string) => ipcRenderer.invoke('treeline:reveal', path),
  removeRecent: (path: string) => ipcRenderer.invoke('treeline:removeRecent', path),
  discard: (repo: string, file: string, tracked: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:discard', repo, file, tracked, lang),
  copyText: (text: string) => ipcRenderer.invoke('treeline:copyText', text),
  createBranch: (repo: string, name: string, from: string, checkout: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:createBranch', repo, name, from, checkout, lang),
  checkoutBranch: (repo: string, name: string, lang?: string) =>
    ipcRenderer.invoke('treeline:checkoutBranch', repo, name, lang),
  checkoutRemote: (repo: string, remoteBranch: string, lang?: string) =>
    ipcRenderer.invoke('treeline:checkoutRemote', repo, remoteBranch, lang),
  checkoutTag: (repo: string, tag: string, lang?: string) =>
    ipcRenderer.invoke('treeline:checkoutTag', repo, tag, lang),
  renameBranch: (repo: string, oldName: string, newName: string, lang?: string) =>
    ipcRenderer.invoke('treeline:renameBranch', repo, oldName, newName, lang),
  deleteRemoteBranch: (repo: string, remoteBranch: string, lang?: string) =>
    ipcRenderer.invoke('treeline:deleteRemoteBranch', repo, remoteBranch, lang),
  readGitignore: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:readGitignore', repo, lang),
  writeGitignore: (repo: string, content: string, expected: string | null, lang?: string) =>
    ipcRenderer.invoke('treeline:writeGitignore', repo, content, expected, lang),
  ignorePath: (repo: string, path: string, kind: import('../shared/types').IgnoreKind, lang?: string) =>
    ipcRenderer.invoke('treeline:ignorePath', repo, path, kind, lang),
  deleteBranch: (repo: string, name: string, force: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:deleteBranch', repo, name, force, lang),
  getMergeState: (repo: string) => ipcRenderer.invoke('treeline:getMergeState', repo),
  mergePreview: (repo: string, ref: string) => ipcRenderer.invoke('treeline:mergePreview', repo, ref),
  mergeBranch: (repo: string, ref: string, noFf: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:mergeBranch', repo, ref, noFf, lang),
  mergeContinue: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:mergeContinue', repo, lang),
  abortMerge: (repo: string) => ipcRenderer.invoke('treeline:abortMerge', repo),
  abortStash: (repo: string) => ipcRenderer.invoke('treeline:abortStash', repo),
  getStashes: (repo: string) => ipcRenderer.invoke('treeline:getStashes', repo),
  createStash: (repo: string, message: string, includeUntracked: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:createStash', repo, message, includeUntracked, lang),
  applyStash: (repo: string, ref: string, lang?: string) =>
    ipcRenderer.invoke('treeline:applyStash', repo, ref, lang),
  popStash: (repo: string, ref: string, lang?: string) =>
    ipcRenderer.invoke('treeline:popStash', repo, ref, lang),
  dropStash: (repo: string, ref: string, lang?: string) =>
    ipcRenderer.invoke('treeline:dropStash', repo, ref, lang),
  getTags: (repo: string) => ipcRenderer.invoke('treeline:getTags', repo),
  createTag: (repo: string, name: string, message: string, commit: string, lang?: string) =>
    ipcRenderer.invoke('treeline:createTag', repo, name, message, commit, lang),
  pushTag: (repo: string, name: string, lang?: string) =>
    ipcRenderer.invoke('treeline:pushTag', repo, name, lang),
  deleteTag: (repo: string, name: string, remoteToo: boolean, lang?: string) =>
    ipcRenderer.invoke('treeline:deleteTag', repo, name, remoteToo, lang),
  getRebaseState: (repo: string) => ipcRenderer.invoke('treeline:getRebaseState', repo),
  rebaseOnto: (repo: string, ref: string, lang?: string, autostash?: boolean) =>
    ipcRenderer.invoke('treeline:rebaseOnto', repo, ref, lang, autostash),
  getRevertState: (repo: string) => ipcRenderer.invoke('treeline:getRevertState', repo),
  abortRevert: (repo: string) => ipcRenderer.invoke('treeline:abortRevert', repo),
  revertContinue: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:revertContinue', repo, lang),
  skipRevert: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:skipRevert', repo, lang),
  getWorktreeInfo: (repo: string) => ipcRenderer.invoke('treeline:getWorktreeInfo', repo),
  getLfsInfo: (repo: string) => ipcRenderer.invoke('treeline:getLfsInfo', repo),
  getSubmodules: (repo: string) => ipcRenderer.invoke('treeline:getSubmodules', repo),
  updateSubmodules: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:updateSubmodules', repo, lang),
  rebaseContinue: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:rebaseContinue', repo, lang),
  skipRebase: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:skipRebase', repo, lang),
  abortRebase: (repo: string) => ipcRenderer.invoke('treeline:abortRebase', repo),
  getCherryPickState: (repo: string) => ipcRenderer.invoke('treeline:getCherryPickState', repo),
  cherryPick: (repo: string, hash: string, lang?: string) =>
    ipcRenderer.invoke('treeline:cherryPick', repo, hash, lang),
  cherryPickContinue: (repo: string, lang?: string) =>
    ipcRenderer.invoke('treeline:cherryPickContinue', repo, lang),
  skipCherryPick: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:skipCherryPick', repo, lang),
  abortCherryPick: (repo: string) => ipcRenderer.invoke('treeline:abortCherryPick', repo),
  detectFlow: (repo: string) => ipcRenderer.invoke('treeline:detectFlow', repo),
  flowStart: (repo: string, type: string, name: string, lang?: string) =>
    ipcRenderer.invoke('treeline:flowStart', repo, type, name, lang),
  flowFinish: (repo: string, type: string, name: string, lang?: string) =>
    ipcRenderer.invoke('treeline:flowFinish', repo, type, name, lang),
  openTerminal: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:openTerminal', repo, lang),
  getReflog: (repo: string, limit?: number) => ipcRenderer.invoke('treeline:getReflog', repo, limit),
  undoToReflog: (repo: string, ref: string, lang?: string) =>
    ipcRenderer.invoke('treeline:undoToReflog', repo, ref, lang),
  listBackups: (repo: string) => ipcRenderer.invoke('treeline:listBackups', repo),
  restoreBackup: (repo: string, file: string, lang?: string) =>
    ipcRenderer.invoke('treeline:restoreBackup', repo, file, lang),
  getRemotes: (repo: string) => ipcRenderer.invoke('treeline:getRemotes', repo),
  addRemote: (repo: string, name: string, url: string, lang?: string) =>
    ipcRenderer.invoke('treeline:addRemote', repo, name, url, lang),
  removeRemote: (repo: string, name: string, lang?: string) =>
    ipcRenderer.invoke('treeline:removeRemote', repo, name, lang),
  cloneRepo: (url: string, lang?: string) => ipcRenderer.invoke('treeline:cloneRepo', url, lang),
  initRepo: (lang?: string) => ipcRenderer.invoke('treeline:initRepo', lang),
  termStart: (repo: string, cols: number, rows: number) =>
    ipcRenderer.invoke('treeline:termStart', repo, cols, rows),
  termWrite: (repo: string, data: string) => ipcRenderer.invoke('treeline:termWrite', repo, data),
  termResize: (repo: string, cols: number, rows: number) =>
    ipcRenderer.invoke('treeline:termResize', repo, cols, rows),
  termStop: (repo: string) => ipcRenderer.invoke('treeline:termStop', repo),
termAlive: (repo: string) => ipcRenderer.invoke('treeline:termAlive', repo),
  watchRepo: (repo: string) => ipcRenderer.invoke('treeline:watchRepo', repo),
  unwatchRepo: (repo: string) => ipcRenderer.invoke('treeline:unwatchRepo', repo),
  onRepoChanged: (cb: (repo: string) => void): () => void => {
    const fn = (_e: unknown, repo: string): void => cb(repo)
    ipcRenderer.on('treeline:changed', fn)
    return () => ipcRenderer.removeListener('treeline:changed', fn)
  },
  onTermData: (cb: (repo: string, data: string) => void): () => void => {
    const fn = (_e: unknown, repo: string, data: string): void => cb(repo, data)
    ipcRenderer.on('treeline:termData', fn)
    return () => ipcRenderer.removeListener('treeline:termData', fn)
  },
  onTermExit: (cb: (repo: string) => void): () => void => {
    const fn = (_e: unknown, repo: string): void => cb(repo)
    ipcRenderer.on('treeline:termExit', fn)
    return () => ipcRenderer.removeListener('treeline:termExit', fn)
  },
  lfsPull: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:lfsPull', repo, lang),
  lfsPush: (repo: string, lang?: string) => ipcRenderer.invoke('treeline:lfsPush', repo, lang),
  lfsTrack: (repo: string, pattern: string, lang?: string) => ipcRenderer.invoke('treeline:lfsTrack', repo, pattern, lang),
  lfsUntrack: (repo: string, pattern: string, lang?: string) => ipcRenderer.invoke('treeline:lfsUntrack', repo, pattern, lang),
}

contextBridge.exposeInMainWorld('treeline', api)
