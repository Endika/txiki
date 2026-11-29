import { describe, expect, it } from 'vitest'
import type { Route } from '@/route'
import {
  STORAGE_KEY,
  currentNav,
  gateFor,
  readStoredLocale,
  storeLocale,
  widthOf,
} from '@/views/app-logic'

const home: Route = { kind: 'home' }
const links: Route = { kind: 'links' }
const stats: Route = { kind: 'stats', code: 'abcdefg', token: 'T'.repeat(43) }
const go: Route = { kind: 'go', code: 'abcdefg', channel: null }
const privacy: Route = { kind: 'privacy' }

const blocked = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
} as unknown as Storage

describe('stored language', () => {
  it('reads back a supported language and nothing else', () => {
    localStorage.clear()
    expect(readStoredLocale(localStorage)).toBeNull()
    storeLocale(localStorage, 'eu')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('eu')
    expect(readStoredLocale(localStorage)).toBe('eu')
    localStorage.setItem(STORAGE_KEY, 'fr')
    expect(readStoredLocale(localStorage)).toBeNull()
  })

  it('survives blocked storage', () => {
    expect(readStoredLocale(blocked)).toBeNull()
    expect(() => storeLocale(blocked, 'es')).not.toThrow()
  })
})

describe('widthOf', () => {
  it.each([
    [stats, 'wide'],
    [links, 'mid'],
    [home, 'narrow'],
    [go, 'narrow'],
    [privacy, 'narrow'],
  ])('gives %o the %s layout', (route, width) => {
    expect(widthOf(route)).toBe(width)
  })
})

describe('currentNav', () => {
  it.each([
    [home, { create: true, links: false }],
    [links, { create: false, links: true }],
    [stats, { create: false, links: true }],
    [go, { create: false, links: false }],
    [privacy, { create: false, links: false }],
  ])('marks the entries for %o', (route, expected) => {
    expect(currentNav(route)).toEqual(expected)
  })
})

describe('gateFor', () => {
  it.each([
    [home, true, true, 'framed'],
    [privacy, true, false, 'framed'],
    [privacy, false, false, 'privacy'],
    [privacy, false, true, 'privacy'],
    [home, false, false, 'config'],
    [stats, false, false, 'config'],
    [home, false, true, 'open'],
    [go, false, true, 'open'],
  ])('for %o framed=%s api=%s opens %s', (route, framed, hasApi, expected) => {
    expect(gateFor(route, framed, hasApi)).toBe(expected)
  })
})
