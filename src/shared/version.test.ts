import { describe, expect, it } from 'vitest'
import { debAssetName, isNewerVersion, isReleaseUrl, parseVersion, shaFor } from './version'

describe('version', () => {
  it('parse', () => {
    expect(parseVersion('v0.7.0')).toEqual([0, 7, 0])
    expect(parseVersion('1.2.3-beta.1')).toEqual([1, 2, 3])
    expect(parseVersion('lixo')).toBeNull()
    expect(parseVersion(null)).toBeNull()
  })

  it('compara numericamente (0.10 > 0.9)', () => {
    expect(isNewerVersion('0.7.1', '0.7.0')).toBe(true)
    expect(isNewerVersion('0.10.0', '0.9.9')).toBe(true)
    expect(isNewerVersion('1.0.0', '0.99.99')).toBe(true)
    expect(isNewerVersion('0.7.0', '0.7.0')).toBe(false)
    expect(isNewerVersion('0.6.17', '0.7.0')).toBe(false)
    expect(isNewerVersion(null, '0.7.0')).toBe(false)
  })

  it('só abre a página de releases do TreeLine', () => {
    expect(isReleaseUrl('https://github.com/viniciuswerneck/TreeLine/releases/tag/v0.7.1')).toBe(true)
    expect(isReleaseUrl('https://github.com/viniciuswerneck/TreeLine/releases')).toBe(true)
    expect(isReleaseUrl('https://evil.example/releases')).toBe(false)
    expect(isReleaseUrl('https://github.com/viniciuswerneck/TreeLine/releases.evil.com')).toBe(false)
  })
})

describe('assets do release', () => {
  it('sha do .deb no SHA256SUMS', () => {
    const sums = `${'a'.repeat(64)}  ./TreeLine-0.7.1.AppImage\n${'b'.repeat(64)}  ./treeline-git-gui_0.7.1_amd64.deb\n`
    expect(shaFor(sums, debAssetName('0.7.1'))).toBe('b'.repeat(64))
    expect(shaFor(sums, debAssetName('0.7.2'))).toBeNull()
    expect(shaFor('zzz  ./treeline-git-gui_0.7.1_amd64.deb', debAssetName('0.7.1'))).toBeNull()
  })
})
