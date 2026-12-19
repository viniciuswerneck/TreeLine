// Tipos compartilhados entre main e renderer (via IPC serializável).

export interface FileEntry {
  path: string
  /** Código de 2 letras do porcelain (ex: " M", "M ", "??"). */
  code: string
}

export interface RepoStatus {
  branch: string
  ahead: number
  behind: number
  staged: FileEntry[]
  unstaged: FileEntry[]
  untracked: string[]
  /** Arquivos em conflito (unmerged). */
  conflicted: string[]
  /** Tag exata no HEAD destacado, ou null. */
  detachedTag: string | null
}

export interface CommitInfo {
  hash: string
  parents: string[]
  author: string
  date: string
  message: string
  refs: string[]
}

export interface BranchInfo {
  name: string
  current: boolean
}

/** Branch com upstream e ahead/behind próprios (sidebar). */
export interface BranchDetail extends BranchInfo {
  /** ex: "origin/main" ou null */
  upstream: string | null
  ahead: number
  behind: number
}

/** Branch remoto (origin/main). */
export interface RemoteBranchInfo {
  name: string
  /** ex: "origin" */
  remote: string
  /** Branch padrão do remoto (alvo de `<remote>/HEAD`), quando conhecida. */
  isDefault: boolean
}

export interface CommitOptions {
  signoff?: boolean
  noVerify?: boolean
  allowEmpty?: boolean
  /** `Nome <email>`; vazio = identidade configurada. */
  author?: string
}

/** Alcance da regra criada a partir de um arquivo não rastreado. */
export type IgnoreKind = 'file' | 'ext' | 'folder'

export interface IgnoreResult {
  rule: string
  /** false: a regra já estava no .gitignore. */
  added: boolean
}

/** Um hunk de `git diff --unified=3` (para stage/discard por hunk/linha). */
export interface HunkInfo {
  index: number
  header: string
  oldStart: number
  newStart: number
  lines: string[]
}

/** Linha de `git blame --line-porcelain` (resumo por linha). */
export interface BlameLine {
  line: number
  hash: string
  author: string
  date: string
  content: string
}

/** Entrada de histórico de arquivo (`git log --follow -- <file>`). */
export interface FileHistoryEntry {
  hash: string
  author: string
  date: string
  message: string
  refs?: string
}

/** Linha do plano de rebase interativo. */
export interface RebasePlanEntry {
  hash: string
  message: string
  action: 'pick' | 'reword' | 'edit' | 'squash' | 'fixup' | 'drop'
}

/** Comparação entre dois commits (arquivos + diff por arquivo). */
export interface CompareSummary {
  files: string[]
  stats: FileStat[]
}

/** Custom Action: comando externo configurável (SourceTree-like). */
export interface CustomAction {
  id: string
  name: string
  cmd: string
  /** Argumentos extras; aceitam tokens {{repo}}, {{branch}}, {{file}}, {{commit}} */
  args: string[]
}

/** Contexto para substituição de tokens em custom actions. */
export interface ActionContext {
  repo?: string
  branch?: string
  remoteBranch?: string
  file?: string
  commit?: string
}

/** Resultado de custom action / comando externo. */
export interface ActionResult {
  code: number | null
  output: string
}

/** Modo de reset direto. */
export type ResetMode = 'soft' | 'mixed' | 'hard'

/** Info de worktree/submódulo (gitdir externo). */
export interface WorktreeInfo {
  /** true quando `.git` é arquivo (worktree linkada ou submódulo). */
  linked: boolean
  toplevel: string
}

/** Info Git LFS do repo. */
export interface LfsInfo {
  installed: boolean
  /** .gitattributes menciona filter=lfs */
  tracked: boolean
  files: number
  /** Padrões com filter=lfs em .gitattributes */
  patterns: string[]
}

/** Submódulo (`git submodule status`). */
export interface SubmoduleInfo {
  hash: string
  path: string
  /** ' ' ok, '-' não inicializado, '+' checkout diferente, 'U' conflito */
  state: string
  label: string
}

/** Identidade do autor usada nos commits (git user.name/user.email global). */
export interface GitIdentity {
  name: string
  email: string
}

