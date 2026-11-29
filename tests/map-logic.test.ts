import { beforeEach, describe, expect, it } from 'vitest'
import { clockTime } from '@/format'
import { setLocale } from '@/i18n'
import type { World } from '@/map'
import {
  countryTitle,
  describeGroup,
  landClass,
  legendEntries,
  mapSummary,
  maxCount,
  paintedCountries,
} from '@/views/map-logic'

const world: World = {
  viewBox: [-180, -84, 360, 144],
  countries: [
    { code: 'ES', d: 'M0 0Z' },
    { code: 'FR', d: 'M0 0Z' },
  ],
}
const NOW = Date.parse('2026-10-30T12:00:00Z')

beforeEach(() => setLocale('es'))

describe('paintedCountries', () => {
  it('keeps the countries that are on the map, named, and drops the rest', () => {
    const countries = [
      { key: 'ES', count: 8 },
      { key: null, count: 1 },
      { key: '__other__', count: 2 },
      { key: 'XX', count: 3 },
      { key: 'FR', count: 2 },
    ]
    expect(paintedCountries({ countries }, world)).toEqual([
      { code: 'ES', name: 'España', count: 8 },
      { code: 'FR', name: 'Francia', count: 2 },
    ])
  })

  it('finds the busiest country, or zero', () => {
    expect(maxCount([])).toBe(0)
    expect(
      maxCount([
        { code: 'ES', name: 'a', count: 3 },
        { code: 'FR', name: 'b', count: 9 },
      ]),
    ).toBe(9)
  })
})

describe('mapSummary', () => {
  it.each([
    [2, 0, 'Clics en 2 países'],
    [0, 1, 'Clics en una ubicación'],
    [1, 3, 'Clics en un país y en 3 ubicaciones'],
  ])('says %i countries and %i places', (countries, places, expected) => {
    expect(mapSummary(countries, places)).toBe(expected)
  })
})

describe('country shading', () => {
  const hit = { code: 'ES', name: 'España', count: 8 }

  it('shades by quartile of the busiest country and leaves others plain', () => {
    expect(landClass(hit, 8)).toBe('land t4')
    expect(landClass({ ...hit, count: 2 }, 8)).toBe('land t1')
    expect(landClass(undefined, 8)).toBe('land t0')
  })

  it('titles a country with its name and count', () => {
    expect(countryTitle({ ...hit, count: 12345 })).toBe('España: 12.345')
  })
})

describe('describeGroup', () => {
  const group = { lat: 1, lon: 2, lastAt: '2026-10-30T10:00:00Z' }

  it('gives the count only when several clicks share the place', () => {
    const time = clockTime(group.lastAt, NOW)
    expect(describeGroup({ ...group, count: 1 }, NOW)).toBe(`Ubicación compartida, ${time}`)
    expect(describeGroup({ ...group, count: 3 }, NOW)).toBe(
      `3 clics en esta ubicación, el último ${time}`,
    )
  })
})

describe('legendEntries', () => {
  const painted = [{ code: 'ES', name: 'España', count: 8 }]

  it('has nothing without countries or points', () => {
    expect(legendEntries([], false)).toEqual([])
  })

  it('titles the scale, then none and each quartile', () => {
    expect(legendEntries(painted, false)).toEqual([
      { text: 'Clics por país', swatch: null, title: true },
      { text: 'Ninguno', swatch: 't0', title: false },
      { text: '1–2', swatch: 't1', title: false },
      { text: '3–4', swatch: 't2', title: false },
      { text: '5–6', swatch: 't3', title: false },
      { text: '7–8', swatch: 't4', title: false },
    ])
  })

  it('adds the shared location marker when there are points', () => {
    expect(legendEntries([], true)).toEqual([
      { text: 'Ubicación compartida', swatch: 'pt', title: false },
    ])
    expect(legendEntries(painted, true).at(-1)).toEqual({
      text: 'Ubicación compartida',
      swatch: 'pt',
      title: false,
    })
  })
})
