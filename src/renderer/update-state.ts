// Estado do aviso de nova versão + atualização pelo próprio app.
// Fora do store principal: só o aviso, o Sobre e o Settings usam.

import { create } from 'zustand'
import { isNewerVersion } from '../shared/version'

const ENABLED_KEY = 'treeline-update-check'
const SKIP_KEY = 'treeline-update-skip'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, v: string | null): void {
  try {
    if (v === null) localStorage.removeItem(key)
    else localStorage.setItem(key, v)
  } catch {
    /* ignora */
  }
}

export type UpdatePhase = 'idle' | 'download' | 'verify' | 'install' | 'done' | 'error'

interface UpdateState {
  /** Checar ao abrir (Settings; padrão ligado). */
  enabled: boolean
  setEnabled: (on: boolean) => void
  current: string
  latest: string | null
  url: string
  /** Instalado pelo .deb: o botão "Atualizar" instala sozinho. */
  canSelf: boolean
  /** Snap/Flatpak: o sistema atualiza — sem aviso nem botão. */
  managed: 'snap' | 'flatpak' | null
  skipped: string | null
  dismissed: boolean
  phase: UpdatePhase
  pct: number
  error: string
  check: (force?: boolean) => Promise<void>
  install: () => Promise<void>
  skip: () => void
  dismiss: () => void
  openPage: () => void
  restart: () => void
}

export const useUpdate = create<UpdateState>((set, get) => ({
  enabled: read(ENABLED_KEY) !== 'false',
  setEnabled: (on) => {
    write(ENABLED_KEY, on ? 'true' : 'false')
    set({ enabled: on })
  },
  current: '',
  latest: null,
  url: '',
  canSelf: false,
  managed: null,
  skipped: read(SKIP_KEY),
  dismissed: false,
  phase: 'idle',
  pct: 0,
  error: '',
  check: async (force) => {
    if (!force && !get().enabled) return
    const [info, canSelf] = await Promise.all([
      window.treeline.checkUpdates().catch(() => null),
      window.treeline.canSelfUpdate().catch(() => false)
    ])
    if (!info) return
    set({ current: info.current, latest: info.latest, url: info.url, canSelf, managed: info.managed ?? null })
  },
  install: async () => {
    const { latest, canSelf, phase } = get()
    if (!latest || phase === 'download' || phase === 'verify' || phase === 'install') return
    if (!canSelf) return get().openPage()
    set({ phase: 'download', pct: 0, error: '' })
    const off = window.treeline.onUpdateProgress((p) => set({ phase: p.phase, pct: p.pct ?? get().pct }))
    try {
      await window.treeline.installUpdate(latest)
      set({ phase: 'done' })
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e)
      set({ phase: 'error', error: m.slice(m.lastIndexOf('Error: ') + (m.includes('Error: ') ? 7 : 0)) })
    } finally {
      off()
    }
  },
  skip: () => {
    const v = get().latest
    write(SKIP_KEY, v)
    set({ skipped: v })
  },
  dismiss: () => set({ dismissed: true }),
  openPage: () => void window.treeline.openRelease(get().url),
  restart: () => void window.treeline.restartApp()
}))

/** O aviso aparece: versão mais nova, não ignorada nem dispensada — ou uma atualização em andamento. */
export function showUpdateNotice(s: Pick<UpdateState, 'latest' | 'current' | 'skipped' | 'dismissed' | 'phase'> & { managed?: UpdateState['managed'] }): boolean {
  if (s.phase !== 'idle') return true
  if (s.managed) return false
  return isNewerVersion(s.latest, s.current) && s.latest !== s.skipped && !s.dismissed
}
