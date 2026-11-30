import type { CommitInfo } from '../../shared/types'

export interface GraphFork {
  /** Lane de origem da curva. */
  from: number
  /** Lane de destino da curva. */
  to: number
  /**
   * split: curva sai DO dot para baixo até a lane `to` (merge abrindo lane
   *   nova, ou 2º pai que já tem lane) — cor da lane `to`.
   * join: curva ENTRA no dot vindo de cima — cor da lane `from`. Usada no
   *   steal e no pai que recebe colunas de tips irmãs (estilo SourceTree).
   */
  kind: 'split' | 'join'
}

export interface LaneCommit extends CommitInfo {
  lane: number
  /** Lanes de outros branches que atravessam esta linha na vertical. */
  through: number[]
  /** Curvas de merge/fork que saem do dot para baixo. */
  forks: GraphFork[]
}

/**
 * Lane engine puro-TS (sem I/O, testável com Vitest na Fase 1).
 * Primeiro pai herda a lane; demais pais abrem lanes novas.
 * Lanes de tips já processadas são reaproveitadas; lane que faz merge
 * em lane existente é liberada (evita vazamento de lanes).
 *
 * CONTRATOS:
 * 1. Entrada em ordem filho-antes-do-pai (`git log --topo-order`).
 *    Cada hash sem reserva ativa aloca lane nova — pai listado antes do
 *    filho nunca encontra reserva e abre coluna fantasma.
 * 2. SEMPRE layout sobre a lista completa; filtrar (busca, current-branch)
 *    DEPOIS. Filtrar antes remove elos da cadeia e cada commit restante
 *    vira lane nova (provado: c6,c4,c2 filtrados → lanes 0,1,2).
 * 3. Linha principal reta (estilo GitGraph): pais compartilhados ficam com
 *    o filho da spine (first-parent a partir do HEAD, depois outras tips).
 *    Se um filho fora da spine reservar primeiro, o filho da spine ROUBA
 *    (steal): a lane do outro fecha ali, com join desenhado entrando no
 *    dot por cima, e o trilho lateral NÃO passa disso — igual ao GitGraph.
 * 4. Curvas: split sai do dot para baixo (cor da lane nova); join entra no
 *    dot vindo de cima (cor da lane do branch). Divergência sem merge NÃO
 *    desenha curva no holder — o trilho só passa reto.
 * 5. Tips irmãs (vários filhos do mesmo pai, ex.: PRs do dependabot): cada
 *    uma mantém COLUNA PRÓPRIA até a linha do pai e entra no dot dele por
 *    cima (estilo SourceTree). Nunca dividem coluna — isso as desenharia
 *    como uma corrente de commits que não existe.
 */
