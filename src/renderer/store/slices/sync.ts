// Sincronização com remoto: push/pull/fetch, cancelamento, force-with-lease, publicar, clone e init.
// Slice do store (ver `src/renderer/store.ts`): só move código, sem mudar comportamento.

import type { TreeLineState, StoreGet, StoreSet } from '../types'
import { fail, cleanErr } from '../helpers'
import { t } from '../../i18n'
import type { Lang } from '../../i18n'
import { SYNC_IDLE, syncFail, usePullPrefs } from '../../sync-state'
import type { SyncState } from '../../sync-state'
import type { SyncOp } from '../../../shared/types'

export const SYNC_OP_LABEL: Record<SyncOp, string> = { push: 'Push', pull: 'Pull', fetch: 'Fetch', clone: 'Clone' }

// Sincronização cancelada pelo usuário (4.8): o toast NÃO é zerado na hora do
// cancel — fica "Cancelando…" até a operação de fato encerrar. Se o git não
// morrer (abort falho), o usuário vê que ainda está rodando, em vez de um
// "cancelado" mentiroso.
let pendingCancel: SyncOp | null = null

function cancelledSyncToast(op: SyncOp, lang: Lang): SyncState | null {
  if (pendingCancel !== op) return null
  pendingCancel = null
  return { op, phase: 'success', message: t(lang, 'sync.cancelled', { op: SYNC_OP_LABEL[op] }), actions: [] }
}

