import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { useFocusTrap } from '../lib/a11y'
import { LANGS, type Lang } from '../i18n'
import { THEMES } from '../themes'
import { useAiStore } from '../ai-store'
import { usePullPrefs } from '../sync-state'
import { useUpdate } from '../update-state'
import { asPullMode } from '../../shared/sync-errors'
import { SHORTCUT_DEFAULTS, SHORTCUT_LABELS, eventShortcut, findShortcutConflicts, formatShortcut, isCustomShortcut, type ShortcutAction } from '../shortcuts'


/** Editor de atalhos: filtro, captura de teclas, conflitos e reset por linha. */
function ShortcutsEditor() {
  const shortcuts = useStore((s) => s.shortcuts)
  const setShortcut = useStore((s) => s.setShortcut)
  const resetShortcuts = useStore((s) => s.resetShortcuts)
  const tr = useStore((s) => s.tr)
  const [capturing, setCapturing] = useState<ShortcutAction | null>(null)
  const [filter, setFilter] = useState('')

  const conflicts = findShortcutConflicts(shortcuts)
  const actions = (Object.keys(SHORTCUT_DEFAULTS) as ShortcutAction[]).filter((a) =>
    filter.trim() ? tr(SHORTCUT_LABELS[a]).toLowerCase().includes(filter.trim().toLowerCase()) : true
  )
  const conflictCount = (Object.keys(conflicts) as ShortcutAction[]).filter((a) => conflicts[a].length > 0).length

  useEffect(() => {
    if (!capturing) return
    const onKey = (e: KeyboardEvent): void => {
      e.preventDefault()
      e.stopPropagation()
      if (e.key === 'Escape') {
        setCapturing(null)
        return
      }
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return
      setShortcut(capturing, eventShortcut(e))
      setCapturing(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [capturing, setShortcut])

  const resetOne = (a: ShortcutAction): void => setShortcut(a, SHORTCUT_DEFAULTS[a])

  return (
    <>
      {conflictCount > 0 && (
        <p className="warning" role="alert">
          {tr('settings.shortcutConflict', { n: conflictCount })}
        </p>
      )}
      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={tr('settings.shortcutFilter')}
      />
      <div className="dlg-list">
        {actions.map((a) => {
          const clash = conflicts[a]
          return (
            <div key={a} className={`dlg-row${clash.length > 0 ? ' row-conflict' : ''}`}>
              <span className="grow">
                {tr(SHORTCUT_LABELS[a])}
                {isCustomShortcut(a, shortcuts) && <span className="sub"> •</span>}
              </span>
              {clash.length > 0 && (
                <span className="sub" title={clash.map((x) => tr(SHORTCUT_LABELS[x])).join(', ')}>
                  {tr('settings.conflictWith', { with: clash.map((x) => tr(SHORTCUT_LABELS[x])).join(', ') })}
                </span>
              )}
              <button
                className={`mini-btn mono${capturing === a ? ' primary' : ''}`}
                aria-label={tr('settings.shortcutFor', { action: tr(SHORTCUT_LABELS[a]) })}
                onClick={() => setCapturing(capturing === a ? null : a)}
              >
                {capturing === a ? tr('settings.pressKeys') : formatShortcut(shortcuts[a])}
              </button>
              <button
                className="mini-btn"
                disabled={!isCustomShortcut(a, shortcuts)}
                onClick={() => resetOne(a)}
              >
                {tr('dlg.reset')}
              </button>
            </div>
          )
        })}
        {actions.length === 0 && <p className="muted">{tr('settings.noShortcuts')}</p>}
      </div>
      <div className="modal-actions" style={{ marginBottom: 8 }}>
        <button className="tool-btn" onClick={() => resetShortcuts()}>
          {tr('settings.resetShortcuts')}
        </button>
      </div>
    </>
  )
}

/**
 * Dialog Settings: idioma + identidade do autor (git user.name/user.email).
 * Abre com os valores atuais, valida e salva via IPC.
 */
export default function SettingsDialog() {
  const identity = useStore((s) => s.identity)
  const saving = useStore((s) => s.identitySaving)
  const error = useStore((s) => s.identityError)
  const saved = useStore((s) => s.identitySaved)
  const closeSettings = useStore((s) => s.closeSettings)
  const saveIdentity = useStore((s) => s.saveIdentity)
  const scope = useStore((s) => s.identityScope)
  const setScope = useStore((s) => s.setIdentityScope)
  const effectiveScope = useStore((s) => s.identityEffectiveScope)
  const lang = useStore((s) => s.lang)
  const setLang = useStore((s) => s.setLang)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const autoFetchMin = useStore((s) => s.autoFetchMin)
  const setAutoFetchMin = useStore((s) => s.setAutoFetchMin)
  const autoFetchBg = useStore((s) => s.autoFetchBg)
  const setAutoFetchBg = useStore((s) => s.setAutoFetchBg)
  const updEnabled = useUpdate((s) => s.enabled)
  const setUpdEnabled = useUpdate((s) => s.setEnabled)
  const pullMode = usePullPrefs((s) => s.mode)
  const setPullMode = usePullPrefs((s) => s.setMode)
  const current = useStore((s) => s.current)
  const rerere = useStore((s) => s.rerere)
  const toggleRerere = useStore((s) => s.toggleRerere)
  // Aviso de token em texto plano só com segredo de fato salvo (arquivo do
  // helper `store` com conteúdo) — `setupCheck` só olha o tamanho.
  const [plainSecrets, setPlainSecrets] = useState(false)
  useEffect(() => {
    window.treeline
      .setupCheck()
      .then((c) => setPlainSecrets(c.plainCredentialsFile))
      .catch(() => setPlainSecrets(false))
  }, [])
  const credHelper = useStore((s) => s.credHelper)
  const setCredHelper = useStore((s) => s.setCredHelper)
  const tr = useStore((s) => s.tr)
  const aiStatus = useAiStore((s) => s.status)
  const aiEnabled = useAiStore((s) => s.enabled)
  const aiSetEnabled = useAiStore((s) => s.setEnabled)
  const aiServer = useAiStore((s) => s.server)
  const aiAgents = useAiStore((s) => s.agents)
  const aiModels = useAiStore((s) => s.models)
  const aiAgent = useAiStore((s) => s.agent)
  const aiModel = useAiStore((s) => s.model)
  const aiAutoApprove = useAiStore((s) => s.autoApprove)
  const aiSetAgent = useAiStore((s) => s.setAgent)
  const aiSetModel = useAiStore((s) => s.setModel)
  const aiSetAuto = useAiStore((s) => s.setAutoApprove)
  const aiStart = useAiStore((s) => s.startServer)
  const aiStop = useAiStore((s) => s.stopServer)
  const aiRestart = useAiStore((s) => s.restartServer)
  const aiLoadMeta = useAiStore((s) => s.loadMeta)

  const [name, setName] = useState(identity.name)
  const [email, setEmail] = useState(identity.email)
  const modalRef = useRef<HTMLDivElement>(null)
  useFocusTrap(modalRef)

  useEffect(() => {
    setName(identity.name)
    setEmail(identity.email)
  }, [identity])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      if (useStore.getState().confirmState) return
      closeSettings()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeSettings])

  return (
    <div className="modal-backdrop" onClick={closeSettings}>
      <div
        ref={modalRef}
        className="modal two-col"
        role="dialog"
        aria-modal="true"
        aria-label={tr('settings.aria')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{tr('settings.title')}</h2>
          <button className="modal-x" title={tr('settings.close')} onClick={closeSettings} aria-label={tr('settings.close')}>
            <X size={16} />
          </button>
        </div>
        <div className="two-col-body">
          <div className="two-col-col">
            <div className="dlg-section">{tr('settings.secGeneral')}</div>
            <label className="field">
              <span>{tr('settings.language')}</span>
              <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{tr('toolbar.theme')}</span>
              <select value={theme} onChange={(e) => setTheme(e.target.value)}>
                <optgroup label={tr('theme.system')}>
                  <option value="system">{tr('theme.system')}</option>
                </optgroup>
                <optgroup label={tr('theme.light')}>
                  {THEMES.filter((t) => t.mode === 'light').map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={tr('theme.dark')}>
                  {THEMES.filter((t) => t.mode === 'dark').map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
          </div>
          <div className="two-col-col">
            <div className="dlg-section">{tr('settings.secIdentity')}</div>
            <p className="muted">{tr('settings.identityHint')}</p>
            <p className="muted">
              {tr('settings.effective')}:{' '}
              <strong>
                {identity.name || identity.email ? `${identity.name} <${identity.email}>` : tr('settings.none')}
              </strong>{' '}
              <span className="sidebar-badge">
                {tr(
                  effectiveScope === 'local'
                    ? 'settings.scopeLocal'
                    : effectiveScope === 'none'
                      ? 'settings.none'
                      : 'settings.scopeGlobal'
                )}
              </span>
            </p>
            <div className="field-row" role="radiogroup" aria-label={tr('settings.scope')}>
              <label className="check-row">
                <input
                  type="radio"
                  name="identity-scope"
                  checked={scope === 'global'}
                  onChange={() => setScope('global')}
                />
                <span className="grow">{tr('settings.scopeGlobal')}</span>
              </label>
              <label className="check-row">
                <input
                  type="radio"
                  name="identity-scope"
                  checked={scope === 'local'}
                  onChange={() => setScope('local')}
                />
                <span className="grow">{tr('settings.scopeLocalRepo')}</span>
              </label>
            </div>
            <label className="field">
              <span>{tr('settings.name')}</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr('settings.namePh')}
                autoFocus
              />
            </label>
            <label className="field">
              <span>{tr('settings.email')}</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={tr('settings.emailPh')}
                inputMode="email"
              />
            </label>
            {error && <div className="error">{error}</div>}
            {saved && <div className="success">{tr('settings.saved')}</div>}
          </div>
          <div className="two-col-col">
            <div className="dlg-section">{tr('settings.secFetch')}</div>
            <label className="check-row">
              <input type="checkbox" checked={updEnabled} onChange={(e) => setUpdEnabled(e.target.checked)} />
              <span className="grow">{tr('upd.settingCheck')}</span>
            </label>
            <label className="field">
              <span>{tr('settings.pullMode')}</span>
              <select value={pullMode} onChange={(e) => setPullMode(asPullMode(e.target.value))}>
                <option value="ff-only">{tr('settings.pullFf')}</option>
                <option value="rebase">{tr('settings.pullRebase')}</option>
                <option value="merge">{tr('settings.pullMerge')}</option>
              </select>
            </label>
            <p className="muted" style={{ fontSize: '11px', marginTop: 4 }}>
              {tr('settings.pullModeHint')}
            </p>
            <label className="field">
              <span>{tr('settings.autoFetch')}</span>
              <select value={String(autoFetchMin)} onChange={(e) => setAutoFetchMin(Number(e.target.value))}>
                <option value="0">{tr('settings.autoFetchOff')}</option>
                <option value="5">5 min</option>
                <option value="15">15 min</option>
                <option value="30">30 min</option>
                <option value="60">60 min</option>
              </select>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={autoFetchBg}
                disabled={autoFetchMin === 0}
                onChange={(e) => setAutoFetchBg(e.target.checked)}
              />
              <span className={autoFetchMin === 0 ? 'grow muted' : 'grow'}>{tr('settings.autoFetchBg')}</span>
            </label>
            {autoFetchMin > 0 && (
              <p className="muted" style={{ fontSize: '11px', marginTop: 4 }}>
                {tr('settings.autoFetchDesc')}
              </p>
            )}
          </div>
          <div className="two-col-col">
            <div className="dlg-section">{tr('settings.shortcuts')}</div>
            <ShortcutsEditor />
          </div>
          {/* rerere é opt-in e POR REPO: o toggle só aparece com repo aberto,
              porque `rerere.enabled` é config local do repositório. */}
          <div className="two-col-col">
            <div className="dlg-section">{tr('settings.secConflicts')}</div>
            <label className="check-row" title={current ? undefined : tr('cr.noFiles')}>
              <input
                type="checkbox"
                checked={rerere}
                disabled={!current}
                onChange={(e) => void toggleRerere(e.target.checked)}
              />
              <span className={current ? 'grow' : 'grow muted'}>{tr('cr.rerere')}</span>
              {current && <span className="sub">{current.split('/').pop()}</span>}
            </label>
            <p className="muted" style={{ fontSize: '11px', marginTop: 4 }}>
              {tr('cr.rerereHint')}
            </p>
            <p className="muted" style={{ fontSize: '11px', marginTop: 4 }}>
              {rerere ? tr('cr.rerereOn') : tr('cr.rerereOff')}
            </p>
          </div>
          <div className="two-col-col">
            <div className="dlg-section" id="settings-credentials">{tr('settings.secCred')}</div>
            <p className="muted" style={{ fontSize: '11px' }}>{tr('settings.credHint')}</p>
            <label className="field">
              <span>{tr('settings.secCred')}</span>
              <select
                value={
                  credHelper?.current.some((h) => h.includes('libsecret'))
                    ? 'libsecret'
                    : credHelper?.current.some((h) => h.includes('cache'))
                      ? 'cache'
                      : 'keep'
                }
                onChange={(e) => {
                  // "Manter" é no-op: só cache/libsecret alteram o config.
                  // Antes o valor '' do "manter" chamava setCredentialHelper('')
                  // e apagava TODOS os helpers globais do usuário.
                  if (e.target.value === 'keep') return
                  void setCredHelper(e.target.value as 'libsecret' | 'cache')
                }}
              >
                <option value="keep">{tr('settings.credKeep')}</option>
                <option value="cache">{tr('settings.credCache')}</option>
                <option value="libsecret" disabled={credHelper ? !credHelper.libsecretAvailable : true}>
                  {tr('settings.credLibsecret')}
                </option>
              </select>
            </label>
            <p className="muted" style={{ fontSize: '11px' }}>
              {credHelper && credHelper.current.length > 0
                ? tr('settings.credCurrent', { v: credHelper.current.join(', ') })
                : tr('settings.credNone')}
            </p>
            {credHelper && !credHelper.libsecretAvailable && (
              <p className="muted" style={{ fontSize: '11px' }}>{tr('settings.credUnavailable')}</p>
            )}
            {plainSecrets && (
              <div className="setup-store-warn" role="alert">
                <strong>{tr('setup.plainStore.short')}</strong>
                <ol>
                  <li>{tr('setup.step1')}</li>
                  <li>{tr('setup.step2')}</li>
                  <li>{tr('setup.step3')}</li>
                  <li>{tr('setup.step4')}</li>
                </ol>
              </div>
            )}
          </div>
          <div className="two-col-col">
            <div className="dlg-section">{tr('ai.title')}</div>
            <p className="muted" style={{ fontSize: '11px' }}>{tr('ai.hint')}</p>
            {aiStatus?.installed ? (
              <>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={aiEnabled}
                    onChange={(e) => aiSetEnabled(e.target.checked)}
                  />
                  <span className="grow">{tr('ai.enable')}</span>
                </label>
                <p className="muted" style={{ fontSize: '11px' }}>
                  {tr('ai.detected', { v: aiStatus.version ?? '—' })}
                </p>
                <p className="muted" style={{ fontSize: '11px', wordBreak: 'break-all' }}>
                  {tr('ai.binary')}: {aiStatus.path}
                </p>
                {aiStatus.configPath && (
                  <p className="muted" style={{ fontSize: '11px', wordBreak: 'break-all' }}>
                    {tr('ai.config')}: {aiStatus.configPath}
                  </p>
                )}
                <p className="muted" style={{ fontSize: '11px' }}>
                  {tr('ai.model')}: {aiStatus.model ?? tr('ai.modelNone')}
                </p>
                <div className="ai-serv">
                  <span className="grow">
                    {tr('ai.serverStatus')}:{' '}
                    {aiServer.running ? tr('ai.running') : tr('ai.stopped')}
                  </span>
                  {aiServer.running ? (
                    <>
                      <button className="tool-btn" onClick={() => void aiRestart()}>
                        {tr('ai.restartServer')}
                      </button>
                      <button className="tool-btn" onClick={() => void aiStop()}>
                        {tr('ai.stopServer')}
                      </button>
                    </>
                  ) : (
                    <button
                      className="tool-btn"
                      onClick={() => {
                        void aiStart().then(() => aiLoadMeta())
                      }}
                    >
                      {tr('ai.startServer')}
                    </button>
                  )}
                </div>
                {aiServer.running && (
                  <>
                    <label className="check-row">
                      <span className="grow">{tr('ai.agentLabel')}</span>
                      <select
                        className="ai-select"
                        value={aiAgent}
                        onChange={(e) => aiSetAgent(e.target.value)}
                      >
                        {aiAgents.map((a) => (
                          <option key={a.name} value={a.name}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="check-row">
                      <span className="grow">{tr('ai.modelLabel')}</span>
                      <select
                        className="ai-select"
                        value={aiModel ? `${aiModel.providerID}/${aiModel.modelID}` : ''}
                        onChange={(e) => {
                          if (!e.target.value) return aiSetModel(null)
                          const [providerID, ...rest] = e.target.value.split('/')
                          aiSetModel({ providerID, modelID: rest.join('/') })
                        }}
                      >
                        <option value="">{tr('ai.modelDefault')}</option>
                        {aiModels.map((m) => (
                          <option key={`${m.providerID}/${m.modelID}`} value={`${m.providerID}/${m.modelID}`}>
                            {m.providerID}/{m.modelID}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="check-row" title={tr('ai.autoHint')}>
                      <input
                        type="checkbox"
                        checked={aiAutoApprove}
                        onChange={(e) => aiSetAuto(e.target.checked)}
                      />
                      <span className="grow">{tr('ai.autoLabel')}</span>
                    </label>
                    <p className="muted" style={{ fontSize: '11px' }}>{tr('ai.autoHint')}</p>
                  </>
                )}
              </>
            ) : (
              <p className="muted" style={{ fontSize: '11px' }}>{tr('ai.notInstalled')}</p>
            )}
          </div>
        </div>
        <div className="modal-actions">
          <button className="tool-btn" onClick={closeSettings}>
            {tr('settings.close')}
          </button>
          <button
            className="tool-btn primary"
            disabled={saving}
            onClick={() => void saveIdentity({ name, email })}
          >
            {saving ? tr('settings.saving') : tr('settings.save')}
          </button>
        </div>
      </div>
    </div>
  )
}
