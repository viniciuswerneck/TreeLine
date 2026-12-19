// .gitignore da raiz do repo: ler/gravar pelo editor e acrescentar uma regra a
// partir de um arquivo não rastreado. Nunca segue symlink (o próprio git ignora
// um `.gitignore` que seja link) e nunca sobrescreve mudança feita fora do app.

import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { ipcMain } from 'electron'
import type { IgnoreKind, IgnoreResult } from '../../shared/types'
import { tagError } from '../../shared/sync-errors'
import { asLang, mx, type UILang } from '../messages'
import { simpleGit } from './git'
import { enqueue, readOp } from './runner'
import { relPathSafe } from './validate'

async function rootOf(repo: string): Promise<string> {
  // Só o `\n` final: o nome da pasta pode terminar em espaço.
  return (await simpleGit(repo).raw(['rev-parse', '--show-toplevel'])).replace(/\n$/, '')
}

/** Conteúdo atual, ou null se o arquivo não existe. */
async function readIgnore(root: string, l: UILang): Promise<string | null> {
  const file = join(root, '.gitignore')
  let buf: Buffer
  try {
    if (!(await fs.lstat(file)).isFile()) throw new Error(tagError('handled', mx(l, 'ignoreNotFile')))
    buf = await fs.readFile(file)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw e
  }
  const text = buf.toString('utf-8')
  // Regravar bytes inválidos como U+FFFD corromperia o arquivo.
  if (!Buffer.from(text, 'utf-8').equals(buf)) throw new Error(tagError('handled', mx(l, 'ignoreEncoding')))
  return text
}

/** Escapa o que o gitignore trata como curinga, e o espaço final (que ele descarta). */
function escapePattern(p: string): string {
  return p.replace(/[\\*?[\]]/g, '\\$&').replace(/ +$/, (s) => '\\ '.repeat(s.length))
}

function ruleFor(path: string, kind: IgnoreKind, l: UILang): string {
  const isDir = path.endsWith('/')
  const clean = path.replace(/\/+$/, '')
  const slash = clean.lastIndexOf('/')
  const name = clean.slice(slash + 1)
  // `/` inicial ancora na raiz e dispensa escapar `#` e `!`.
  if (kind === 'file') return `/${escapePattern(clean)}${isDir ? '/' : ''}`
  if (kind === 'folder' && slash > 0) return `/${escapePattern(clean.slice(0, slash))}/`
  const dot = name.lastIndexOf('.')
  if (kind === 'ext' && !isDir && dot > 0 && dot < name.length - 1) return `*${escapePattern(name.slice(dot))}`
  throw new Error(mx(l, 'nameInvalid', { x: path }))
}

ipcMain.handle('treeline:readGitignore', (_event, repo: string, lang?: unknown) =>
  readOp(async (): Promise<string | null> => readIgnore(await rootOf(repo), asLang(lang)))
)

ipcMain.handle('treeline:writeGitignore', (_event, repo: string, content: string, expected: string | null, lang?: unknown) =>
  enqueue(repo, async (): Promise<void> => {
    const l = asLang(lang)
    const root = await rootOf(repo)
    if ((await readIgnore(root, l)) !== expected) throw new Error(tagError('handled', mx(l, 'ignoreChanged')))
    await fs.writeFile(join(root, '.gitignore'), content)
  })
)

ipcMain.handle('treeline:ignorePath', (_event, repo: string, path: string, kind: IgnoreKind, lang?: unknown) =>
  enqueue(repo, async (): Promise<IgnoreResult> => {
    const l = asLang(lang)
    const root = await rootOf(repo)
    if (!path || /[\r\n]/.test(path)) throw new Error(mx(l, 'nameInvalid', { x: path }))
    relPathSafe(root, path, l)
    const rule = ruleFor(path, kind, l)
    const cur = (await readIgnore(root, l)) ?? ''
    if (cur.split(/\r?\n/).includes(rule)) return { rule, added: false }
    const eol = cur.includes('\r\n') ? '\r\n' : '\n'
    const sep = cur && !cur.endsWith('\n') ? eol : ''
    await fs.appendFile(join(root, '.gitignore'), `${sep}${rule}${eol}`)
    return { rule, added: true }
  })
)
