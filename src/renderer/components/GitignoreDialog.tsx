import { useCallback, useEffect, useState } from 'react'
import { useStore } from '../store'
import { explainGitError } from '../git-errors'
import Dialog, { useDialogRunner } from './Dialog'

/** O textarea só trabalha com LF; o CRLF original volta no save. */
const lf = (s: string | null): string => (s ?? '').replace(/\r\n/g, '\n')

/** Editor do `.gitignore` da raiz. Fechar com mudanças pendentes pede confirmação. */
export default function GitignoreDialog() {
  const tr = useStore((s) => s.tr)
  const confirmAction = useStore((s) => s.confirmAction)
  const runOp = useStore((s) => s.runOp)
  // Repo fixo desde a abertura: salvar nunca atinge outra aba.
  const [repo] = useState(() => useStore.getState().current)
  const { busy, run } = useDialogRunner()
  const [loaded, setLoaded] = useState(false)
  const [disk, setDisk] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [loadError, setLoadError] = useState('')
  const dirty = loaded && text !== lf(disk)

  const load = useCallback(async (): Promise<void> => {
    if (!repo) return
    const { lang } = useStore.getState()
    useStore.setState({ error: null })
    try {
      const raw = await window.treeline.readGitignore(repo, lang)
      setDisk(raw)
      setText(lf(raw))
      setLoadError('')
      setLoaded(true)
    } catch (e) {
      setLoaded(false)
      setLoadError(explainGitError(e, lang))
    }
  }, [repo])

  useEffect(() => {
    void load()
  }, [load])

  const confirmDiscard = async (): Promise<boolean> =>
    !dirty || confirmAction(tr('ignore.discardT'), tr('ignore.discardM'), '', tr('ignore.discardOk'))

  const save = (): Promise<void> =>
    run(() => {
      const crlf = (disk ?? '').includes('\r\n')
      const out = crlf ? text.replace(/\n/g, '\r\n') : text
      return runOp((r, l) => window.treeline.writeGitignore(r, out, disk, l), repo ?? undefined)
    })

  return (
    <Dialog title={tr('ignore.title')} wide beforeClose={confirmDiscard}>
      <p className="dlg-hint">{tr('ignore.hint')}</p>
      {loadError ? (
        <p className="dlg-error">{loadError}</p>
      ) : (
        <textarea
          className="ignore-editor"
          aria-label={tr('ignore.title')}
          value={text}
          disabled={!loaded || busy}
          spellCheck={false}
          placeholder={loaded ? 'node_modules/\n*.log' : tr('dlg.loading')}
          onChange={(e) => setText(e.target.value)}
        />
      )}
      <div className="modal-actions">
        <button
          className="tool-btn"
          disabled={busy}
          onClick={() => void confirmDiscard().then((ok) => (ok ? load() : undefined))}
        >
          {tr('ignore.reload')}
        </button>
        <button className="tool-btn primary" disabled={busy || !dirty} onClick={() => void save()}>
          {busy ? tr('dlg.working') : tr('dlg.save')}
        </button>
      </div>
    </Dialog>
  )
}
