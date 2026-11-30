import { describe, expect, it } from 'vitest'
import { paletteMatch } from './match'

describe('paletteMatch', () => {
  it('palavras em qualquer ordem, sem acento e sem caixa', () => {
    expect(paletteMatch('Pull com rebase', 'reb pull')).toBe(true)
    expect(paletteMatch('Configurações', 'configuracoes')).toBe(true)
    expect(paletteMatch('Buscar no código', 'CODIGO')).toBe(true)
    expect(paletteMatch('Push', 'pull')).toBe(false)
    expect(paletteMatch('Qualquer', '   ')).toBe(true)
  })
})
