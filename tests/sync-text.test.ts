// Textos do toast de sync: prefixo de operação repetido e linha útil do stderr.
import { describe, expect, it } from 'vitest'

describe('textos do toast', () => {
  it('dedupeOpPrefix tira a operação repetida, em qualquer idioma', async () => {
    const { dedupeOpPrefix } = await import('../src/renderer/sync-state')
    expect(dedupeOpPrefix('Push falhou: Push recusado: o remoto tem commits')).toBe('Push recusado: o remoto tem commits')
    expect(dedupeOpPrefix('Pull failed: Pull failed: local and remote diverged')).toBe('Pull failed: local and remote diverged')
    expect(dedupeOpPrefix('Fetch falló: fatal: could not read')).toBe('Fetch falló: fatal: could not read')
  })

  it('meaningfulLine pula hint:/To e prefere [rejected]', async () => {
    const { meaningfulLine } = await import('../src/main/git/helpers')
    expect(meaningfulLine('To /tmp/x.git\n ! [rejected] main -> main (fetch first)\nerror: failed to push')).toBe('! [rejected] main -> main (fetch first)')
    expect(meaningfulLine("hint: Diverging branches can't be fast-forwarded\nfatal: Not possible to fast-forward, aborting.")).toBe('fatal: Not possible to fast-forward, aborting.')
  })
})
