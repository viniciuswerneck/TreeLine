import { useState } from 'react'
import { CloudDownload, FolderGit2, FolderOpen, FolderPlus, GitBranch } from 'lucide-react'
import { useStore } from '../store'
import AiSuggestion from './AiSuggestion'
import SetupChecklist from './SetupChecklist'

const MAX_RECENT = 8

function baseName(p: string): string {
  return p.split(/[\\/]/).filter(Boolean).pop() ?? p
}

/**
 * Tela inicial (sem repo aberto): os três caminhos de quem chega — abrir uma
 * pasta, clonar uma URL ou criar um repo — mais os repositórios recentes
 * (bookmarks), que sem repo aberto não aparecem em lugar nenhum (a sidebar
 * só existe com repo).
 */
export default function Welcome() {
  const tr = useStore((s) => s.tr)
  const repos = useStore((s) => s.repos)
  const error = useStore((s) => s.error)
  const openDialog = useStore((s) => s.openDialog)
  const selectRepo = useStore((s) => s.selectRepo)
  const cloneRepo = useStore((s) => s.cloneRepo)
  const initRepo = useStore((s) => s.initRepo)
  const syncRunning = useStore((s) => s.sync.phase === 'running')
  const [cloneOpen, setCloneOpen] = useState(false)
  const [url, setUrl] = useState('')

  const doClone = (): void => {
    const u = url.trim()
    if (!u || syncRunning) return
    void cloneRepo(u)
  }

  return (
    <div className="welcome">
      <GitBranch size={40} color="var(--accent)" />
      <h1>{tr('app.welcome')}</h1>
      <p>{tr('app.welcomeHint')}</p>

      <div className="welcome-actions">
        <button className="welcome-card" onClick={() => void openDialog()}>
          <FolderOpen size={20} />
          <span>{tr('app.openRepo')}</span>
          <small>{tr('app.openRepoSub')}</small>
        </button>
        <button className={cloneOpen ? 'welcome-card active' : 'welcome-card'} aria-expanded={cloneOpen} onClick={() => setCloneOpen((v) => !v)}>
          <CloudDownload size={20} />
          <span>{tr('app.cloneRepo')}</span>
          <small>{tr('app.cloneRepoSub')}</small>
        </button>
        <button className="welcome-card" onClick={() => void initRepo()}>
          <FolderPlus size={20} />
          <span>{tr('app.initRepo')}</span>
          <small>{tr('app.initRepoSub')}</small>
        </button>
      </div>

      {cloneOpen && (
        <form
          className="welcome-clone"
          onSubmit={(e) => {
            e.preventDefault()
            doClone()
          }}
        >
          <input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={tr('remotes.cloneUrlPh')}
            aria-label={tr('app.cloneRepo')}
            spellCheck={false}
          />
          <button type="submit" className="tool-btn primary" disabled={!url.trim() || syncRunning}>
            {syncRunning ? tr('dlg.working') : tr('dlg.clone')}
          </button>
        </form>
      )}
      {cloneOpen && <p className="welcome-note">{tr('app.cloneHint')}</p>}

      {error && (
        <div className="error welcome-error" role="alert">
          {error}
        </div>
      )}

      {repos.length > 0 && (
        <div className="welcome-recent">
          <div className="dlg-section">{tr('app.recent')}</div>
          <ul>
            {repos.slice(0, MAX_RECENT).map((r) => (
              <li key={r}>
                <button title={r} onClick={() => void selectRepo(r)}>
                  <FolderGit2 size={15} />
                  <span className="welcome-recent-name">{baseName(r)}</span>
                  <span className="welcome-recent-path">{r}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <SetupChecklist variant="full" />
      <AiSuggestion />
    </div>
  )
}