/** Identidade efetiva: global + override local do repo, se houver. */
export interface EffectiveIdentity extends GitIdentity {
  scope: 'global' | 'local' | 'none'
  globalName: string
  globalEmail: string
}

/** Estado do `credential.helper` do git (segurança de credenciais). */
export interface CredentialHelperInfo {
  /** Helpers configurados (global + system), na ordem do git. */
  current: string[]
  /** `git-credential-libsecret` disponível nesta instalação (keyring). */
  libsecretAvailable: boolean
}

/** Detalhe de um commit para o painel inferior (meta + arquivos tocados). */
export interface CommitDetail extends CommitInfo {
  files: string[]
  committer: string
  stats: FileStat[]
}

/** Linhas de `--numstat`: adições/remoções por arquivo. */
export interface FileStat {
  path: string
  added: number
  deleted: number
}

/** Resultado resumido de Push/Pull/Fetch para exibir no toast. */
export interface SyncResult {
  summary: string
}

/** Entrada do `git stash list`. */
export interface StashInfo {
  /** ex: "stash@{0}" */
  ref: string
  hash: string
  message: string
}

/** Tag local com data de criação. */
export interface TagInfo {
  name: string
  date: string
  /** true quando o HEAD está exatamente nesta tag (checkout destacado). */
  checkedOut: boolean
}

/** Remoto (linha fetch do `git remote -v`). */
export interface RemoteInfo {
  name: string
  url: string
}

/** Entrada do reflog (HEAD). */
export interface ReflogEntry {
  hash: string
  ref: string
  author: string
  date: string
  message: string
}

/** Backup bundle em `.git/treeline-backups`. */
export interface BackupInfo {
  file: string
  date: string
  size: number
}

/** Estado de operação interrompida (merge/rebase/cherry-pick em conflito). */
export interface OpState {
  inProgress: boolean
  /** ref alvo (branch do merge/rebase), quando conhecido */
  target?: string
}

/**
 * Como os dois lados colidiram. Sai do código XY do `status --porcelain=v2`
 * combinado com quais estágios existem no index (`git ls-files -u`):
 * delete/modify NÃO tem stage 2 (deleted-by-them) nem stage 3 (deleted-by-us),
 * e add/add não tem stage 1 (não existia na base).
 */
export type ConflictKind =
  | 'both-modified'
  | 'both-added'
  | 'deleted-by-them'
  | 'deleted-by-us'
  | 'both-deleted'
  | 'submodule'
  | 'binary'

/** Um arquivo em conflito, com o motivo e os rótulos dos dois lados. */
export interface ConflictFile {
  path: string
  /** Código XY cru do porcelain v2 (ex.: "UU", "DU", "AA"). */
  xy: string
  kind: ConflictKind
  /** Rótulo do stage 2 (nosso lado): branch/HEAD, ou rótulo da operação. */
  oursLabel: string
  /** Rótulo do stage 3 (lado deles): ref do MERGE_HEAD, etc. */
  theirsLabel: string
  /** Estágios presentes no index: 1 = base, 2 = ours, 3 = theirs. */
  stages: number[]
  /** Confere se o blob tem byte NUL (não é texto). */
  binary: boolean
}

/** Operação Git interrompida no momento, para a UI rotular os lados. */
export type ConflictOp = 'merge' | 'rebase' | 'cherry-pick' | 'revert' | 'stash' | null

/**
 * Os três lados de um arquivo em conflito, prontos para o parser do renderer
 * (`renderer/lib/conflict3.ts`): `marked` é a saída do
 * `git merge-file --object-id --zdiff3`, que já vem com marcadores e a seção
 * base. `ours`/`theirs` vêm crus para delete/modify, que não tem marcador.
 */
export interface ConflictStages {
  path: string
  kind: ConflictKind
  /** Texto com marcadores do merge-file (vazio em delete/modify e binário). */
  marked: string
  /** Conteúdo do stage 2; null se ausente (deleted-by-them). */
  ours: string | null
  /** Conteúdo do stage 3; null se ausente (deleted-by-us). */
  theirs: string | null
  /** Conteúdo do stage 1 (base); null em add/add. */
  base: string | null
  oursLabel: string
  theirsLabel: string
  binary: boolean
}

