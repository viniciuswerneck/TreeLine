import { useEffect, useState } from 'react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { useStore } from '../store'
import type { DictKey } from '../i18n'
import { setupIssues, usesPlainStore, type SetupCheck, type SetupIssue } from '../../shared/setup'

const DISMISS_KEY = 'treeline-setup-dismissed'

function loadDismissed(): SetupIssue[] {
  try {
    const v = JSON.parse(localStorage.getItem(DISMISS_KEY) ?? '[]') as unknown
    return Array.isArray(v) ? (v as SetupIssue[]) : []
  } catch {
    return []
  }
}

/** Abre o Settings e rola até a seção de credenciais. */
function openCredentials(): void {
  void useStore
    .getState()
    .openSettings()
    .then(() => requestAnimationFrame(() => document.getElementById('settings-credentials')?.scrollIntoView({ block: 'center' })))
}

/**
 * Checklist da primeira execução: versão do git, autor, credenciais e
 * ssh-agent. `full` (tela inicial) lista tudo com ✓/!; `banner` (repo aberto)
 * aparece só com pendência importante e pode ser dispensado por pendência.
 */
export default function SetupChecklist({ variant }: { variant: 'full' | 'banner' }) {
  const tr = useStore((s) => s.tr)
  const settingsOpen = useStore((s) => s.settingsOpen)
  const [check, setCheck] = useState<SetupCheck | null>(null)
  const [dismissed, setDismissed] = useState<SetupIssue[]>(loadDismissed)

  // Recarrega ao montar e quando o Settings fecha (o usuário pode ter corrigido).
  useEffect(() => {
    if (settingsOpen) return
    let alive = true
    window.treeline
      .setupCheck()
      .then((c) => alive && setCheck(c))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [settingsOpen])

  if (!check) return null
  const issues = setupIssues(check)

  if (variant === 'banner') {
    const open = issues.filter((i) => !dismissed.includes(i) && i !== 'noHelper')
    if (open.length === 0) return null
    const dismiss = (): void => {
      const next = [...new Set([...dismissed, ...open])]
      try {
        localStorage.setItem(DISMISS_KEY, JSON.stringify(next))
      } catch {
        /* ignora */
      }
      setDismissed(next)
    }
    return (
      <div className="setup-banner" role="status">
        <CircleAlert size={16} className="setup-warn" aria-hidden="true" />
        <div className="setup-banner-body">
          {open.map((i) => (
            <span key={i}>{tr(`setup.${i}.short` as DictKey)}</span>
          ))}
        </div>
        {open.includes('identity') && (
          <button className="mini-btn primary" onClick={() => void useStore.getState().openSettings()}>
            {tr('setup.fixIdentity')}
          </button>
        )}
        {open.includes('plainStore') && (
          <button className="mini-btn primary" onClick={openCredentials}>
            {tr('setup.fixCredentials')}
          </button>
        )}
        <button className="mini-btn" title={tr('setup.dismiss')} aria-label={tr('setup.dismiss')} onClick={dismiss}>
          <X size={14} />
        </button>
      </div>
    )
  }

  const row = (ok: boolean | 'info', title: string, detail: string, action?: React.ReactNode): React.ReactNode => (
    <li className="setup-row">
      {ok === 'info' ? (
        <Info size={15} className="setup-info" aria-hidden="true" />
      ) : ok ? (
        <CircleCheck size={15} className="setup-ok" aria-hidden="true" />
      ) : (
        <CircleAlert size={15} className="setup-warn" aria-hidden="true" />
      )}
      <div className="setup-row-body">
        <strong>{title}</strong>
        <span className="muted">{detail}</span>
      </div>
      {action}
    </li>
  )

  const plain = usesPlainStore(check.helpers) || check.plainCredentialsFile
  return (
    <div className="setup-check">
      <div className="dlg-section">{tr('setup.title')}</div>
      <ul>
        {row(check.gitOk, tr('setup.git'), check.gitVersion ? tr('setup.gitVer', { v: check.gitVersion }) : tr('setup.gitMissing'))}
        {row(
          !!(check.name && check.email),
          tr('setup.identity'),
          check.name && check.email ? `${check.name} <${check.email}>` : tr('setup.identity.short'),
          !(check.name && check.email) && (
            <button className="mini-btn primary" onClick={() => void useStore.getState().openSettings()}>
              {tr('setup.fixIdentity')}
            </button>
          )
        )}
        {row(
          !plain && check.helpers.length > 0,
          tr('setup.credentials'),
          plain ? tr('setup.plainStore.long') : check.helpers.length ? check.helpers.join(', ') : tr('setup.noHelper.short'),
          (plain || check.helpers.length === 0) && (
            <button className="mini-btn primary" onClick={openCredentials}>
              {tr('setup.fixCredentials')}
            </button>
          )
        )}
        {row('info', tr('setup.ssh'), tr(`setup.ssh.${check.sshAgent}` as DictKey))}
      </ul>
    </div>
  )
}
