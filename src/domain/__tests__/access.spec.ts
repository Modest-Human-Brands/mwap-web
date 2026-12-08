import { describe, expect, it } from 'vite-plus/test'

import {
  ACCESS_KEY,
  accessErrors,
  canChange,
  clearAccess,
  emptyAccess,
  isConnected,
  loadAccess,
  normalizeAccess,
  safeNext,
  saveAccess,
} from '../access'

const memory = () => {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('accessErrors', () => {
  const ok = {
    organizationId: '307ee3b0-289a-8116-afb0-f6a1795a27a0',
    userId: '3f2ee3b0289a80a1b2c3d4e5f6a7b8c9',
    apiKey: 'k',
  }

  it('accepts complete details', () => {
    expect(accessErrors(ok)).toEqual({})
  })

  it('needs an organization, a member id and an API key', () => {
    expect(accessErrors({ ...emptyAccess() })).toEqual({
      organizationId: 'Enter your organization ID',
      userId: 'Enter your member ID',
      apiKey: 'Enter your API key',
    })
    expect(Object.keys(accessErrors({ ...ok, apiKey: '   ' }))).toEqual(['apiKey'])
  })

  it('takes the member id as a Notion page id: 32 characters, dashes optional', () => {
    const base = { organizationId: ok.organizationId, apiKey: 'k' }
    expect(accessErrors({ ...base, userId: 'u1' }).userId).toMatch(/valid member ID/)
    expect(
      accessErrors({ ...base, userId: '3f2ee3b0-289a-80a1-b2c3-d4e5f6a7b8c9' }).userId,
    ).toBeUndefined()
  })

  it('takes the organization as a Notion page id, not a slug', () => {
    for (const bad of ['modest-human-brands', 'Modest Human', '307ee3b0'])
      expect(accessErrors({ ...ok, organizationId: bad }).organizationId).toMatch(
        /valid organization ID/,
      )
    expect(
      accessErrors({ ...ok, organizationId: '307EE3B0289A8116AFB0F6A1795A27A0' }).organizationId,
    ).toBeUndefined()
  })
})

describe('storage', () => {
  it('saves trimmed details and reads them back', () => {
    const s = memory()
    saveAccess({ organizationId: ' acme ', userId: ' u ', apiKey: ' k ' }, s)
    expect(JSON.parse(s.getItem(ACCESS_KEY)!)).toEqual({
      organizationId: 'acme',
      userId: 'u',
      apiKey: 'k',
    })
    expect(loadAccess(s)).toEqual({ organizationId: 'acme', userId: 'u', apiKey: 'k' })
  })

  it('is empty when nothing is saved, or the saved value is damaged', () => {
    const s = memory()
    expect(loadAccess(s)).toEqual(emptyAccess())
    s.setItem(ACCESS_KEY, '{not json')
    expect(loadAccess(s)).toEqual(emptyAccess())
    s.setItem(ACCESS_KEY, JSON.stringify({ userId: 5, apiKey: null }))
    expect(loadAccess(s)).toEqual(emptyAccess())
  })

  it('forgets saved details', () => {
    const s = memory()
    saveAccess({ organizationId: '', userId: 'u', apiKey: 'k' }, s)
    clearAccess(s)
    expect(loadAccess(s)).toEqual(emptyAccess())
  })

  it('does not throw when storage is blocked', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadAccess(blocked)).toEqual(emptyAccess())
    expect(() => saveAccess(emptyAccess(), blocked)).not.toThrow()
  })

  it('normalizes missing parts', () => {
    expect(normalizeAccess(undefined)).toEqual(emptyAccess())
  })
})

describe('isConnected', () => {
  it('needs both a user and a key', () => {
    expect(isConnected({ userId: 'u', apiKey: 'k' })).toBe(true)
    expect(isConnected({ userId: 'u', apiKey: ' ' })).toBe(false)
    expect(isConnected({ apiKey: 'k' })).toBe(false)
  })
})

describe('safeNext', () => {
  it('returns to same-app paths only', () => {
    expect(safeNext('/sites/a/edit?x=1')).toBe('/sites/a/edit?x=1')
    expect(safeNext('//evil.test')).toBe('/')
    expect(safeNext('https://evil.test')).toBe('/')
    expect(safeNext('/setup?next=/')).toBe('/')
    expect(safeNext(undefined)).toBe('/')
  })
})
describe('canChange', () => {
  it('lets the creator change a site', () => {
    expect(canChange({ createdBy: 'ann' }, ['ann', undefined])).toBe(true)
  })

  it('knows a site saved by the User page the member links to', () => {
    expect(canChange({ createdBy: 'ann-user' }, ['ann', 'ann-user'])).toBe(true)
  })

  it('keeps another user of the organization out', () => {
    expect(canChange({ createdBy: 'ann' }, ['bob', 'bob-user'])).toBe(false)
  })

  it('leaves a site saved before owners were recorded open to its organization', () => {
    expect(canChange({}, ['bob'])).toBe(true)
  })
})