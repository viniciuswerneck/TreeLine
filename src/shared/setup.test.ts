import { describe, expect, it } from 'vitest'
import { gitVersionOk, parseGitVersion, setupIssues, sshAgentState, usesPlainStore, type SetupCheck } from './setup'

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

  it('pendências', () => {
    expect(setupIssues(base)).toEqual([])
    expect(setupIssues({ ...base, name: '', helpers: ['store'] })).toEqual(['identity', 'plainStore'])
    expect(setupIssues({ ...base, helpers: [], plainCredentialsFile: true })).toEqual(['plainStore'])
    expect(setupIssues({ ...base, helpers: [] })).toEqual(['noHelper'])
    expect(setupIssues({ ...base, gitOk: false })).toEqual(['git'])
  })
})
