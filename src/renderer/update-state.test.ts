import { describe, expect, it } from 'vitest'
import { showUpdateNotice } from './update-state'

const base = { latest: '0.7.1', current: '0.7.0', skipped: null, dismissed: false, phase: 'idle' as const }

describe('showUpdateNotice', () => {
  it('versão mais nova aparece; igual, ignorada ou dispensada não', () => {
    expect(showUpdateNotice(base)).toBe(true)
    expect(showUpdateNotice({ ...base, latest: '0.7.0' })).toBe(false)
    expect(showUpdateNotice({ ...base, skipped: '0.7.1' })).toBe(false)
    expect(showUpdateNotice({ ...base, dismissed: true })).toBe(false)
    // ignorou a 0.7.1, mas saiu a 0.7.2: volta a avisar
    expect(showUpdateNotice({ ...base, latest: '0.7.2', skipped: '0.7.1' })).toBe(true)
  })

  it('snap/flatpak: o sistema atualiza, sem aviso', () => {
    expect(showUpdateNotice({ ...base, managed: 'snap' })).toBe(false)
    expect(showUpdateNotice({ ...base, managed: 'flatpak' })).toBe(false)
  })

  it('atualização em andamento sempre aparece', () => {
    expect(showUpdateNotice({ ...base, latest: '0.7.0', phase: 'install' })).toBe(true)
  })
})
