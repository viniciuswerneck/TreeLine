import { describe, expect, it } from 'vitest'
import type { CommitInfo } from '../src/shared/types'
import { bottomTouches, layoutGraph, type LaneCommit } from '../src/renderer/lib/graph'

function c(hash: string, parents: string[] = [], refs: string[] = []): CommitInfo {
  return { hash, parents, author: 'T', date: '2026-01-01', message: hash, refs }
}

describe('layoutGraph', () => {
  it('linear usa lane 0 em tudo (anti-staircase)', () => {
    const rows = layoutGraph([c('c5', ['c4']), c('c4', ['c3']), c('c3', ['c2']), c('c2', ['c1']), c('c1')])
    expect(rows.map((r) => r.lane)).toEqual([0, 0, 0, 0, 0])
  })

  it('fork puro abre lane nova e join fecha', () => {
    // c3 tem 2 filhos? não — fork: b sai de c1, merge de volta em c4
    const rows = layoutGraph([
      c('c4', ['c3', 'b2'], ['main']),
      c('b2', ['b1']),
      c('b1', ['c1']),
      c('c3', ['c1']),
      c('c1')
    ])
    const lanes = new Set(rows.map((r) => r.lane))
    expect(lanes.size).toBeGreaterThan(1)
    expect(lanes.size).toBeLessThanOrEqual(3)
    // último commit volta para lane baixa (sem vazamento)
    expect(rows[rows.length - 1]?.lane).toBe(0)
  })

  it('merge commit tem dot maior (2 pais)', () => {
    const rows = layoutGraph([c('m', ['a', 'b']), c('a'), c('b')])
    expect(rows[0]?.parents.length).toBe(2)
  })

  it('lista vazia não quebra', () => {
    expect(layoutGraph([])).toEqual([])
  })

  it('root sem pais não abre lane fantasma', () => {
    const rows = layoutGraph([c('solo')])
    expect(rows[0]?.lane).toBe(0)
    expect(rows[0]?.through).toEqual([])
    expect(rows[0]?.forks).toEqual([])
  })

  it('through/forks são arrays válidos', () => {
    const rows = layoutGraph([c('c4', ['c3', 'b1']), c('b1', ['c1']), c('c3', ['c1']), c('c1')])
    for (const r of rows) {
      expect(Array.isArray(r.through)).toBe(true)
      expect(Array.isArray(r.forks)).toBe(true)
      for (const f of r.forks) {
        expect(['split', 'join']).toContain(f.kind)
      }
    }
  })

  it('join entra por cima (steal fecha trilho lateral)', () => {
    const rows = layoutGraph([
      c('c4', ['c3', 'b1'], ['HEAD', 'main']),
      c('b1', ['c1']),
      c('c3', ['c1']),
      c('c1')
    ])
    const joins = rows.flatMap((r) => r.forks.filter((f) => f.kind === 'join'))
    expect(joins.length).toBeGreaterThan(0)
  })

  it('tips irmãs (dependabot): cada uma tem coluna própria até o pai (estilo SourceTree)', () => {
    // HEAD e 3 branches saem do mesmo pai `base` (já reservado pela spine).
    const rows = layoutGraph([
      c('head', ['base'], ['HEAD', 'main']),
      c('d1', ['base'], ['origin/d1']),
      c('d2', ['base'], ['origin/d2']),
      c('d3', ['base'], ['origin/d3']),
      c('base')
    ])
    const [head, d1, d2, d3, base] = rows
    expect(head?.lane).toBe(0)
    // Lanes distintas: nenhuma tip continua na coluna de outra (sem corrente falsa).
    const lanes = [d1, d2, d3].map((r) => r?.lane)
    expect(new Set(lanes).size).toBe(3)
    expect(lanes).not.toContain(0)
    // Tips não desenham curva na própria linha: a coluna desce reta…
    for (const r of [d1, d2, d3]) expect(r?.forks).toEqual([])
    expect(bottomTouches(d1 as LaneCommit)).toContain(d1?.lane)
    expect(d3?.through).toEqual(expect.arrayContaining([0, d1?.lane, d2?.lane]))
    // …e entra no dot do pai por cima.
    expect(base?.lane).toBe(0)
    expect(base?.forks).toEqual(lanes.map((l) => ({ from: l, to: 0, kind: 'join' })))
    expect(base?.through).toEqual([])
  })

  it('lanes das tips são liberadas no pai e reaproveitadas abaixo', () => {
    const rows = layoutGraph([
      c('head', ['base'], ['HEAD', 'main']),
      c('d1', ['base']),
      c('base', ['root']),
      c('x', ['root']),
      c('root')
    ])
    expect(rows[1]?.lane).toBe(1)
    expect(rows[3]?.lane).toBe(1) // reaproveita a coluna liberada em `base`
  })

  it('merge cujo 2º pai já tem lane desenha a curva para baixo (não por cima)', () => {
    const rows = layoutGraph([
      c('tip', ['b1'], ['HEAD', 'feat']),
      c('m', ['a', 'b1'], ['main']),
      c('b1', ['base']),
      c('a', ['base']),
      c('base')
    ])
    const m = rows.find((r) => r.hash === 'm')
    expect(m?.forks).toEqual([{ from: m?.lane, to: rows[0]?.lane, kind: 'split' }])
  })
})
