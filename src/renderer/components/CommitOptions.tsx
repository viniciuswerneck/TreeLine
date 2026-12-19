import { ChevronUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'

/**
 * Botão "Opções" da barra de commit: signoff, no-verify, commit vazio e autor.
 * O contador no botão deixa visível que há opção ligada com o painel fechado.
 */
export default function CommitOptions() {
  const tr = useStore((s) => s.tr)
  const opts = useStore((s) => s.commitOpts)
  const setOpts = useStore((s) => s.setCommitOpts)
  // Âncora `fixed` calculada ao abrir: o painel inferior tem overflow e cortaria.
  const [pos, setPos] = useState<{ right: number; bottom: number } | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const open = pos !== null
  const active = [opts.signoff, opts.noVerify, opts.allowEmpty, opts.author?.trim()].filter(Boolean).length

  useEffect(() => {
    if (!open) return
    const close = (): void => setPos(null)
    const onDown = (e: MouseEvent): void => {
      if (!rootRef.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      close()
      btnRef.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const toggle = (): void => {
    const r = btnRef.current?.getBoundingClientRect()
    setPos(open || !r ? null : { right: window.innerWidth - r.right, bottom: window.innerHeight - r.top + 6 })
  }

  const check = (key: 'signoff' | 'noVerify' | 'allowEmpty', flag: string): React.ReactNode => (
    <label className="commit-opt">
      <input type="checkbox" checked={!!opts[key]} onChange={(e) => setOpts({ [key]: e.target.checked })} />
      <span>
        {tr(`copt.${key}`)} <code>{flag}</code>
        <small>{tr(`copt.${key}H`)}</small>
      </span>
    </label>
  )

  return (
    <div ref={rootRef}>
      <button ref={btnRef} className="mini-btn" aria-haspopup="dialog" aria-expanded={open} onClick={toggle}>
        {tr('copt.title')}{active > 0 ? ` (${active})` : ''} <ChevronUp size={12} />
      </button>
      {pos && (
        <div className="ctx-menu commit-opts" role="dialog" aria-label={tr('copt.title')} style={pos}>
          {check('signoff', '--signoff')}
          {check('noVerify', '--no-verify')}
          {check('allowEmpty', '--allow-empty')}
          <label className="field">
            <span>{tr('copt.author')}</span>
            <input
              value={opts.author ?? ''}
              spellCheck={false}
              placeholder={tr('copt.authorPh')}
              onChange={(e) => setOpts({ author: e.target.value })}
            />
          </label>
        </div>
      )}
    </div>
  )
}
