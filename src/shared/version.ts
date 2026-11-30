// Comparação de versões X.Y.Z (sem I/O; main e renderer).

/** "v0.7.0" / "0.7.0-beta.1" → [0, 7, 0] (pré-release ignorado); null se inválida. */
export function parseVersion(v: string | null | undefined): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec((v ?? '').trim())
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}

/** true quando `latest` é estritamente mais nova que `current`. */
export function isNewerVersion(latest: string | null | undefined, current: string | null | undefined): boolean {
  const a = parseVersion(latest)
  const b = parseVersion(current)
  if (!a || !b) return false
  for (let i = 0; i < 3; i++) {
    if ((a[i] as number) !== (b[i] as number)) return (a[i] as number) > (b[i] as number)
  }
  return false
}

/** Só a página de releases do próprio TreeLine pode ser aberta pelo aviso. */
export const RELEASES_URL = 'https://github.com/viniciuswerneck/TreeLine/releases'

export function isReleaseUrl(url: string): boolean {
  return url === RELEASES_URL || url.startsWith(`${RELEASES_URL}/`)
}

/** Prefixo dos downloads de release do TreeLine (assets do GitHub). */
export const RELEASE_DOWNLOAD_PREFIX = 'https://github.com/viniciuswerneck/TreeLine/releases/download/'

/** Nome do .deb amd64 de uma versão (o mesmo que o electron-builder gera). */
export function debAssetName(version: string): string {
  return `treeline-git-gui_${version}_amd64.deb`
}

/** sha256 de um arquivo no conteúdo do SHA256SUMS (`<hash>  ./<arquivo>`). */
export function shaFor(sums: string, file: string): string | null {
  for (const line of sums.split('\n')) {
    const [hash, name] = line.trim().split(/\s+/)
    if (hash && name && name.replace(/^\.\//, '') === file && /^[0-9a-f]{64}$/.test(hash)) return hash
  }
  return null
}
