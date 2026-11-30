// Check de atualização: compara a versão do pacote com o último release no
// GitHub. Sem telemetria: 1 GET anônimo à API de releases — ao abrir o app (se
// "Avisar sobre novas versões" estiver ligado no Settings) ou pelo botão do Sobre.

import { app, ipcMain, shell } from 'electron'
import { execFile } from 'node:child_process'
import { promises as fsp } from 'node:fs'
import { isReleaseUrl, RELEASES_URL } from '../../shared/version'
import { downloadVerifiedDeb } from './update-download'

/** Snap/Flatpak: quem atualiza é o snapd/flatpak — o app não oferece update. */
function managedBy(): 'snap' | 'flatpak' | null {
  return process.env.SNAP ? 'snap' : process.env.FLATPAK_ID ? 'flatpak' : null
}

ipcMain.handle('treeline:checkUpdates', async () => {
  const current = app.getVersion()
  const managed = managedBy()
  try {
    const res = await fetch('https://api.github.com/repos/viniciuswerneck/TreeLine/releases/latest', {
      headers: { 'User-Agent': `treeline/${current}`, Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(10_000)
    })
    if (!res.ok) return { current, latest: null, url: '', managed }
    const json = (await res.json()) as { tag_name?: string; html_url?: string }
    const url = json.html_url && isReleaseUrl(json.html_url) ? json.html_url : RELEASES_URL
    return { current, latest: json.tag_name?.replace(/^v/, '') ?? null, url, managed }
  } catch {
    return { current, latest: null, url: '', managed }
  }
})

/** Abre a página do release no navegador — só URLs de releases do TreeLine. */
ipcMain.handle('treeline:openRelease', async (_event, url: unknown) => {
  const target = typeof url === 'string' && isReleaseUrl(url) ? url : RELEASES_URL
  await shell.openExternal(target)
})

// ---- Atualização pelo próprio app (instalação via .deb) ----
// Fluxo: assets do release vX.Y.Z → baixa SHA256SUMS + .deb (só do prefixo de
// downloads do TreeLine) → confere o sha256 → `pkexec apt-get install -y` (o
// polkit pede a senha do usuário; nada de senha passa pelo app) → reiniciar.

const INSTALL_DIR = '/opt/TreeLine/'

/** Instalado pelo .deb (binário em /opt/TreeLine e pacote registrado no dpkg). */
function installedFromDeb(): Promise<boolean> {
  if (process.platform !== 'linux' || process.arch !== 'x64' || !process.execPath.startsWith(INSTALL_DIR)) {
    return Promise.resolve(false)
  }
  return new Promise((resolve) => {
    execFile('dpkg-query', ['-W', '-f=${Status}', 'treeline-git-gui'], { timeout: 5000 }, (err, out) =>
      resolve(!err && /install ok installed/.test(String(out)))
    )
  })
}

ipcMain.handle('treeline:canSelfUpdate', () => installedFromDeb())

type Progress = { phase: 'download' | 'verify' | 'install'; pct?: number }

ipcMain.handle('treeline:installUpdate', async (event, version: unknown) => {
  const v = typeof version === 'string' && /^\d+\.\d+\.\d+$/.test(version) ? version : ''
  if (!v) throw new Error('versão inválida')
  if (!(await installedFromDeb())) throw new Error('not-deb')
  const send = (p: Progress): void => {
    if (!event.sender.isDestroyed()) event.sender.send('treeline:updateProgress', p)
  }
  const { dir, file } = await downloadVerifiedDeb(v, app.getVersion(), (pct) => send({ phase: 'download', pct }))
  send({ phase: 'verify' })

  // O polkit pede a senha numa janela do sistema; cancelar = exit 126.
  send({ phase: 'install' })
  const code = await new Promise<number>((resolve) => {
    execFile('pkexec', ['apt-get', 'install', '-y', file], { timeout: 15 * 60_000 }, (err) => {
      const c = (err as (NodeJS.ErrnoException & { code?: unknown }) | null)?.code
      resolve(err ? (typeof c === 'number' ? c : 1) : 0)
    })
  })
  await fsp.rm(dir, { recursive: true, force: true })
  if (code === 126 || code === 127) throw new Error('auth-cancelled')
  if (code !== 0) throw new Error(`apt-get falhou (exit ${code})`)
  return { installed: v }
})

/** Reinicia com os mesmos argumentos (mantém as flags de GPU/sandbox). */
ipcMain.handle('treeline:restartApp', () => {
  app.relaunch()
  app.exit(0)
})
