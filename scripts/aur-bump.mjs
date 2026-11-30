// Atualiza build/aur/PKGBUILD para uma release: pkgver, pkgrel=1 e o sha256 do
// .deb lido do SHA256SUMS da release (o mesmo arquivo publicado pelo CI).
// Uso: node scripts/aur-bump.mjs 0.7.0 dist/SHA256SUMS
import { readFileSync, writeFileSync } from 'node:fs'

const [version, sumsPath] = process.argv.slice(2)
if (!/^\d+\.\d+\.\d+$/.test(version ?? '') || !sumsPath) {
  console.error('uso: node scripts/aur-bump.mjs <X.Y.Z> <caminho/SHA256SUMS>')
  process.exit(1)
}
const deb = `treeline-git-gui_${version}_amd64.deb`
const line = readFileSync(sumsPath, 'utf-8')
  .split('\n')
  .find((l) => l.trim().endsWith(deb))
const sha = line?.trim().split(/\s+/)[0]
if (!sha || !/^[0-9a-f]{64}$/.test(sha)) {
  console.error(`sha256 de ${deb} não encontrado em ${sumsPath}`)
  process.exit(1)
}
const file = 'build/aur/PKGBUILD'
const out = readFileSync(file, 'utf-8')
  .replace(/^pkgver=.*$/m, `pkgver=${version}`)
  .replace(/^pkgrel=.*$/m, 'pkgrel=1')
  .replace(/^sha256sums=.*$/m, `sha256sums=('${sha}')`)
writeFileSync(file, out)
console.log(`PKGBUILD -> ${version} (${sha.slice(0, 12)}…)`)