export function layoutGraph(commits: CommitInfo[]): LaneCommit[] {
  const byHash = new Map<string, CommitInfo>()
  for (const c of commits) {
    if (!byHash.has(c.hash)) byHash.set(c.hash, c)
  }

  // Tips (sem filhos): HEAD primeiro para a linha principal ficar reta.
  const hasChild = new Set<string>()
  for (const c of commits) {
    for (const p of c.parents) {
      if (byHash.has(p)) hasChild.add(p)
    }
  }
  const headRow = commits.find((c) => c.refs.includes('HEAD'))
  const tips: CommitInfo[] = []
  if (headRow && !hasChild.has(headRow.hash)) tips.push(headRow)
  for (const c of commits) {
    if (!hasChild.has(c.hash) && c !== headRow) tips.push(c)
  }

  // Prioridade de spine: first-parent a partir de cada tip (menor vence).
  // Quem está fora de qualquer spine cai no MAX (comportamento antigo).
  const prio = new Map<string, number>()
  let n = 0
  for (const tip of tips) {
    let cur: CommitInfo | undefined = tip
    while (cur && !prio.has(cur.hash)) {
      prio.set(cur.hash, n++)
      const f: string | undefined = cur.parents[0]
      cur = f ? byHash.get(f) : undefined
    }
  }
  const P = (h: string): number => prio.get(h) ?? Number.MAX_SAFE_INTEGER

  const laneOf = new Map<string, number>()
  /** Colunas extras que descem até o pai (tips irmãs): fecham com join no pai. */
  const extraLanes = new Map<string, number[]>()
  const holder = new Map<string, { lane: number; row: number; prio: number }>()
  const free: number[] = []
  let next = 0
  // Reaproveita a lane livre MAIS À ESQUERDA: colunas de tips irmãs ficam em
  // ordem (1, 2, 3…) e o grafo não "salta" para a direita.
  const take = (): number => {
    if (free.length === 0) return next++
    let k = 0
    for (let j = 1; j < free.length; j++) if ((free[j] as number) < (free[k] as number)) k = j
    return free.splice(k, 1)[0] as number
  }

  interface Interval {
    lane: number
    from: number
    to: number
  }
  const intervals: Interval[] = []
  const openInterval = new Map<string, Interval>()
  const rows: LaneCommit[] = []

  commits.forEach((c, row) => {
    let lane = laneOf.get(c.hash)
    if (lane === undefined) {
      lane = take()
    } else {
      laneOf.delete(c.hash)
      const iv = openInterval.get(c.hash)
      if (iv) {
        iv.to = row
        openInterval.delete(c.hash)
      }
    }

    const forks: GraphFork[] = []
    // Colunas de tips irmãs chegam aqui: entram no dot por cima e liberam.
    const extras = extraLanes.get(c.hash)
    if (extras) {
      extraLanes.delete(c.hash)
      for (const x of extras) {
        const iv = openInterval.get(`${c.hash}#${x}`)
        if (iv) {
          iv.to = row
          openInterval.delete(`${c.hash}#${x}`)
        }
        forks.push({ from: x, to: lane as number, kind: 'join' })
        free.push(x)
      }
    }
    c.parents.forEach((p, i) => {
      const existing = laneOf.get(p)
      if (existing === undefined) {
        const nl = i === 0 ? (lane as number) : take()
        laneOf.set(p, nl)
        holder.set(p, { lane: nl, row, prio: P(c.hash) })
        const iv: Interval = { lane: nl, from: row, to: Number.MAX_SAFE_INTEGER }
        intervals.push(iv)
        openInterval.set(p, iv)
        if (i > 0) forks.push({ from: lane as number, to: nl, kind: 'split' })
      } else if (existing !== lane) {
        const h = holder.get(p)
        if (h && P(c.hash) < h.prio) {
          // STEAL: o filho da spine fica com o pai. A lane do outro fecha
          // aqui: join desenhado entrando NESTE dot por cima, e o trilho
          // lateral não passa disso — igual ao GitGraph.
          laneOf.set(p, lane as number)
          holder.set(p, { lane: lane as number, row, prio: P(c.hash) })
          const iv = openInterval.get(p)
          if (iv) iv.to = row
          const niv: Interval = { lane: lane as number, from: row, to: Number.MAX_SAFE_INTEGER }
          intervals.push(niv)
          openInterval.set(p, niv)
          forks.push({ from: h.lane, to: lane as number, kind: 'join' })
          free.push(h.lane)
        } else if (i === 0) {
          // 1º pai já tem trilho em outra lane (tip irmã): a coluna própria
          // desce reta até a linha do pai e entra nele por cima (join lá).
          const list = extraLanes.get(p) ?? []
          list.push(lane as number)
          extraLanes.set(p, list)
          const iv: Interval = { lane: lane as number, from: row, to: Number.MAX_SAFE_INTEGER }
          intervals.push(iv)
          openInterval.set(`${p}#${lane as number}`, iv)
        } else {
          // 2º pai de merge que já tem trilho: o próximo dot desse trilho É o
          // pai, então a linha de merge sai do dot para baixo e entra nele.
          forks.push({ from: lane as number, to: existing, kind: 'split' })
        }
      }
    })
    if (c.parents.length === 0) {
      free.push(lane as number)
    }

    rows.push({ ...c, lane: lane as number, through: [], forks })
  })

  // Pós-passe: through a partir dos intervalos; lane do join não atravessa
  // a própria linha (a curva cobre a metade de cima, embaixo fecha).
  const bottom = rows.length
  for (const iv of intervals) {
    const to = iv.to === Number.MAX_SAFE_INTEGER ? bottom : iv.to
    for (let r = iv.from + 1; r < to; r++) {
      const row = rows[r]
      if (row && row.lane !== iv.lane && !row.through.includes(iv.lane)) row.through.push(iv.lane)
    }
  }
  for (const r of rows) {
    for (const f of r.forks) {
      if (f.kind === 'join') r.through = r.through.filter((l) => l !== f.from)
    }
  }
  for (const r of rows) r.through.sort((a, b) => a - b)
  return rows
}

/**
 * Lanes que tocam a borda de CIMA da linha (para decidir o que desenhar).
 * Estático (assume continuidade): lane própria + through + from dos joins.
 */
export function topTouches(r: LaneCommit): number[] {
  const s = new Set<number>(r.through)
  s.add(r.lane)
  for (const f of r.forks) if (f.kind === 'join') s.add(f.from)
  return [...s]
}

/**
 * Lanes que tocam a borda de BAIXO da linha: through + própria + to dos splits.
 */
export function bottomTouches(r: LaneCommit): number[] {
  const s = new Set<number>(r.through)
  s.add(r.lane)
  for (const f of r.forks) if (f.kind === 'split') s.add(f.to)
  return [...s]
}
