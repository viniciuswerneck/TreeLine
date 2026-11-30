// Erro cru do git → orientação acionável no idioma da UI.
//
// Todo erro de operação passa por `explainGitError` (via `cleanErr` no store):
// branch, merge, commit, rebase, cherry-pick, revert, stash, tag… Em vez de
// traduzir handler por handler no main, reconhecemos aqui as mensagens mais
// comuns do git e prefixamos o próximo passo, mantendo o detalhe original.
// Mensagens que o main já traduziu (com tag `[tl:x]`) passam direto.

import { errCodeOf, stripErrTag } from '../shared/sync-errors'
import { t, type DictKey, type Lang } from './i18n'

/** Ordem importa: o primeiro padrão que casar vence. */
const RULES: ReadonlyArray<[RegExp, DictKey]> = [
  [/hook exited with code|pre-commit|pre-push|commit-msg|\.pre-commit-config|rejected by the hook/i, 'err.hook'],
  [/Please tell me who you are|empty ident name|unable to auto-detect email/i, 'err.identity'],
  [/index\.lock|Unable to create '.*\.lock'|cannot lock ref/i, 'err.lock'],
  [/You have not concluded your merge|MERGE_HEAD exists|already a rebase-(merge|apply) directory|cherry-pick is already in progress|revert is already in progress/i, 'err.inProgress'],
  [/would be overwritten|Please commit your changes or stash them|Your local changes to the following files/i, 'err.dirty'],
  [/CONFLICT|Merge conflict in|could not apply|after resolving the conflicts/i, 'err.conflict'],
  [/previous cherry-pick is now empty|The previous cherry-pick/i, 'err.emptyPick'],
  [/nothing to commit|nothing added to commit|no changes added to commit/i, 'err.nothingToCommit'],
  [/is not fully merged/i, 'err.notMerged'],
  [/already exists/i, 'err.exists'],
  [/is already (checked out|used by worktree) at/i, 'err.worktreeBusy'],
  [/refusing to merge unrelated histories/i, 'err.unrelated'],
  [/You are not currently on a branch|HEAD detached/i, 'err.detached'],
  [/There is no tracking information/i, 'err.noTracking'],
  [/not something we can merge|unknown revision|not a valid object name|invalid reference|did not match any (file|ref)/i, 'err.badRef'],
  [/Could not resolve host|Connection (timed out|refused)|unable to access '|Network is unreachable/i, 'err.network'],
  [/Permission denied \(publickey/i, 'err.ssh']
]

/** Chave da orientação para um erro cru do git (ou null se não reconhecido). */
export function gitErrorHint(raw: string): DictKey | null {
  if (errCodeOf(raw)) return null // o main já traduziu e o toast oferece a ação
  for (const [re, key] of RULES) if (re.test(raw)) return key
  return null
}

/** "Error invoking remote method 'x': Error: DETALHE" → "DICA — DETALHE" (1 linha). */
export function explainGitError(e: unknown, lang: Lang): string {
  const raw = e instanceof Error ? e.message : String(e)
  const m = stripErrTag(raw)
  const idx = m.lastIndexOf('Error: ')
  const detail = (idx >= 0 ? m.slice(idx + 'Error: '.length) : m)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' — ')
    .slice(0, 500)
  const key = gitErrorHint(raw)
  if (!key) return detail
  const hint = t(lang, key)
  return detail ? `${hint} — ${detail}` : hint
}
