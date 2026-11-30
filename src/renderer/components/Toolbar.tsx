import {
  Archive,
  ArrowDownUp,
  Bot,
  Cherry,
  Check,
  Download,
  ExternalLink,
  GitBranch,
  GitMerge,
  History,
  Info,
  RefreshCw,
  Repeat,
  Settings,
  Tag,
  Terminal,
  Upload,
  Workflow, Keyboard } from 'lucide-react'
import { dialogOps, useStore } from '../store'
import { opencodeCommand, useAiStore } from '../ai-store'
import { formatShortcut, type ShortcutAction } from '../shortcuts'

// Barra superior padrão SourceTree moderno: mesma ordem e terminologia da
// visão (`01-visao.md` §4.2), arte própria TreeLine com ícones Lucide.
// Anatomia única: 34px de altura, ícone 16px + label; utilitários à direita
// são quadrados 34px só-ícone; contadores em badge; operação em conflito
// ganha dot de atenção âmbar.
export default function Toolbar({ onCommitFocus }: { onCommitFocus: () => void }) {
  const loading = useStore((s) => s.loading)
  const sync = useStore((s) => s.sync)
  const doPush = useStore((s) => s.doPush)
  const doPull = useStore((s) => s.doPull)
  const doFetch = useStore((s) => s.doFetch)
  const busy = sync.phase === 'running'
  const stagedCount = useStore((s) => s.status?.staged.length ?? 0)
  const untrackedCount = useStore((s) => s.status?.untracked.length ?? 0)
  const unstagedCount = useStore((s) => s.status?.unstaged.length ?? 0)
  const toStageCount = unstagedCount + untrackedCount
  const ahead = useStore((s) => s.status?.ahead ?? 0)
  const behind = useStore((s) => s.status?.behind ?? 0)
  const stashCount = useStore((s) => s.stashes.length)
  const mergeBusy = useStore((s) => s.mergeState.inProgress)
  const rebaseBusy = useStore((s) => s.rebaseState.inProgress)
  const pickBusy = useStore((s) => s.pickState.inProgress)
  const openSettings = useStore((s) => s.openSettings)
  const openDlg = useStore((s) => s.openDlg)
  const toggleTerminal = useStore((s) => s.toggleTerminal)
  const openTerminalDrawer = useStore((s) => s.openTerminalDrawer)
  const doPushForce = useStore((s) => s.doPushForce)
  const openMenu = useStore((s) => s.openMenu)
  const current = useStore((s) => s.current)
  const shortcuts = useStore((s) => s.shortcuts)
  const tr = useStore((s) => s.tr)
  const ready = !!current && !busy

  function ActionButton(props: {
    title: string
    disabled?: boolean
    primary?: boolean
    attention?: boolean
    count?: number
    onClick?: () => void
    children: React.ReactNode
  }) {
    return (
      <button
        className={
          'tool-btn' + (props.primary ? ' primary' : '') + (props.attention ? ' attention' : '')
        }
        title={props.title}
        disabled={props.disabled}
        onClick={props.onClick}
      >
        {props.children}
        {(props.count ?? 0) > 0 && <span className="count-badge">{props.count}</span>}
      </button>
    )
  }

  /** "Abrir no Terminal (Ctrl+`)": o atalho atual (respeita remapeamento) no tooltip. */
  function withKey(title: string, action: ShortcutAction): string {
    return `${title} (${formatShortcut(shortcuts[action])})`
  }

  function IconButton(props: { title: string; disabled?: boolean; onClick?: () => void; children: React.ReactNode }) {
    return (
      <button className="tool-btn icon-only" title={props.title} aria-label={props.title} disabled={props.disabled} onClick={props.onClick}>
        {props.children}
      </button>
    )
  }

  return (
    <div className="toolbar" role="toolbar" aria-label="TreeLine" tabIndex={0}>
      <div className="toolbar-group">
        <ActionButton
          title={stagedCount > 0 ? tr('toolbar.commitStaged') : tr('toolbar.commitEmpty')}
          primary={stagedCount > 0 && !busy}
          attention={(stagedCount > 0) || (toStageCount > 0)}
          disabled={!ready}
          count={stagedCount > 0 ? stagedCount : (toStageCount > 0 ? toStageCount : 0)}
          onClick={onCommitFocus}
        >
          <Check size={16} /> <span className="tool-label">{tr('toolbar.commit')}</span>
        </ActionButton>
      </div>
      <span className="toolbar-sep" />
      <div className="toolbar-group">
        <span
          onContextMenu={(e) => {
            e.preventDefault()
            openMenu(e.clientX, e.clientY, [{ label: tr('menu.pushLease'), onClick: () => void doPushForce() }])
          }}
        >
          <ActionButton
            title={ahead > 0 ? tr('toolbar.pushAhead', { n: ahead }) : tr('toolbar.pushTo')}
            primary={ahead > 0 && !busy}
            attention={ahead > 0}
            disabled={!ready}
            count={ahead}
            onClick={() => void doPush()}
          >
            <Upload size={16} /> <span className="tool-label">{sync.op === 'push' && busy ? '…' : tr('toolbar.push')}</span>
          </ActionButton>
        </span>
        <ActionButton
          title={tr('toolbar.pullFrom')}
          disabled={!ready}
          onClick={() => void doPull()}
          primary={behind > 0 && !busy}
          attention={behind > 0}
          count={behind > 0 ? behind : undefined}
        >
          <Download size={16} /> <span className="tool-label">{sync.op === 'pull' && busy ? '…' : tr('toolbar.pull')}</span>
        </ActionButton>
        <ActionButton title={tr('toolbar.fetchFrom')} disabled={!ready} onClick={() => void doFetch()}>
          <RefreshCw size={16} /> <span className="tool-label">{sync.op === 'fetch' && busy ? '…' : loading ? '…' : tr('toolbar.fetch')}</span>
        </ActionButton>
      </div>
      <span className="toolbar-sep" />
      <div className="toolbar-group toolbar-ops">
        <ActionButton title={tr('toolbar.branch')} disabled={!ready} onClick={() => openDlg('branch')}>
          <GitBranch size={16} /> <span className="tool-label">{tr('toolbar.branch')}</span>
        </ActionButton>
        <ActionButton
          title={mergeBusy ? tr('merge.inProg', { f: '' }) : tr('toolbar.merge')}
          disabled={!ready}
          attention={mergeBusy}
          onClick={() => openDlg('merge')}
        >
          <GitMerge size={16} /> <span className="tool-label">{tr('toolbar.merge')}</span>
        </ActionButton>
        <ActionButton title={tr('toolbar.stash')} disabled={!ready} count={stashCount} onClick={() => openDlg('stash')}>
          <Archive size={16} /> <span className="tool-label">{tr('toolbar.stash')}</span>
        </ActionButton>
        <ActionButton title={tr('toolbar.tag')} disabled={!ready} onClick={() => openDlg('tag')}>
          <Tag size={16} /> <span className="tool-label">{tr('toolbar.tag')}</span>
        </ActionButton>
      </div>
      <span className="toolbar-sep" />
      <div className="toolbar-group toolbar-ops">
        <ActionButton
          title={rebaseBusy ? tr('rebase.inProg', { f: '' }) : tr('toolbar.rebase')}
          disabled={!ready}
          attention={rebaseBusy}
          onClick={() => openDlg('rebase')}
        >
          <Repeat size={16} /> <span className="tool-label">{tr('toolbar.rebase')}</span>
        </ActionButton>
        <ActionButton
          title={pickBusy ? tr('pick.inProg') : tr('toolbar.cherryPick')}
          disabled={!ready}
          attention={pickBusy}
          onClick={() => openDlg('pick')}
        >
          <Cherry size={16} /> <span className="tool-label">{tr('toolbar.cherryPick')}</span>
        </ActionButton>
        <ActionButton title={tr('toolbar.gitflow')} disabled={!ready} onClick={() => openDlg('flow')}>
          <Workflow size={16} /> <span className="tool-label">{tr('toolbar.flow')}</span>
        </ActionButton>
      </div>
      <span className="toolbar-sep" />
      <div className="toolbar-group toolbar-right">
        <IconButton title={tr('toolbar.history')} disabled={!ready} onClick={() => openDlg('reflog')}>
          <History size={16} />
        </IconButton>
        <IconButton title={tr('toolbar.syncStatus')} disabled={!ready} onClick={() => openDlg('remotes')}>
          <ArrowDownUp size={16} />
        </IconButton>
        <IconButton title={tr('menu.openPR')} disabled={!ready} onClick={() => void dialogOps.openPR()}>
          <ExternalLink size={16} />
        </IconButton>
      <IconButton title={withKey(tr('toolbar.terminal'), 'terminal')} disabled={!ready} onClick={toggleTerminal}>
        <Terminal size={16} />
      </IconButton>
        <IconButton
          title={tr('toolbar.opencode')}
          disabled={!ready}
          onClick={() => {
            openTerminalDrawer()
            useAiStore.getState().requestTerminalCommand(opencodeCommand(current))
          }}
        >
          <Bot size={16} />
        </IconButton>
        <IconButton title={withKey(tr('keys.title'), 'shortcuts')} disabled={!ready} onClick={() => openDlg('shortcuts')}>
          <Keyboard size={16} />
        </IconButton>
        <IconButton title={tr('about.title')} onClick={() => openDlg('about')}>
          <Info size={16} />
        </IconButton>
        <IconButton title={tr('toolbar.settings')} onClick={() => void openSettings()}>
          <Settings size={16} />
        </IconButton>
      </div>
    </div>
  )
}
