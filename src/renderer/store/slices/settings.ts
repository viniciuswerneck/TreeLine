// Tema, idioma e Settings (identidade do autor e credential helper).
// Slice do store (ver `src/renderer/store.ts`): só move código, sem mudar comportamento.

import type { TreeLineState, StoreGet, StoreSet } from '../types'
import { fail } from '../helpers'
import { t, applyLang } from '../../i18n'
import { applyTheme } from '../../themes'

export const settingsSlice = (set: StoreSet, get: StoreGet) =>
  ({
  setTheme: (themeName) => {
    applyTheme(themeName)
    set({ theme: themeName })
  },

  setLang: (l) => {
    applyLang(l)
    document.title = t(l, 'app.title')
    // Persiste p/ o main (splash + título da janela na próxima abertura).
    void window.treeline.setLang(l).catch(() => undefined)
    // Troca a identidade do `tr` de propósito: componentes assinam `s.tr`,
    // e só re-renderizam quando a referência muda. Sem isso o texto não atualiza.
    set({ lang: l, tr: (key, vars) => t(l, key, vars) })
  },

  tr: (key, vars) => t(get().lang, key, vars),

  settingsOpen: false,
  identity: { name: '', email: '' },
  identityScope: 'global' as 'global' | 'local',
  identityEffectiveScope: 'global' as 'global' | 'local' | 'none',
  identitySaving: false,
  identityError: null,
  identitySaved: false,
  credHelper: null,

  openSettings: async () => {
    set({ settingsOpen: true, identityError: null, identitySaved: false })
    void window.treeline
      .getCredentialHelper()
      .then((info) => set({ credHelper: info }))
      .catch(() => undefined)
    const { current } = get()
    if (current) {
      // `rerere.enabled` é config LOCAL do repo: lê aqui para o Settings não
      // herdar o valor deixado por outra operação/repo (fora de conflito o
      // refresh nem consulta).
      const [eff, rerere] = await Promise.all([
        fail(window.treeline.getEffectiveIdentity(current), (e) => set({ identityError: e })),
        fail(window.treeline.getRerere(current), (e) => set({ error: e }))
      ])
      if (get().current !== current) return
      if (rerere !== null) set({ rerere })
      if (eff !== null) {
        set({ identity: { name: eff.name, email: eff.email }, identityScope: eff.scope === 'local' ? 'local' : 'global', identityEffectiveScope: eff.scope })
        return
      }
    }
    const id = await fail(window.treeline.getIdentity(), (e) => set({ identityError: e }))
    if (id !== null) set({ identity: id, identityScope: 'global', identityEffectiveScope: 'global' })
  },

  closeSettings: () => set({ settingsOpen: false, identityError: null, identitySaved: false }),

  setIdentityScope: (s) => set({ identityScope: s }),

  setCredHelper: async (h) => {
    const ok = await fail(window.treeline.setCredentialHelper(h, get().lang), (e) => set({ error: e }))
    if (ok === null) return
    const info = await fail(window.treeline.getCredentialHelper(), (e) => set({ error: e }))
    if (info !== null) set({ credHelper: info })
  },

  saveIdentity: async (id) => {
    const lang = get().lang
    if (!id.name.trim()) {
      set({ identityError: t(lang, 'settings.nameEmpty') })
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id.email.trim())) {
      set({ identityError: t(lang, 'settings.emailInvalid') })
      return
    }
    set({ identitySaving: true, identityError: null, identitySaved: false })
    const scope = get().identityScope
    const { current } = get()
    const ok =
      scope === 'local' && current
        ? await fail(window.treeline.setRepoIdentity(current, id, get().lang), (e) => set({ identityError: e }))
        : await fail(window.treeline.setIdentity(id, get().lang), (e) => set({ identityError: e }))
    set({ identitySaving: false, identitySaved: ok !== null })
    if (ok !== null) {
      set({ identity: { name: id.name.trim(), email: id.email.trim() }, identityEffectiveScope: scope })
    }
  }
  }) satisfies Partial<TreeLineState>