/** Qual lado resolver sem abrir o editor (atalho de 1 clique). */
export type ConflictSide = 'ours' | 'theirs' | 'both' | 'both-deleted'

/** Arquivos que um merge traria (preview `HEAD...ref`). */
export interface MergePreview {
  files: string[]
  commits: number
}

/** Tipos de branch do Git-flow. */
export type FlowType = 'feature' | 'release' | 'hotfix'

/** Operação de sincronização com remoto (para o toast de progresso). */
export type SyncOp = 'push' | 'pull' | 'fetch' | 'clone'

/** Uma linha com match na busca de código; [start,end) é a faixa do highlight. */
export interface CodeSearchLine {
  path: string
  line: number
  text: string
  start: number
  end: number
}

/** Último commit que alterou o texto num arquivo (pickaxe `git log -G`). */
export interface CodeSearchChange {
  hash: string
  author: string
  date: string
  subject: string
  /** Ref que contém o commit (`git name-rev`), ex.: "main" ou "origin/x". */
  ref: string | null
}

export interface CodeSearchFile {
  path: string
  total: number
  lines: CodeSearchLine[]
}

/** Resultados agrupados por branch (branch atual = working tree). */
export interface CodeSearchGroup {
  ref: string
  current: boolean
  remote: boolean
  hits: number
  files: CodeSearchFile[]
}

export interface CodeSearchOptions {
  caseSensitive: boolean
  regex: boolean
  remotes: boolean
}

export interface CodeSearchStats {
  totalHits: number
  branches: number
  truncated: boolean
  durationMs: number
  cancelled: boolean
  error: string | null
}

/** Evento incremental enviado do main ao renderer durante a busca. */
export interface CodeSearchProgress {
  token: number
  kind: 'group' | 'change' | 'done'
  group?: CodeSearchGroup
  path?: string
  change?: CodeSearchChange | null
  stats?: CodeSearchStats
}

/**
 * Estado da integração opcional com o opencode (agente CLI). O TreeLine
 * funciona sem ele; quando instalado, sugerimos ativar o assistente.
 */
export interface AiStatus {
  /** `opencode` encontrado no PATH. */
  installed: boolean
  /** Caminho absoluto do binário, ou null. */
  path: string | null
  /** Versão de `opencode --version` (ex.: "1.18.35"), ou null. */
  version: string | null
  /** Config encontrado (opencode.jsonc/json), ou null. */
  configPath: string | null
  /** Modelo padrão do config, se definido (ex.: "anthropic/claude…"). */
  model: string | null
}

/** Estado do servidor embutido `opencode serve` (loopback). */
export interface AiServerStatus {
  running: boolean
  /** Base URL quando rodando (ex.: "http://127.0.0.1:4096"), senão null. */
  url: string | null
  /** PID do processo filho, ou null. */
  pid: number | null
  /** Último erro de start/health, ou null. */
  error: string | null
}

/** Agente do opencode (ex.: `plan` read-only, `build` com escrita). */
export interface AiAgent {
  name: string
  description: string
  /** `primary` (selecionável) ou `subagent`. */
  mode: string
}

/** Um modelo disponível, achatado (provider + modelo). */
export interface AiModel {
  providerID: string
  providerName: string
  modelID: string
  name: string
}

/** Sessão de conversa do opencode. */
export interface AiSessionInfo {
  id: string
  title: string
  directory: string
  created: number
  updated: number
  cost: number
}

/** Parte normalizada de uma mensagem (só o que a UI desenha). */
export type AiPart =
  | { kind: 'text'; id: string; text: string; synthetic?: boolean }
  | { kind: 'reasoning'; id: string; text: string }
  | {
      kind: 'tool'
      id: string
      tool: string
      status: 'pending' | 'running' | 'completed' | 'error'
      title?: string
      detail?: string
    }
  | { kind: 'other'; id: string; type: string }

