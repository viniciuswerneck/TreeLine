// Checklist da primeira execução (`treeline:setupCheck`): só LÊ o ambiente.
// Nunca lê conteúdo de credenciais: de ~/.git-credentials só checa se existe,
// e do ssh-agent só o exit code de `ssh-add -l`.

import { ipcMain } from 'electron'
import { execFile } from 'node:child_process'
import { promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { simpleGit } from '../git/git'
import { readOp } from '../git/runner'
import { gitVersionOk, parseGitVersion, sshAgentState, type SetupCheck } from '../../shared/setup'

async function gitConfig(key: string): Promise<string> {
  try {
    return (await simpleGit().raw(['config', '--global', key])).trim()
  } catch {
    return ''
  }
}

function sshAddExit(): Promise<number | null> {
  return new Promise((resolve) => {
    execFile('ssh-add', ['-l'], { timeout: 3000 }, (err) => {
      if (!err) return resolve(0)
      const code = (err as NodeJS.ErrnoException & { code?: unknown }).code
      resolve(typeof code === 'number' ? code : null)
    })
  })
}

ipcMain.handle('treeline:setupCheck', () =>
  readOp(async (): Promise<SetupCheck> => {
    let gitVersion = ''
    try {
      gitVersion = parseGitVersion(await simpleGit().raw(['--version']))
    } catch {
      /* git ausente */
    }
    const helpers = await simpleGit()
      .raw(['config', '--get-all', 'credential.helper'])
      .then((o) => o.split('\n').map((s) => s.trim()).filter(Boolean))
      .catch(() => [] as string[])
    let libsecretAvailable = false
    try {
      const execPath = (await simpleGit().raw(['--exec-path'])).trim()
      await fs.access(join(execPath, 'git-credential-libsecret'))
      libsecretAvailable = true
    } catch {
      /* sem libsecret */
    }
    const plainCredentialsFile = await fs
      .access(join(homedir(), '.git-credentials'))
      .then(() => true)
      .catch(() => false)
    const [name, email, ssh] = await Promise.all([gitConfig('user.name'), gitConfig('user.email'), sshAddExit()])
    return {
      gitVersion,
      gitOk: gitVersionOk(gitVersion),
      name,
      email,
      helpers,
      libsecretAvailable,
      plainCredentialsFile,
      sshAgent: sshAgentState(ssh)
    }
  })
)
