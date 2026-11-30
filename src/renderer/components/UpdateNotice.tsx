import { ArrowUpCircle, LoaderCircle, X } from 'lucide-react'
import { useStore } from '../store'
import { showUpdateNotice, useUpdate } from '../update-state'

/** Aviso de nova versão: Atualizar (instala sozinho no .deb) / Novidades / Ignorar. */
export default function UpdateNotice() {
  const tr = useStore((s) => s.tr)
  const u = useUpdate()
  if (!showUpdateNotice(u)) return null

  const busy = u.phase === 'download' || u.phase === 'verify' || u.phase === 'install'
  let text = tr('upd.available', { v: u.latest ?? '', c: u.current })
  if (u.phase === 'download') text = tr('upd.downloading', { p: u.pct })
  if (u.phase === 'verify') text = tr('upd.verifying')
  if (u.phase === 'install') text = tr('upd.installing')
  if (u.phase === 'done') text = tr('upd.done', { v: u.latest ?? '' })
  if (u.phase === 'error') text = u.error === 'auth-cancelled' ? tr('upd.authCancelled') : tr('upd.error', { e: u.error })

  return (
    <div className={`update-notice ${u.phase}`} role="status" aria-live="polite">
      {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <ArrowUpCircle size={16} aria-hidden="true" />}
      <span className="update-text">{text}</span>
      {u.phase === 'download' && (
        <span className="update-bar" aria-hidden="true">
          <span style={{ transform: `scaleX(${u.pct / 100})` }} />
        </span>
      )}
      {(u.phase === 'idle' || u.phase === 'error') && (
        <>
          <button className="mini-btn primary" onClick={() => void u.install()}>
            {u.canSelf ? (u.phase === 'error' ? tr('upd.retry') : tr('upd.update')) : tr('upd.download')}
          </button>
          <button className="mini-btn" onClick={u.openPage}>
            {tr('upd.notes')}
          </button>
          {u.phase === 'idle' && (
            <button className="mini-btn" onClick={u.skip}>
              {tr('upd.skip')}
            </button>
          )}
        </>
      )}
      {u.phase === 'done' && (
        <button className="mini-btn primary" onClick={u.restart}>
          {tr('upd.restart')}
        </button>
      )}
      {!busy && (
        <button className="mini-btn" title={tr('upd.later')} aria-label={tr('upd.later')} onClick={u.dismiss}>
          <X size={14} />
        </button>
      )}
    </div>
  )
}
