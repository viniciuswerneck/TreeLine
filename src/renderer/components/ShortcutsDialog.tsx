import { useStore } from '../store'
import { SHORTCUT_LABELS, formatShortcut, type ShortcutAction } from '../shortcuts'
import type { DictKey } from '../i18n'
import Dialog from './Dialog'

/** Teclas fixas (não remapeáveis) que vale a pena descobrir. */
const FIXED: ReadonlyArray<[string, DictKey]> = [
  ['Ctrl+Click', 'keys.compare'],
  ['↑ ↓ / Enter', 'keys.navigate'],
  ['Esc', 'keys.escape']
]

/** Tela de atalhos (Ctrl+/): o mapa atual (com remapeamentos) + teclas fixas. */
export default function ShortcutsDialog() {
  const tr = useStore((s) => s.tr)
  const shortcuts = useStore((s) => s.shortcuts)
  const openSettings = useStore((s) => s.openSettings)
  const closeDlg = useStore((s) => s.closeDlg)
  const actions = Object.keys(SHORTCUT_LABELS) as ShortcutAction[]

  return (
    <Dialog title={tr('keys.title')}>
      <table className="keys-table">
        <tbody>
          {actions.map((a) => (
            <tr key={a}>
              <td>{tr(SHORTCUT_LABELS[a])}</td>
              <td>
                <kbd>{formatShortcut(shortcuts[a])}</kbd>
              </td>
            </tr>
          ))}
          {FIXED.map(([k, label]) => (
            <tr key={k}>
              <td>{tr(label)}</td>
              <td>
                <kbd>{k}</kbd>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="keys-foot">
        <button
          className="tool-btn"
          onClick={() => {
            closeDlg()
            void openSettings()
          }}
        >
          {tr('keys.customize')}
        </button>
      </div>
    </Dialog>
  )
}
