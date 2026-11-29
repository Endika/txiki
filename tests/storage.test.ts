import { beforeEach, describe, expect, it, vi } from 'vitest'
import { importLink, loadLinks, removeLink, saveLink, type SavedLink } from '@/storage'

const link = (code: string): SavedLink => ({
  code,
  token: 'B'.repeat(43),
  target: 'https://example.com/',
  createdAt: '2026-10-30T10:00:00Z',
})

beforeEach(() => localStorage.clear())

describe('loadLinks', () => {
  it('returns [] when empty', () => {
    expect(loadLinks(localStorage)).toEqual([])
  })
  it('survives invalid JSON', () => {
    localStorage.setItem('txiki.links', '{')
    expect(loadLinks(localStorage)).toEqual([])
  })
  it('ignores non-arrays', () => {
    localStorage.setItem('txiki.links', '{"a":1}')
    expect(loadLinks(localStorage)).toEqual([])
  })
  it('keeps only valid entries', () => {
    const good = link('Ab3dE9x')
    const { token: _token, ...noToken } = link('Cd4eF0y')
    void _token
    localStorage.setItem('txiki.links', JSON.stringify([good, noToken, null, 7, link('short')]))
    expect(loadLinks(localStorage)).toEqual([good])
  })
  it.each([
    ['a short token', { token: 'B'.repeat(42) }],
    ['a padded token', { token: `${'B'.repeat(42)}=` }],
    ['a token with a prefix', { token: `!${'B'.repeat(43)}` }],
    ['a token with a suffix', { token: `${'B'.repeat(43)}!` }],
    ['an array as token', { token: ['B'.repeat(43)] }],
    ['a long code', { code: 'Ab3dE9xx' }],
    ['a code with a prefix', { code: '!Ab3dE9x' }],
    ['a numeric code', { code: 1234567 }],
    ['an array as code', { code: ['Ab3dE9x'] }],
    ['a numeric target', { target: 5 }],
    ['a missing target', { target: undefined }],
    ['a numeric date', { createdAt: 5 }],
    ['a missing date', { createdAt: undefined }],
  ])('drops an entry with %s', (_, over) => {
    localStorage.setItem('txiki.links', JSON.stringify([{ ...link('Ab3dE9x'), ...over }]))
    expect(loadLinks(localStorage)).toEqual([])
  })
  it('drops unknown fields', () => {
    localStorage.setItem('txiki.links', JSON.stringify([{ ...link('Ab3dE9x'), extra: 1 }]))
    expect(loadLinks(localStorage)[0]).toEqual(link('Ab3dE9x'))
  })
  it('never throws when getItem throws', () => {
    const broken = {
      getItem() {
        throw new Error('denied')
      },
    } as unknown as Storage
    expect(loadLinks(broken)).toEqual([])
  })
})

describe('saveLink', () => {
  it('stores and dedupes by code', () => {
    expect(saveLink(localStorage, link('Ab3dE9x'))).toBe(true)
    expect(saveLink(localStorage, link('Ab3dE9x'))).toBe(true)
    expect(loadLinks(localStorage)).toHaveLength(1)
  })
  it.each([
    ['not json', '{'],
    ['an object', '{"a":1}'],
  ])('starts over when the stored value is %s', (_, stored) => {
    localStorage.setItem('txiki.links', stored)
    expect(saveLink(localStorage, link('Ab3dE9x'))).toBe(true)
    expect(loadLinks(localStorage)).toEqual([link('Ab3dE9x')])
  })
  it('puts the newest first', () => {
    saveLink(localStorage, link('Ab3dE9x'))
    saveLink(localStorage, link('Cd4eF0y'))
    expect(loadLinks(localStorage).map((l) => l.code)).toEqual(['Cd4eF0y', 'Ab3dE9x'])
  })
  it('does not write and returns false when reading throws', () => {
    const setItem = vi.fn()
    const broken = {
      getItem() {
        throw new Error('denied')
      },
      setItem,
    } as unknown as Storage
    expect(saveLink(broken, link('Ab3dE9x'))).toBe(false)
    expect(setItem).not.toHaveBeenCalled()
  })
  it('refuses an invalid link', () => {
    expect(saveLink(localStorage, { ...link('Ab3dE9x'), token: 'x' })).toBe(false)
    expect(saveLink(localStorage, link('bad'))).toBe(false)
    expect(loadLinks(localStorage)).toEqual([])
  })
  it('returns false when storage fails', () => {
    const broken = {
      getItem: () => null,
      setItem() {
        throw new Error('quota')
      },
    } as unknown as Storage
    expect(saveLink(broken, link('Ab3dE9x'))).toBe(false)
  })
})

describe('removeLink', () => {
  it('removes by code', () => {
    saveLink(localStorage, link('Ab3dE9x'))
    saveLink(localStorage, link('Cd4eF0y'))
    removeLink(localStorage, 'Ab3dE9x')
    expect(loadLinks(localStorage).map((l) => l.code)).toEqual(['Cd4eF0y'])
  })
})

describe('importLink', () => {
  it('adds a link it did not know and leaves a known one alone', () => {
    importLink(localStorage, link('Ab3dE9x'))
    importLink(localStorage, { ...link('Ab3dE9x'), target: 'https://other.example/' })
    importLink(localStorage, link('Cd4eF0y'))
    expect(loadLinks(localStorage)).toEqual([link('Cd4eF0y'), link('Ab3dE9x')])
  })
})
