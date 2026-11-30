import { describe, expect, it } from 'vitest'
import { describeHelpers, gitVersionOk, parseGitVersion, setupIssues, sshAgentState, storeFiles, usesPlainStore, type SetupCheck } from './setup'

const base: SetupCheck = { gitVersion: '2.53.0', gitOk: true, name: 'A', email: 'a@b.c', helpers: ['libsecret'], libsecretAvailable: true, plainCredentialsFile: false, sshAgent: 'keys' }

describe('setup', () => {
  it('versão do git', () => {
    expect(parseGitVersion('git version 2.53.0\n')).toBe('2.53.0')
    expect(parseGitVersion('git version 2.39.5 (Apple Git-154)')).toBe('2.39.5')
    expect(parseGitVersion('lixo')).toBe('')
    expect(gitVersionOk('2.40.0')).toBe(true)
    expect(gitVersionOk('3.0')).toBe(true)
    expect(gitVersionOk('2.39.9')).toBe(false)
    expect(gitVersionOk('')).toBe(false)
  })

  it('ssh-agent e helper store', () => {
    expect(sshAgentState(0)).toBe('keys')
    expect(sshAgentState(1)).toBe('empty')
    expect(sshAgentState(2)).toBe('none')
    expect(sshAgentState(null)).toBe('none')
    expect(usesPlainStore(['store'])).toBe(true)
    expect(usesPlainStore(['store --file ~/.x'])).toBe(true)
    expect(usesPlainStore(['libsecret', 'cache --timeout=900'])).toBe(false)
    expect(usesPlainStore(['storefoo'])).toBe(false)
  })

  it('nomes legíveis dos helpers', () => {
    expect(describeHelpers(['store --file=/h/x', '!/h/.local/bin/gh auth git-credential', '!/h/.local/bin/gh auth git-credential'])).toEqual(['store', 'GitHub CLI (gh)'])
    expect(describeHelpers(['/usr/lib/git-core/git-credential-libsecret', 'cache --timeout=900'])).toEqual(['libsecret', 'cache'])
  })

  it('arquivos do helper store', () => {
    expect(storeFiles(['store --file=/h/.config/T/cred'], '/h')).toEqual(['/h/.config/T/cred', '/h/.git-credentials'])
    expect(storeFiles(['store --file ~/x'], '/h')).toEqual(['/h/x', '/h/.git-credentials'])
    expect(storeFiles(['libsecret'], '/h')).toEqual(['/h/.git-credentials'])
  })

  it('pendências', () => {
    expect(setupIssues(base)).toEqual([])
    expect(setupIssues({ ...base, name: '', helpers: ['store'], plainCredentialsFile: true })).toEqual(['identity', 'plainStore'])
    // store configurado mas arquivo vazio (GitHub via gh no chaveiro): sem aviso
    expect(setupIssues({ ...base, helpers: ['store --file=/x', '!gh auth git-credential'] })).toEqual([])
    expect(setupIssues({ ...base, helpers: [], plainCredentialsFile: true })).toEqual(['plainStore'])
    expect(setupIssues({ ...base, helpers: [] })).toEqual(['noHelper'])
    expect(setupIssues({ ...base, gitOk: false })).toEqual(['git'])
  })
})
