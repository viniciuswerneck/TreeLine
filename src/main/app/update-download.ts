// Download do .deb de um release com verificação de sha256 (sem Electron:
// testável direto no Node). Só aceita assets do prefixo de downloads do
// TreeLine; hash diferente do SHA256SUMS = arquivo apagado e erro.

import { createHash } from 'node:crypto'
import { createWriteStream, promises as fsp } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { debAssetName, RELEASE_DOWNLOAD_PREFIX, shaFor } from '../../shared/version'

export async function downloadVerifiedDeb(
  version: string,
  current: string,
  onProgress: (pct: number) => void
): Promise<{ dir: string; file: string }> {
  const ua = { 'User-Agent': `treeline/${current}` }
  const rel = await fetch(`https://api.github.com/repos/viniciuswerneck/TreeLine/releases/tags/v${version}`, {
    headers: { ...ua, Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(15_000)
  })
  if (!rel.ok) throw new Error(`release v${version} não encontrado (${rel.status})`)
  const assets = ((await rel.json()) as { assets?: { name: string; browser_download_url: string; size: number }[] }).assets ?? []
  const pick = (name: string): { url: string; size: number } => {
    const a = assets.find((x) => x.name === name)
    if (!a || !a.browser_download_url.startsWith(RELEASE_DOWNLOAD_PREFIX)) throw new Error(`${name} ausente no release`)
    return { url: a.browser_download_url, size: a.size }
  }
  const debName = debAssetName(version)
  const deb = pick(debName)
  const sumsRes = await fetch(pick('SHA256SUMS').url, { headers: ua, signal: AbortSignal.timeout(15_000) })
  const expected = sumsRes.ok ? shaFor(await sumsRes.text(), debName) : null
  if (!expected) throw new Error('SHA256SUMS sem o .deb')

  const dir = await fsp.mkdtemp(join(tmpdir(), 'treeline-update-'))
  const file = join(dir, debName)
  try {
    const res = await fetch(deb.url, { headers: ua, signal: AbortSignal.timeout(10 * 60_000) })
    if (!res.ok || !res.body) throw new Error(`download falhou (${res.status})`)
    const hash = createHash('sha256')
    const out = createWriteStream(file, { mode: 0o644 })
    let got = 0
    let lastPct = -1
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      hash.update(chunk)
      got += chunk.length
      if (!out.write(chunk)) await new Promise<void>((r) => out.once('drain', () => r()))
      const pct = deb.size ? Math.floor((got / deb.size) * 100) : 0
      if (pct !== lastPct) {
        lastPct = pct
        onProgress(pct)
      }
    }
    await new Promise<void>((resolve, reject) => out.end((err?: Error | null) => (err ? reject(err) : resolve())))
    if (hash.digest('hex') !== expected) throw new Error('checksum não confere — download descartado')
    return { dir, file }
  } catch (e) {
    await fsp.rm(dir, { recursive: true, force: true })
    throw e
  }
}
