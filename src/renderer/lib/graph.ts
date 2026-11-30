import type { CommitInfo } from '../../shared/types'

export interface GraphFork {
  /** Lane de origem da curva. */
  from: number
  /** Lane de destino da curva. */
  to: number
  /**
   * split: curva sai DO dot para baixo até a lane `to` (merge abrindo lane
   *   nova, ou 2º pai que já tem lane) — cor da lane `to`.
   * join: steal — curva ENTRA no dot vindo de cima — cor da lane `from`.
   * close: o 1º pai já está reservado em outra lane (ex.: tips irmãs do
   *   dependabot saindo do mesmo commit): a lane própria ACABA no dot e a
   *   curva desce até o trilho `to`, que leva direto ao pai — cor de `from`.
   */
  kind: 'split' | 'join' | 'close'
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
 *    dot vindo de cima (cor da lane do branch); close desce do dot até o
 *    trilho que já leva ao 1º pai e a lane própria termina no dot.
 *    Divergência sem merge NÃO desenha curva no holder — o trilho só passa reto.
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
  const holder = new Map<string, { lane: number; row: number; prio: number }>()
  const free: number[] = []
  let next = 0
  const take = (): number => {
    if (free.length > 0) return free.pop() as number
    return next++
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
        } else {
          // O pai já tem trilho em `existing` e o próximo dot desse trilho É
          // o pai: a curva sai deste dot PARA BAIXO e entra no trilho. Antes
          // era 'join' (por cima), o que ligava tips irmãs numa corrente falsa.
          // 1º pai: a lane própria acaba aqui (close). Demais: linha de merge.
          forks.push({ from: lane as number, to: existing, kind: i === 0 ? 'close' : 'split' })
          if (i === 0) free.push(lane as number)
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

/** true quando a lane própria continua abaixo do dot (há 1º pai e ele não foi
 * entregue a outro trilho via `close`). */
export function laneContinuesDown(r: LaneCommit): boolean {
  return r.parents.length > 0 && !r.forks.some((f) => f.kind === 'close')
}

/**
 * Lanes que tocam a borda de BAIXO da linha: through + própria (se continua)
 * + `to` dos splits/closes.
 */
export function bottomTouches(r: LaneCommit): number[] {
  const s = new Set<number>(r.through)
  if (laneContinuesDown(r)) s.add(r.lane)
  for (const f of r.forks) if (f.kind === 'split' || f.kind === 'close') s.add(f.to)
  return [...s]
}