/** Mensagem normalizada (user/assistant) com partes na ordem de emissão. */
export interface AiMessage {
  id: string
  role: 'user' | 'assistant'
  created: number
  agent?: string
  modelID?: string
  providerID?: string
  cost?: number
  error?: string
  parts: AiPart[]
}

/** Evento do servidor repassado cru ao renderer (campo `type` discrimina). */
export interface AiEvent {
  type: string
  sessionID?: string
  [k: string]: unknown
}

/** Pedido de permissão do agente (gate por modal no renderer). */
export interface AiPermissionRequest {
  id: string
  sessionID: string
  /** Descrição legível da ação pedida (comando/arquivo). */
  title: string
  /** Tipo do pedido (ex.: `bash`, `edit`, `webfetch`). */
  kind: string
  /** Qual endpoint responde o pedido (`permission.asked` vs `permission.v2.asked`). */
  scheme: 'classic' | 'v2'
}

/** Contrato exposto no renderer como `window.treeline`. */
export interface TreeLineAPI {
  listRepos(): Promise<string[]>
  openRepo(): Promise<string | null>
  addRecent(path: string): Promise<string[]>
  getStatus(repo: string): Promise<RepoStatus>
  /** Um ref (branch atual) ou a seleção do combo de branches do history. */
  getLog(repo: string, limit?: number, skip?: number, ref?: string | string[]): Promise<CommitInfo[]>
  getBranches(repo: string): Promise<BranchInfo[]>
  getDiff(repo: string, file: string, staged: boolean, lang?: string): Promise<string>
  getHunks(repo: string, file: string, staged: boolean): Promise<HunkInfo[]>
  stageHunk(repo: string, file: string, staged: boolean, hunkIndex: number, lang?: string): Promise<void>
  discardHunk(repo: string, file: string, staged: boolean, hunkIndex: number, lang?: string): Promise<void>
  stageLines(repo: string, file: string, staged: boolean, hunkIndex: number, lineIndexes: number[], lang?: string): Promise<void>
  stage(repo: string, file: string): Promise<void>
  unstage(repo: string, file: string): Promise<void>
  /** Stage em lote (`git add -A`): 1 processo git em vez de 1 por arquivo. */
  stageAll(repo: string): Promise<void>
  /** Unstage em lote (`git reset -q HEAD`): 1 processo git em vez de N. */
  unstageAll(repo: string): Promise<void>
  /** Stage de uma lista de arquivos: 1 processo git com N pathspecs. */
  stageFiles(repo: string, files: string[]): Promise<void>
  /** Unstage de uma lista de arquivos: 1 processo git com N pathspecs. */
  unstageFiles(repo: string, files: string[]): Promise<void>
  /** Lista todos os arquivos rastreados no HEAD (para índice de busca rápida). */
  getTrackedFiles(repo: string): Promise<string[]>
  /** Busca texto em todas as branches; progresso incremental via onSearchProgress. */
  searchCode(repo: string, query: string, opts: CodeSearchOptions, token: number): Promise<CodeSearchStats>
  /** Cancela uma busca em andamento (mata os processos git filhos). */
  cancelSearch(token: number): Promise<void>
  onSearchProgress(cb: (p: CodeSearchProgress) => void): () => void
  revertCommit(repo: string, hash: string, lang?: string): Promise<void>
  resetTo(repo: string, ref: string, mode: ResetMode, lang?: string): Promise<void>
  resolveOurs(repo: string, file: string, lang?: string): Promise<void>
  resolveTheirs(repo: string, file: string, lang?: string): Promise<void>
  /** Lista os arquivos unmerged com tipo de conflito e rótulos dos dois lados. */
  getConflictFiles(repo: string): Promise<ConflictFile[]>
  /** Os 3 estágios + saída do `merge-file --zdiff3` para o editor 3-vias. */
  getConflictStages(repo: string, file: string): Promise<ConflictStages>
  /** Qual operação está interrompida agora (para rótulos e Continuar certo). */
  getConflictOp(repo: string): Promise<ConflictOp>
  /** Resolve o arquivo inteiro por um lado, com backup bundle antes. */
  resolveConflictSide(repo: string, file: string, side: ConflictSide, lang?: string): Promise<void>
  /** Grava o resultado da resolução 3-vias no worktree e dá stage. */
  applyConflictResult(repo: string, file: string, content: string, del: boolean, lang?: string): Promise<void>
  /** Liga/desliga `rerere.enabled` neste repo (opt-in do usuário). */
  setRerere(repo: string, on: boolean): Promise<void>
  getRerere(repo: string): Promise<boolean>
  pushForce(repo: string, forceLease: boolean, lang?: string): Promise<SyncResult>
  pushPublish(repo: string, lang?: string): Promise<SyncResult>
  cancelSync(repo: string, op: string): Promise<void>
  getBranchesDetailed(repo: string): Promise<BranchDetail[]>
  getRemoteBranches(repo: string): Promise<RemoteBranchInfo[]>
  setUpstream(repo: string, branch: string, upstream: string, lang?: string): Promise<void>
  editRemote(repo: string, name: string, url: string, lang?: string): Promise<void>
  getBlame(repo: string, file: string, rev?: string, lang?: string): Promise<BlameLine[]>
  getFileHistory(repo: string, file: string, limit?: number): Promise<FileHistoryEntry[]>
  getRebasePlan(repo: string, base: string): Promise<RebasePlanEntry[]>
  rebaseInteractive(repo: string, base: string, plan: RebasePlanEntry[], lang?: string, autostash?: boolean): Promise<void>
  compareCommits(repo: string, a: string, b: string, lang?: string): Promise<CompareSummary>
  compareDiff(repo: string, a: string, b: string, file: string, lang?: string): Promise<string>
  openPR(repo: string, lang?: string): Promise<void>
  lfsPull(repo: string, lang?: string): Promise<SyncResult>
  lfsPush(repo: string, lang?: string): Promise<SyncResult>
  lfsTrack(repo: string, pattern: string, lang?: string): Promise<void>
  lfsUntrack(repo: string, pattern: string, lang?: string): Promise<void>
  commit(repo: string, message: string, amend?: boolean, lang?: string, opts?: CommitOptions): Promise<void>
  push(repo: string, lang?: string): Promise<SyncResult>
  /** `mode`: 'ff-only' (padrão) | 'rebase' | 'merge' — ver `shared/sync-errors.ts`. */
  pull(repo: string, lang?: string, mode?: string): Promise<SyncResult>
  fetch(repo: string, lang?: string): Promise<SyncResult>
  getIdentity(): Promise<GitIdentity>
  setIdentity(id: GitIdentity, lang?: string): Promise<void>
  getEffectiveIdentity(repo: string): Promise<EffectiveIdentity>
  getCredentialHelper(): Promise<CredentialHelperInfo>
  /** Checklist da primeira execução (git, identidade, credenciais, ssh-agent). */
  setupCheck(): Promise<import('./setup').SetupCheck>
  setCredentialHelper(helper: '' | 'libsecret' | 'cache', lang?: string): Promise<void>
  setRepoIdentity(repo: string, id: GitIdentity, lang?: string): Promise<void>
  setLang(lang: string): Promise<void>
  getVersion(): Promise<string>
  getCommitDetail(repo: string, hash: string, lang?: string): Promise<CommitDetail>
  getCommitDiff(repo: string, hash: string, file: string): Promise<string>
  reveal(path: string): Promise<void>
  removeRecent(path: string): Promise<string[]>
  discard(repo: string, file: string, tracked: boolean, lang?: string): Promise<void>
  copyText(text: string): Promise<void>
  // Branch
  createBranch(repo: string, name: string, from: string, checkout: boolean, lang?: string): Promise<void>
  checkoutBranch(repo: string, name: string, lang?: string): Promise<void>
  checkoutRemote(repo: string, remoteBranch: string, lang?: string): Promise<void>
  checkoutTag(repo: string, tag: string, lang?: string): Promise<void>
  renameBranch(repo: string, oldName: string, newName: string, lang?: string): Promise<void>
  deleteRemoteBranch(repo: string, remoteBranch: string, lang?: string): Promise<void>
  /** Conteúdo do .gitignore da raiz; null se não existe. */
  readGitignore(repo: string, lang?: string): Promise<string | null>
  /** Recusa se o conteúdo em disco não for mais `expected`. */
  writeGitignore(repo: string, content: string, expected: string | null, lang?: string): Promise<void>
  ignorePath(repo: string, path: string, kind: IgnoreKind, lang?: string): Promise<IgnoreResult>
  deleteBranch(repo: string, name: string, force: boolean, lang?: string): Promise<void>
  // Merge
  getMergeState(repo: string): Promise<OpState>
  mergePreview(repo: string, ref: string): Promise<MergePreview>
  mergeBranch(repo: string, ref: string, noFf: boolean, lang?: string): Promise<void>
  mergeContinue(repo: string, lang?: string): Promise<void>
  abortMerge(repo: string): Promise<void>
  abortStash(repo: string): Promise<void>
  // Stash
  getStashes(repo: string): Promise<StashInfo[]>
  createStash(repo: string, message: string, includeUntracked: boolean, lang?: string): Promise<void>
  applyStash(repo: string, ref: string, lang?: string): Promise<void>
  popStash(repo: string, ref: string, lang?: string): Promise<void>
  dropStash(repo: string, ref: string, lang?: string): Promise<void>
  // Tag
  getTags(repo: string): Promise<TagInfo[]>
  createTag(repo: string, name: string, message: string, commit: string, lang?: string): Promise<void>
  pushTag(repo: string, name: string, lang?: string): Promise<SyncResult>
  deleteTag(repo: string, name: string, remoteToo: boolean, lang?: string): Promise<void>
  // Rebase
  getRebaseState(repo: string): Promise<OpState>
  rebaseOnto(repo: string, ref: string, lang?: string, autostash?: boolean): Promise<void>
  rebaseContinue(repo: string, lang?: string): Promise<void>
  skipRebase(repo: string, lang?: string): Promise<void>
  abortRebase(repo: string): Promise<void>
  // Revert
  getRevertState(repo: string): Promise<OpState>
  abortRevert(repo: string): Promise<void>
  revertContinue(repo: string, lang?: string): Promise<void>
  skipRevert(repo: string, lang?: string): Promise<void>
  // Worktree
  getWorktreeInfo(repo: string): Promise<WorktreeInfo>
  // LFS + Submodules
  getLfsInfo(repo: string): Promise<LfsInfo>
  getSubmodules(repo: string): Promise<SubmoduleInfo[]>
  updateSubmodules(repo: string, lang?: string): Promise<void>
  // Cherry-pick
  getCherryPickState(repo: string): Promise<OpState>
  cherryPick(repo: string, hash: string, lang?: string): Promise<void>
  cherryPickContinue(repo: string, lang?: string): Promise<void>
  skipCherryPick(repo: string, lang?: string): Promise<void>
  abortCherryPick(repo: string): Promise<void>
  // Git-flow
  detectFlow(repo: string): Promise<{ installed: boolean }>
  flowStart(repo: string, type: FlowType, name: string, lang?: string): Promise<string>
  flowFinish(repo: string, type: FlowType, name: string, lang?: string): Promise<void>
  // Terminal
  openTerminal(repo: string, lang?: string): Promise<void>
  // Reflog + Undo
  getReflog(repo: string, limit?: number): Promise<ReflogEntry[]>
  undoToReflog(repo: string, ref: string, lang?: string): Promise<void>
  listBackups(repo: string): Promise<BackupInfo[]>
  restoreBackup(repo: string, file: string, lang?: string): Promise<SyncResult>
  // Remotes
  getRemotes(repo: string): Promise<RemoteInfo[]>
  addRemote(repo: string, name: string, url: string, lang?: string): Promise<void>
  removeRemote(repo: string, name: string, lang?: string): Promise<void>
  cloneRepo(url: string, lang?: string): Promise<string | null>
  initRepo(lang?: string): Promise<string | null>
  // Custom Actions
  getCustomActions(): Promise<CustomAction[]>
  saveCustomAction(a: { id?: string; name: string; cmd: string; args?: string[] }): Promise<CustomAction[]>
  deleteCustomAction(id: string): Promise<CustomAction[]>
  runCustomAction(repo: string, id: string, ctx?: ActionContext, lang?: string): Promise<ActionResult>
  // Updates (GitHub Releases, sem auth)
  /** `managed`: instalado via snap/flatpak (o sistema atualiza; sem aviso no app). */
  checkUpdates(): Promise<{ current: string; latest: string | null; url: string; managed: 'snap' | 'flatpak' | null }>
  /** Abre a página do release (só URLs de releases do TreeLine). */
  openRelease(url: string): Promise<void>
  /** App instalado pelo .deb (pode se atualizar sozinho via pkexec apt). */
  canSelfUpdate(): Promise<boolean>
  /** Baixa o .deb da versão, confere o sha256 e instala (pede a senha via polkit). */
  installUpdate(version: string): Promise<{ installed: string }>
  restartApp(): Promise<void>
  onUpdateProgress(cb: (p: { phase: 'download' | 'verify' | 'install'; pct?: number }) => void): () => void
  // Assistente (opencode) — detecção opcional; o app funciona sem ele
  aiDetect(): Promise<AiStatus>
  /** Sobe o servidor embutido (idempotente) e devolve o estado. */
  aiServerStart(): Promise<AiServerStatus>
  /** Derruba o servidor embutido. */
  aiServerStop(): Promise<AiServerStatus>
  /** Estado atual do servidor (sem subir). */
  aiServerStatus(): Promise<AiServerStatus>
  /** Reinicia o servidor (stop + start). */
  aiServerRestart(): Promise<AiServerStatus>
  /** Agentes disponíveis (primários e subagentes). */
  aiAgents(): Promise<AiAgent[]>
  /** Modelos disponíveis (achatados de todos os providers). */
  aiModels(): Promise<AiModel[]>
  /** Sessões do opencode (todas ou de um diretório). */
  aiSessions(directory?: string): Promise<AiSessionInfo[]>
  /** Cria uma sessão (título/agente/modelo opcionais). */
  aiSessionCreate(directory: string, opts?: { title?: string; agent?: string; model?: { providerID: string; modelID: string } }): Promise<AiSessionInfo>
  /** Remove (aborta) uma sessão. */
  aiSessionDelete(sessionID: string): Promise<void>
  /** Mensagens completas de uma sessão (normalizadas). */
  aiMessages(sessionID: string, directory?: string): Promise<AiMessage[]>
  /** Envia um prompt (assíncrono; a resposta chega por onAiEvent). */
  aiSend(sessionID: string, directory: string, text: string, opts?: { agent?: string; model?: { providerID: string; modelID: string } }): Promise<void>
  /** Interrompe a geração atual. */
  aiAbort(sessionID: string): Promise<void>
  /** Responde um pedido de permissão (gate). */
  aiPermissionReply(sessionID: string, requestID: string, response: 'once' | 'always' | 'reject'): Promise<void>
  /** Assina os eventos do servidor (message.updated, permission.asked, ...). */
  onAiEvent(cb: (ev: AiEvent) => void): () => void
  /** Gera sugestão de mensagem de commit (propose-only; não commita). */
  aiCommitMessage(repo: string, lang?: string): Promise<string>
  /** Revisa as mudanças staged e devolve sugestões (propose-only). */
  aiReviewStaged(repo: string, lang?: string): Promise<string>

  /** Explica um conflito de merge/rebase (propose-only; não escreve no Git). */
  aiExplainConflict(repo: string, file: string, lang?: string): Promise<string>
  termStart(repo: string, cols: number, rows: number): Promise<void>
  termWrite(repo: string, data: string): Promise<void>
  termResize(repo: string, cols: number, rows: number): Promise<void>
  termStop(repo: string): Promise<void>
  termAlive(repo: string): Promise<boolean>
  watchRepo(repo: string): Promise<void>
  unwatchRepo(repo: string): Promise<void>
  onRepoChanged(cb: (repo: string) => void): () => void
  onTermData(cb: (repo: string, data: string) => void): () => void
  onTermExit(cb: (repo: string) => void): () => void
}
