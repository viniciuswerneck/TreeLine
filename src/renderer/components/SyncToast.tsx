import { CircleCheck, CircleX, LoaderCircle, X } from 'lucide-react'
import { useEffect } from 'react'
import { useStore } from '../store'
import type { DictKey } from '../i18n'
import type { SyncAction } from '../../shared/sync-errors'

/** Rótulo e dica (tooltip) de cada botão de ação do toast de erro. */
const ACTION_TEXT: Record<SyncAction, { label: DictKey; hint?: DictKey }> = {
  pullRebase: { label: 'sync.actPullRebase', hint: 'sync.actPullRebaseHint' },
  pullMerge: { label: 'sync.actPullMerge', hint: 'sync.actPullMergeHint' },
  pull: { label: 'sync.actPull' },
  pushLease: { label: 'sync.retryLease', hint: 'pushLease.detail' },
  publish: { label: 'sync.retryPublish', hint: 'pushPublish.detail' },
  credentials: { label: 'sync.actCredentials', hint: 'sync.actCredentialsHint' },
  retry: { label: 'sync.actRetry' },
  resolve: { label: 'sync.actResolve' }
}

/**
 * Toast de sincronização: mostra spinner durante Push/Pull/Fetch,
 * resumo do resultado em caso de sucesso e o erro com dismiss manual.
 * O erro traz botões com o próximo passo (Pull com rebase, publicar branch,
 * credenciais…), escolhidos pelo código que o main manda (`syncActionsFor`).
 * Sucesso some sozinho após 5s; erro fica até fechar.
 */
export default function SyncToast() {
  const sync = useStore((s) => s.sync)
  const clearSync = useStore((s) => s.clearSync)
  const cancelSync = useStore((s) => s.cancelSync)
  const tr = useStore((s) => s.tr)

  useEffect(() => {
    if (sync.phase !== 'success') return
    const t = setTimeout(() => clearSync(), 5000)
    return () => clearTimeout(t)
  }, [sync, clearSync])

  if (!sync.op || !sync.phase) return null
  const label = sync.op === 'push' ? tr('toolbar.push') : sync.op === 'pull' ? tr('toolbar.pull') : sync.op === 'clone' ? tr('toolbar.clone') : tr('toolbar.fetch')

  const run = (a: SyncAction): void => {
    const st = useStore.getState()
    const op = sync.op
    clearSync()
    switch (a) {
      case 'pullRebase':
        return void st.doPull('rebase')
      case 'pullMerge':
        return void st.doPull('merge')
      case 'pull':
        return void st.doPull()
      case 'pushLease':
        return void st.doPushForce()
      case 'publish':
        return void st.doPushPublish()
      case 'credentials':
        return void st.openSettings().then(() => {
          // Leva direto à seção de credenciais (o dialog monta no próximo frame).
          requestAnimationFrame(() => document.getElementById('settings-credentials')?.scrollIntoView({ block: 'center' }))
        })
      case 'retry':
        if (op === 'push') return void st.doPush()
        if (op === 'pull') return void st.doPull()
        if (op === 'fetch') return void st.doFetch()
        return
      case 'resolve':
        return void st.openResolver()
    }
  }

  return (
    <div className={`sync-toast ${sync.phase}`} role="status">
      {sync.phase === 'running' && <LoaderCircle size={16} className="spin" />}
      {sync.phase === 'success' && <CircleCheck size={16} className="ok" />}
      {sync.phase === 'error' && <CircleX size={16} className="fail" />}
      <div className="sync-toast-body">
        <strong>{label}</strong>
        <span>{sync.message}</span>
        {sync.phase === 'error' && sync.actions.length > 0 && (
          <div className="sync-toast-actions">
            {sync.actions.map((a, i) => {
              const txt = ACTION_TEXT[a]
              return (
                <button
                  key={a}
                  className={i === 0 ? 'mini-btn primary' : 'mini-btn'}
                  title={txt.hint ? tr(txt.hint) : undefined}
                  onClick={() => run(a)}
                >
                  {tr(txt.label)}
                </button>
              )
            })}
          </div>
        )}
      </div>
      {sync.phase !== 'running' && (
        <button className="sync-toast-close" title={tr('sync.dismiss')} onClick={clearSync}>
          <X size={14} />
        </button>
      )}
      {sync.phase === 'running' && (
        <button className="sync-toast-close" title={tr('sync.cancel')} onClick={() => void cancelSync()}>
          <X size={14} />
        </button>
      )}
    </div>
  )
}
