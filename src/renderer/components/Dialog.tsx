import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { useFocusTrap } from '../lib/a11y'

/**
 * Shell dos dialogs de operação: backdrop, Esc/X fecha, erro do store.
 * Sucesso fecha via `run` (só fecha quando a op retorna true).
 * Tab circula dentro (focus trap) e Esc fecha só se este for o overlay de cima.
 */
export default function Dialog({ title, wide, beforeClose, children }: {
  title: string
  wide?: boolean
  /** Guarda de fechamento por Esc/X/backdrop (ex.: rascunho não salvo): false mantém aberto. */
  beforeClose?: () => Promise<boolean>
  children: React.ReactNode
}) {
  const forceClose = useStore((s) => s.closeDlg)
  const error = useStore((s) => s.error)
  const tr = useStore((s) => s.tr)
  const modalRef = useRef<HTMLDivElement>(null)
  useFocusTrap(modalRef)
  const closeDlg = useCallback((): void => {
    if (!beforeClose) forceClose()
    else void beforeClose().then((ok) => { if (ok) forceClose() })
  }, [beforeClose, forceClose])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      // Um confirm ou menu de contexto aberto por cima é quem fecha no Esc.
      const st = useStore.getState()
      if (st.confirmState || st.menu) return
      closeDlg()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeDlg])

  return (
    <div className="modal-backdrop" onClick={closeDlg}>
      <div
        ref={modalRef}
        className={wide ? 'modal wide' : 'modal'}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="modal-x" title={tr('dlg.close')} onClick={closeDlg} aria-label={tr('dlg.close')}>
            <X size={16} />
          </button>
        </div>
        {children}
        {error && <div className="error">{error}</div>}
      </div>
    </div>
  )
}

export function useDialogRunner(): { busy: boolean; run: (fn: () => Promise<boolean>) => Promise<void> } {
  const closeDlg = useStore((s) => s.closeDlg)
  const [busy, setBusy] = useState(false)
  // Ref além do state: um duplo clique no "mesmo tick" vê busy=false no state
  // (setState é assíncrono) e dispararia a op duas vezes.
  const busyRef = useRef(false)
  const run = async (fn: () => Promise<boolean>): Promise<void> => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      if (await fn()) closeDlg()
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  return { busy, run }
}