export const syncSlice = (set: StoreSet, get: StoreGet) =>
  ({
  doPush: async () => {
    const repo = get().current
    if (!repo || get().sync.phase === 'running') return
    set({ syncRepo: repo, sync: { op: 'push', phase: 'running', message: t(get().lang, 'sync.running', { op: 'Push' }), actions: [] }, error: null })
    const res = await fail(window.treeline.push(repo, get().lang), (e) => {
      // 3.5: toast de sync é por repo — se o usuário trocou de aba, não pinta.
      if (get().current !== repo) return
      const cx = cancelledSyncToast('push', get().lang)
      if (cx) return set({ sync: cx })
      return set({ sync: syncFail('push', e, t(get().lang, 'sync.failed', { op: 'Push', e: cleanErr(e, get().lang) })) })
    })
    if (res !== null) {
      pendingCancel = null
      if (get().current === repo) set({ sync: { op: 'push', phase: 'success', message: res.summary, actions: [] } })
      await get().refresh()
    }
  },

  doPull: async (mode) => {
    const repo = get().current
    if (!repo || get().sync.phase === 'running') return
    set({ syncRepo: repo, sync: { op: 'pull', phase: 'running', message: t(get().lang, 'sync.running', { op: 'Pull' }), actions: [] }, error: null })
    const res = await fail(window.treeline.pull(repo, get().lang, mode ?? usePullPrefs.getState().mode), (e) => {
      void get().refresh() // rebase/merge pode parar em conflito: mostra o estado
      if (get().current !== repo) return
      const cx = cancelledSyncToast('pull', get().lang)
      if (cx) return set({ sync: cx })
      return set({ sync: syncFail('pull', e, t(get().lang, 'sync.failed', { op: 'Pull', e: cleanErr(e, get().lang) })) })
    })
    if (res !== null) {
      pendingCancel = null
      if (get().current === repo) set({ sync: { op: 'pull', phase: 'success', message: res.summary, actions: [] } })
      await get().refresh()
    }
  },

  doFetch: async () => {
    const repo = get().current
    if (!repo || get().sync.phase === 'running') return
    set({ syncRepo: repo, sync: { op: 'fetch', phase: 'running', message: t(get().lang, 'sync.running', { op: 'Fetch' }), actions: [] }, error: null })
    const res = await fail(window.treeline.fetch(repo, get().lang), (e) => {
      if (get().current !== repo) return
      const cx = cancelledSyncToast('fetch', get().lang)
      if (cx) return set({ sync: cx })
      return set({ sync: syncFail('fetch', e, t(get().lang, 'sync.failed', { op: 'Fetch', e: cleanErr(e, get().lang) })) })
    })
    if (res !== null) {
      pendingCancel = null
      if (get().current === repo) set({ sync: { op: 'fetch', phase: 'success', message: res.summary, actions: [] } })
      await get().refresh()
    }
  },

  clearSync: () => set({ sync: SYNC_IDLE, syncRepo: null }),

  cancelSync: async () => {
    const repo = get().current
    const { sync } = get()
    if (!sync.op || sync.phase !== 'running') return
    // Clone pode rodar sem repo aberto (welcome): não exige `current`.
    if (sync.op !== 'clone') {
      if (!repo) return
      // 3.5: cancela só a sync do repo da vez (backup do que rodava antes).
      if (get().syncRepo && get().syncRepo !== repo) return
    }
    const key = SYNC_OP_LABEL[sync.op]
    pendingCancel = sync.op
    set({ sync: { ...sync, message: t(get().lang, 'sync.cancelling') } })
    try {
      await window.treeline.cancelSync(repo ?? '', key)
    } catch {
      /* o timeout mata sozinho */
    }
    // 4.8: NÃO zera o toast aqui — o resultado chega pelo resolve/reject da
    // operação (cancelledSyncToast). Se o abort falhar, o usuário vê que segue.
  },

  doPushForce: async () => {
    // 3.4: repo capturado ANTES da confirmação — force-push nunca cai em
    // outro repo se o usuário trocou de aba enquanto respondia o modal.
    const repo = get().current
    const lang = get().lang
    if (!repo || get().sync.phase === 'running') return
    const ok = await get().confirmAction(
      t(lang, 'pushLease.title'),
      t(lang, 'pushLease.msg'),
      t(lang, 'pushLease.detail'),
      t(lang, 'dlg.push')
    )
    if (!ok) return
    set({ syncRepo: repo, sync: { op: 'push', phase: 'running', message: t(lang, 'sync.running', { op: 'Push' }), actions: [] }, error: null })
    const res = await fail(window.treeline.pushForce(repo, true, lang), (e) => {
      if (get().current !== repo) return
      const cx = cancelledSyncToast('push', get().lang)
      if (cx) return set({ sync: cx })
      return set({ sync: syncFail('push', e, t(get().lang, 'sync.failed', { op: 'Push', e: cleanErr(e, get().lang) })) })
    })
    if (res !== null) {
      pendingCancel = null
      if (get().current === repo) set({ sync: { op: 'push', phase: 'success', message: res.summary, actions: [] } })
      await get().refresh()
    }
  },

  doPushPublish: async () => {
    // 3.4: repo e branch capturados antes da confirmação.
    const repo = get().current
    const lang = get().lang
    const branch = get().status?.branch ?? ''
    if (!repo || get().sync.phase === 'running') return
    const ok = await get().confirmAction(
      t(lang, 'pushPublish.title'),
      t(lang, 'pushPublish.msg', { b: branch }),
      t(lang, 'pushPublish.detail'),
      t(lang, 'dlg.push')
    )
    if (!ok) return
    set({ syncRepo: repo, sync: { op: 'push', phase: 'running', message: t(lang, 'sync.running', { op: 'Push' }), actions: [] }, error: null })
    const res = await fail(window.treeline.pushPublish(repo, lang), (e) => {
      if (get().current !== repo) return
      const cx = cancelledSyncToast('push', get().lang)
      if (cx) return set({ sync: cx })
      return set({ sync: syncFail('push', e, t(get().lang, 'sync.failed', { op: 'Push', e: cleanErr(e, get().lang) })) })
    })
    if (res !== null) {
      pendingCancel = null
      if (get().current === repo) set({ sync: { op: 'push', phase: 'success', message: res.summary, actions: [] } })
      await get().refresh()
    }
  },

  cloneRepo: async (url) => {
    const { lang } = get()
    set({ error: null })
    // 4.4: clone aparece no toast de sync (progresso + botão cancelar) mesmo
    // sem repo aberto — o cancel no main aborta o filho por chave global.
    set({ sync: { op: 'clone', phase: 'running', message: t(lang, 'sync.running', { op: SYNC_OP_LABEL.clone }), actions: [] }, syncRepo: null })
    let target: string | null = null
    try {
      target = await window.treeline.cloneRepo(url, lang)
    } catch (e) {
      const cx = cancelledSyncToast('clone', get().lang)
      if (cx) {
        set({ sync: cx })
        return false
      }
      const detail = cleanErr(e, get().lang)
      set({ error: detail, sync: syncFail('clone', e, t(get().lang, 'sync.failed', { op: 'Clone', e: detail })) })
      return false
    }
    pendingCancel = null
    if (!target) {
      // Usuário fechou o seletor de pasta: limpa o toast, não é erro.
      set({ sync: SYNC_IDLE, syncRepo: null })
      return false
    }
    const name = target.split(/[\\/]/).pop() ?? target
    set({ sync: { op: 'clone', phase: 'success', message: t(get().lang, 'sync.cloned', { name }), actions: [] } })
    await get().selectRepo(target)
    set({ repos: [target, ...get().repos.filter((r) => r !== target)] })
    return true
  },

  initRepo: async () => {
    const { lang } = get()
    set({ error: null })
    let target: string | null = null
    try {
      target = await window.treeline.initRepo(lang)
    } catch (e) {
      set({ error: cleanErr(e, get().lang) })
      return false
    }
    if (!target) return false
    await get().selectRepo(target)
    set({ repos: [target, ...get().repos.filter((r) => r !== target)] })
    return true
  }
  }) satisfies Partial<TreeLineState>
