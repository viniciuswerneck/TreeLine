import { useEffect, useState } from 'react'
import { useStore } from '../store'
import Dialog from './Dialog'
import { useUpdate } from '../update-state'
import { isNewerVersion } from '../../shared/version'

/** Dialog Sobre: versão, descrição, licença MIT e créditos. */
export default function AboutDialog() {
  const tr = useStore((s) => s.tr)
  const [version, setVersion] = useState('')
  const [update, setUpdate] = useState<string | null>(null)

  useEffect(() => {
    window.treeline.getVersion().then(setVersion).catch(() => setVersion(''))
  }, [])

  const upd = useUpdate()
  const newer = isNewerVersion(upd.latest, upd.current)
  const checkUpdates = (): void => {
    setUpdate(tr('about.checking'))
    void upd.check(true).then(() => {
      const st = useUpdate.getState()
      if (!st.latest) return setUpdate(tr('about.updateError'))
      // Pedido explícito: o aviso volta mesmo se tinha sido dispensado/ignorado.
      useUpdate.setState({ dismissed: false, skipped: null })
      setUpdate(isNewerVersion(st.latest, st.current) ? tr('about.newVersion', { v: st.latest }) : tr('about.upToDate', { v: st.current }))
    })
  }


  return (
    <Dialog title={tr('about.title')}>
      <div className="about-head">
        <span className="about-logo" aria-hidden="true">
          ≋
        </span>
        <div>
          <div className="about-name">TreeLine{version ? ` ${version}` : ''}</div>
          <div className="muted">{tr('app.title')}</div>
        </div>
      </div>
      <p className="dlg-hint">{tr('about.desc')}</p>
      <div className="dlg-section">{tr('about.license')}</div>
      <pre className="about-license">{tr('about.licenseText')}</pre>
      <p className="muted">{tr('about.credit')}</p>
      <div className="modal-actions">
        <button className="tool-btn" onClick={checkUpdates}>
          {tr('about.checkUpdates')}
        </button>
      </div>
      {update && <p className="muted" style={{ wordBreak: 'break-word' }}>{update}</p>}
      {newer && upd.phase === 'idle' && !upd.managed && (
        <div className="modal-actions">
          <button className="tool-btn primary" onClick={() => void upd.install()}>
            {upd.canSelf ? tr('upd.update') : tr('upd.download')}
          </button>
        </div>
      )}
    </Dialog>
  )
}
