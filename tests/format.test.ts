import { beforeEach, describe, expect, it } from 'vitest'
import {
  clockTime,
  countryName,
  dayLabel,
  isRecent,
  languageName,
  localDay,
  relativeTime,
  shortDate,
  shiftDay,
} from '@/format'
import { displayTarget, displayUrl, isHttpUrl, normalizeUrl } from '@/url'
import { LOCALES, setLocale } from '@/i18n'

const NOW = new Date(2026, 9, 30, 12, 0, 0).getTime()

beforeEach(() => setLocale('es'))

describe('format', () => {
  it('writes relative times the way the mockup does', () => {
    expect(relativeTime(new Date(NOW - 2 * 3600_000).toISOString(), NOW)).toBe('hace 2 h')
    expect(relativeTime(new Date(NOW - 5 * 60_000).toISOString(), NOW)).toBe('hace 5 min')
    expect(relativeTime(new Date(NOW - 5 * 86400_000).toISOString(), NOW)).toBe('hace 5 días')
    expect(relativeTime(new Date(NOW - 86400_000).toISOString(), NOW)).toBe('ayer')
  })

  it.each([
    [0, 'ahora'],
    [59, 'ahora'],
    [60, 'hace 1 min'],
    [3599, 'hace 59 min'],
    [3600, 'hace 1 h'],
    [29 * 86400, 'hace 29 días'],
    [30 * 86400, 'el mes pasado'],
    [60 * 86400, 'hace 2 meses'],
    [364 * 86400, 'hace 12 meses'],
    [365 * 86400, 'el año pasado'],
    [800 * 86400, 'hace 2 años'],
  ])('writes %i seconds ago as %s', (seconds, expected) => {
    expect(relativeTime(new Date(NOW - seconds * 1000).toISOString(), NOW)).toBe(expected)
  })

  it('counts calendar days like the clock labels, so 47 h is never “ayer”', () => {
    const at = new Date(2026, 9, 28, 13, 0).toISOString()
    expect(relativeTime(at, NOW)).toBe('anteayer')
    expect(
      relativeTime(
        new Date(2026, 9, 29, 0, 30).toISOString(),
        new Date(2026, 9, 30, 2, 0).getTime(),
      ),
    ).toBe('ayer')
    expect(
      relativeTime(
        new Date(2026, 9, 28, 23, 30).toISOString(),
        new Date(2026, 9, 30, 0, 30).getTime(),
      ),
    ).toBe('anteayer')
  })

  it('knows what a recent click is', () => {
    const ago = (ms: number) => isRecent(new Date(NOW - ms).toISOString(), NOW)
    expect([ago(3600_000), ago(0), ago(86400_000 - 1)]).toEqual([true, true, true])
    expect([ago(86400_000), ago(2 * 86400_000), ago(-1)]).toEqual([false, false, false])
  })

  it('labels clicks as today, yesterday or a date', () => {
    expect(clockTime(new Date(2026, 9, 30, 9, 10).toISOString(), NOW)).toMatch(/^hoy 09:10$/)
    expect(clockTime(new Date(2026, 9, 29, 17, 5).toISOString(), NOW)).toMatch(/^ayer 17:05$/)
    expect(clockTime(new Date(2026, 9, 20, 17, 5).toISOString(), NOW)).toMatch(/^20 oct\.? 17:05$/)
  })

  it('does day arithmetic on date strings', () => {
    expect(localDay(NOW)).toBe('2026-10-30')
    expect(localDay(new Date(2026, 2, 5).getTime())).toBe('2026-03-05')
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(dayLabel('2026-10-17')).toMatch(/17 oct/)
    expect(dayLabel('2024-02-29')).toMatch(/29 feb/)
    expect(shortDate('2026-10-17T12:00:00Z')).toMatch(/^17 oct\.?$/)
  })

  it('names countries in every locale without throwing', () => {
    const names = LOCALES.map((locale) => {
      setLocale(locale)
      return countryName('ES')
    })
    expect(names).toEqual(['España', 'Spain', 'Espainia', 'Espanya', 'España'])
    expect(countryName('ZZZZ')).toBeNull()
    expect(countryName('XX')).toBeNull()
    expect(languageName('es-ES')).toBe('español de España')
    expect(languageName('!!')).toBe('!!')
  })

  it('normalizes what people type', () => {
    expect(normalizeUrl('endika.dev/x')).toBe('https://endika.dev/x')
    expect(normalizeUrl('  http://a.es  ')).toBe('http://a.es')
    expect(normalizeUrl('localhost:3000')).toBe('https://localhost:3000')
    expect(normalizeUrl('example.com/?next=data:1')).toBe('https://example.com/?next=data:1')
    for (const bad of [
      '',
      'https://',
      'javascript:alert(1)',
      'a b',
      'example.com/a b',
      'ftp://x.es',
      'x',
      'https://u:p@x.es',
      'user@example.com',
    ]) {
      expect(normalizeUrl(bad), bad).toBeNull()
    }
    expect(displayUrl('https://localhost/txiki/#a')).toBe('localhost/txiki/#a')
    expect(displayUrl('example.com/?next=https://x.es')).toBe('example.com/?next=https://x.es')
  })

  it.each([
    ['https://a.es', true],
    ['http://a.es', true],
    ['javascript:alert(1)', false],
    ['ftp://a.es', false],
    ['not a url', false],
  ])('isHttpUrl(%s) is %s', (value, expected) => {
    expect(isHttpUrl(value)).toBe(expected)
  })

  it('shows destinations without the protocol', () => {
    expect(displayTarget('https://endika.dev/cv-2026.pdf')).toBe('endika.dev/cv-2026.pdf')
    expect(displayTarget('https://example.com/')).toBe('example.com')
    expect(displayTarget('not a url')).toBe('not a url')
  })
})
