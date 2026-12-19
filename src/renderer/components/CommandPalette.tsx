import { useEffect, useMemo, useRef, useState } from 'react'
import type { CustomAction } from '../../shared/types'
import { dialogOps, useStore } from '../store'
import { opencodeCommand, useAiStore } from '../ai-store'
import { useFocusTrap } from '../lib/a11y'
import { formatShortcut, type ShortcutAction } from '../shortcuts'
import { paletteMatch } from '../lib/match'

interface PalCmd {
  /** id estável quando o label pode repetir (custom actions). */
  id?: string
  label: string
  hint: string
  /** Atalho mostrado à direita (mapa atual, respeita remapeamento). */
  keys?: ShortcutAction
  run: () => void | Promise<unknown>
}


/** Paleta de comandos (Ctrl+K): sync, dialogs, PR, terminal, settings, refresh. */
export default function CommandPalette() {
  const paletteOpen = useStore((s) => s.paletteOpen)
  const setPalette = useStore((s) => s.setPalette)
  const openDlg = useStore((s) => s.openDlg)
  const doPush = useStore((s) => s.doPush)
  const doPull = useStore((s) => s.doPull)
  const doFetch = useStore((s) => s.doFetch)
  const doPushForce = useStore((s) => s.doPushForce)
  const stageAll = useStore((s) => s.stageAll)
  const unstageAll = useStore((s) => s.unstageAll)
  const refresh = useStore((s) => s.refresh)
  const openSettings = useStore((s) => s.openSettings)
  const toggleTerminal = useStore((s) => s.toggleTerminal)
  const toggleSidebar = useStore((s) => s.toggleSidebar)
  const current = useStore((s) => s.current)
  const tr = useStore((s) => s.tr)
  const shortcuts = useStore((s) => s.shortcuts)
  const openRepoDialog = useStore((s) => s.openDialog)

  const [filter, setFilter] = useState('')
  const [index, setIndex] = useState(0)
  const [custom, setCustom] = useState<CustomAction[]>([])
  const palRef = useRef<HTMLDivElement>(null)
  useFocusTrap(palRef, paletteOpen)

  useEffect(() => {
    if (paletteOpen) {
      setFilter('')
      setIndex(0)
      window.treeline.getCustomActions().then(setCustom).catch(() => setCustom([]))
    }
  }, [paletteOpen])

  // Ctrl+K/Cmd+K vem do handler central em `App.tsx` (matchShortcut('palette'),
  // remapeável pelo usuário). Não registrar outro aqui: o toggle rodaria duas
  // vezes e a paleta nunca fecharia.

  const runCustom = (id: string): void => {
    const st = useStore.getState()
    if (!st.current) return
    void window.treeline
      .runCustomAction(st.current, id, {
        repo: st.current,
        branch: st.status?.branch || undefined,
        file: st.selectedFile?.path || undefined,
        commit: st.selectedCommit || undefined
      })
      .catch(() => undefined)
  }

  const commands: PalCmd[] = useMemo(
    () => [
      { label: tr('pal.push'), hint: 'sync', run: doPush },
      { label: tr('pal.pull'), hint: 'sync', run: doPull },
      { label: tr('pal.fetch'), hint: 'sync', run: doFetch },
      { label: tr('menu.pushLease'), hint: 'sync', run: doPushForce },
      { label: tr('det.stageAll'), hint: 'stage', run: stageAll },
      { label: tr('det.unstageAll'), hint: 'stage', run: unstageAll },
      { label: tr('pal.branch'), hint: 'dialog', run: () => openDlg('branch') },
      { label: tr('pal.merge'), hint: 'dialog', run: () => openDlg('merge') },
      { label: tr('pal.stash'), hint: 'dialog', run: () => openDlg('stash') },
      { label: tr('pal.tag'), hint: 'dialog', run: () => openDlg('tag') },
      { label: tr('pal.rebase'), hint: 'dialog', run: () => openDlg('rebase') },
      { label: tr('pal.cherryPick'), hint: 'dialog', run: () => openDlg('pick') },
      { label: tr('pal.flow'), hint: 'dialog', run: () => openDlg('flow') },
      { label: tr('pal.reflog'), hint: 'dialog', run: () => openDlg('reflog') },
      { label: tr('pal.remotes'), hint: 'dialog', run: () => openDlg('remotes') },
      { label: tr('pal.reset'), hint: 'dialog', run: () => openDlg('reset') },
      { label: tr('pal.rebaseInteractive'), hint: 'dialog', run: () => openDlg('rebaseInteractive') },
      // Sem repo aberto não há .gitignore para editar.
      ...(current ? [{ label: tr('pal.gitignore'), hint: 'dialog', run: () => openDlg('gitignore') }] : []),
      { label: tr('pal.codeSearch'), hint: 'dialog', keys: 'codeSearch', run: () => openDlg('codeSearch') },
      { label: tr('pal.gotoFile'), hint: 'view', keys: 'gotoFile', run: () => useStore.getState().setGoToFileOpen(true) },
      { label: tr('pal.openPR'), hint: 'remote', run: dialogOps.openPR },
      { label: tr('pal.terminal'), hint: 'view', keys: 'terminal', run: toggleTerminal },
      {
        label: tr('pal.opencode'),
        hint: 'ai',
        run: () => {
          useStore.getState().openTerminalDrawer()
          useAiStore.getState().requestTerminalCommand(opencodeCommand(useStore.getState().current))
        }
      },
      { label: tr('pal.about'), hint: 'view', run: () => openDlg('about') },
      { label: tr('pal.toggleSidebar'), hint: 'view', keys: 'sidebar', run: toggleSidebar },
      { label: tr('keys.title'), hint: 'view', keys: 'shortcuts', run: () => openDlg('shortcuts') },
      { label: tr('app.openRepo'), hint: 'repo', run: openRepoDialog },
      { label: tr('pal.customActions'), hint: 'view', run: () => openDlg('custom') },
      ...custom.map((a) => ({ id: `custom:${a.id}`, label: `▶ ${a.name}`, hint: 'custom', run: () => runCustom(a.id) })),
      { label: tr('pal.settings'), hint: 'view', run: openSettings },
      { label: tr('common.refresh'), hint: 'view', keys: 'refresh', run: refresh }
    ],
    [current, custom, doFetch, doPull, doPush, doPushForce, openDlg, openRepoDialog, openSettings, refresh, stageAll, toggleSidebar, toggleTerminal, tr, unstageAll]
  )

  const filtered = useMemo(() => {
    return commands.filter((c) => paletteMatch(c.label, filter))
  }, [commands, filter])

  const exec = (cmd: PalCmd | undefined): void => {
    if (!cmd) return
    setPalette(false)
    void cmd.run()
  }

  if (!paletteOpen) return null

  return (
    <div className="palette-backdrop" onClick={() => setPalette(false)}>
      <div
        ref={palRef}
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="palette"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          placeholder={tr('pal.ph')}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value)
            setIndex(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setIndex((i) => (filtered.length === 0 ? 0 : (i + 1) % filtered.length))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setIndex((i) => (filtered.length === 0 ? 0 : (i - 1 + filtered.length) % filtered.length))
            } else if (e.key === 'Enter') {
              exec(filtered[index])
            } else if (e.key === 'Escape') {
              if (filter) {
                e.preventDefault()
                setFilter('')
                setIndex(0)
              } else {
                setPalette(false)
              }
            }
          }}
        />
        {filtered.length === 0 ? (
          <p className="muted">{tr('pal.empty')}</p>
        ) : (
          <div className="palette-list">
            {filtered.map((cmd, i) => (
              <button
                key={cmd.id ?? cmd.label}
                className={i === index ? 'palette-item active' : 'palette-item'}
                onClick={() => exec(cmd)}
                onMouseEnter={() => setIndex(i)}
              >
                <span>{cmd.label}</span>
                <span className="palette-meta">
                  {cmd.keys && <kbd>{formatShortcut(shortcuts[cmd.keys])}</kbd>}
                  <span className="muted">{cmd.hint}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
