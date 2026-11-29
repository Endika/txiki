import { describe, expect, it } from 'vitest'
import {
  canZoomOut,
  dotSize,
  fitViewBox,
  groupPoints,
  osmHref,
  percentAt,
  popoverPlacement,
  project,
  sameView,
  tier,
  tierRanges,
  type ViewBox,
  type World,
} from '@/map'
import { setLocale } from '@/i18n'
import { WORLD } from '@/world-data'

const world: World = { viewBox: [-180, -84, 360, 144], countries: [] }

const at = (lat: number, lon: number, when = '2026-10-01T10:00:00Z') => ({ lat, lon, at: when })

describe('project', () => {
  it('uses lon as x and flips lat into y', () => {
    expect(project(40.4, -3.7)).toEqual({ x: -3.7, y: -40.4 })
  })
})

describe('groupPoints', () => {
  it('groups coordinates equal at two decimals and keeps the latest time', () => {
    const groups = groupPoints([
      at(40.4168, -3.7038, '2026-10-01T10:00:00Z'),
      at(40.4171, -3.7041, '2026-10-03T10:00:00Z'),
      at(40.4199, -3.7038, '2026-10-02T10:00:00Z'),
    ])
    expect(groups).toEqual([{ lat: 40.42, lon: -3.7, count: 3, lastAt: '2026-10-03T10:00:00Z' }])
  })

  it('keeps nearby but different coordinates apart', () => {
    expect(groupPoints([at(40.41, -3.7), at(40.43, -3.7)])).toHaveLength(2)
  })

  it('orders groups by most recent click first', () => {
    const groups = groupPoints([
      at(1, 1, '2026-10-01T10:00:00Z'),
      at(2, 2, '2026-10-03T10:00:00Z'),
      at(3, 3, '2026-10-02T10:00:00Z'),
    ])
    expect(groups.map((g) => g.lat)).toEqual([2, 3, 1])
  })

  it('is deterministic when times tie', () => {
    const a = groupPoints([at(5, 5), at(1, 9), at(1, 2)])
    const b = groupPoints([at(1, 2), at(5, 5), at(1, 9)])
    expect(a).toEqual(b)
  })

  it('never reports a negative zero', () => {
    const [g] = groupPoints([at(-0.001, -0.002)])
    expect([Object.is(g!.lat, 0), Object.is(g!.lon, 0)]).toEqual([true, true])
  })

  it('keeps the first spelling when two clicks share an instant', () => {
    const [g] = groupPoints([
      at(1, 1, '2026-10-01T10:00:00Z'),
      at(1, 1, '2026-10-01T10:00:00.000Z'),
    ])
    expect(g!.lastAt).toBe('2026-10-01T10:00:00Z')
  })

  it('returns nothing for no points', () => {
    expect(groupPoints([])).toEqual([])
  })
})

describe('fitViewBox', () => {
  it('shows the whole world with no points', () => {
    expect(fitViewBox([], world)).toBe(world.viewBox)
  })

  it('zooms to the minimum size around a single point and keeps the aspect ratio', () => {
    const [x, y, w, h] = fitViewBox(groupPoints([at(40.42, -3.7)]), world)
    expect(w).toBeGreaterThanOrEqual(8)
    expect(w / h).toBeCloseTo(360 / 144)
    expect(x + w / 2).toBeCloseTo(-3.7)
    expect(y + h / 2).toBeCloseTo(-40.42)
  })

  it('covers two far apart points with margin', () => {
    const [x, y, w, h] = fitViewBox(groupPoints([at(40.4, -3.7), at(-33.9, 151.2)]), world)
    expect(x).toBeLessThan(-3.7)
    expect(x + w).toBeGreaterThan(151.2)
    expect(y).toBeLessThan(-40.4)
    expect(y + h).toBeGreaterThan(33.9)
    expect(w / h).toBeCloseTo(360 / 144)
  })

  it('falls back to the world when the points span all of it', () => {
    const groups = groupPoints([at(0, -179), at(0, 179)])
    expect(fitViewBox(groups, world)).toBe(world.viewBox)
  })

  it('grows the box to the vertical span when it is taller than wide', () => {
    const [x, y, w, h] = fitViewBox(groupPoints([at(60, 10), at(-20, 10)]), world)
    expect([x, y, w, h]).toEqual([-120, -72, 260, 104].map((n) => expect.closeTo(n)))
  })

  it('uses the vertical span only when it needs more room than the width gives', () => {
    const [, , w, h] = fitViewBox(groupPoints([at(1.5, 10), at(-1.5, 10)]), world)
    expect([w, h]).toEqual([expect.closeTo(9.75), expect.closeTo(3.9)])
  })

  it('returns the very same world box when the fit is exactly as large', () => {
    const small: World = { viewBox: [0, 0, 130, 52], countries: [] }
    expect(fitViewBox(groupPoints([at(0, 0), at(0, 100)]), small)).toBe(small.viewBox)
  })

  it('never leaves the world', () => {
    for (const [lat, lon] of [
      [83, 179.9],
      [-59, -179.9],
      [83, -179.9],
      [-59, 179.9],
    ] as const) {
      const [x, y, w, h] = fitViewBox(groupPoints([at(lat, lon)]), world)
      expect(x).toBeGreaterThanOrEqual(-180)
      expect(y).toBeGreaterThanOrEqual(-84)
      expect(x + w).toBeLessThanOrEqual(180 + 1e-9)
      expect(y + h).toBeLessThanOrEqual(60 + 1e-9)
    }
  })
})

describe('tier', () => {
  it('is 0 without clicks and 4 at the maximum', () => {
    expect(tier(0, 10)).toBe(0)
    expect(tier(10, 10)).toBe(4)
    expect(tier(1, 1)).toBe(4)
    expect(tier(5, 0)).toBe(0)
    expect(tier(-1, 10)).toBe(0)
  })

  it('splits the maximum into quartiles, rounding up', () => {
    expect(tier(1, 100)).toBe(1)
    expect(tier(25, 100)).toBe(1)
    expect(tier(26, 100)).toBe(2)
    expect(tier(50, 100)).toBe(2)
    expect(tier(51, 100)).toBe(3)
    expect(tier(75, 100)).toBe(3)
    expect(tier(76, 100)).toBe(4)
  })
})

describe('tierRanges', () => {
  it.each([
    [1, [{ tier: 4, label: '1' }]],
    [
      2,
      [
        { tier: 2, label: '1' },
        { tier: 4, label: '2' },
      ],
    ],
    [
      100,
      [
        { tier: 1, label: '1–25' },
        { tier: 2, label: '26–50' },
        { tier: 3, label: '51–75' },
        { tier: 4, label: '76–100' },
      ],
    ],
  ])('labels the quartiles for a maximum of %i', (max, expected) => {
    setLocale('es')
    expect(tierRanges(max)).toEqual(expected)
  })
})

describe('dotSize', () => {
  it.each([
    [1, 12],
    [2, 16],
    [4, 20],
    [8, 24],
    [1000, 24],
  ])('sizes %i clicks as %ipx, capped at 24', (count, size) => {
    expect(dotSize(count)).toBe(size)
  })
})

describe('WORLD', () => {
  const codes = WORLD.countries.map((c) => c.code)

  it('has the countries we need and no Antarctica', () => {
    expect(codes.length).toBeGreaterThanOrEqual(170)
    expect(codes.every((c) => /^[A-Z]{2}$/.test(c))).toBe(true)
    expect(new Set(codes).size).toBe(codes.length)
    for (const c of ['ES', 'FR', 'US', 'XK']) expect(codes).toContain(c)
    expect(codes).not.toContain('AQ')
  })

  it('has a drawable path for every country', () => {
    for (const c of WORLD.countries) expect(c.d).toMatch(/^(M[^MZ]+Z)+$/)
  })
})

describe('osmHref', () => {
  it('rounds to two decimals in the marker and the zoomed view', () => {
    expect(osmHref(40.41678, -3.70379)).toBe(
      'https://www.openstreetmap.org/?mlat=40.42&mlon=-3.70#map=13/40.42/-3.70',
    )
  })
})

describe('views of the map', () => {
  const fit: ViewBox = [-10, -20, 40, 16]
  const group = (lat: number, lon: number, count = 1) => ({ lat, lon, count, lastAt: 'x' })

  it('compares boxes value by value', () => {
    expect(sameView([1, 2, 3, 4], [1, 2, 3, 4])).toBe(true)
    expect(sameView([1, 2, 3, 4], [1, 2, 3, 5])).toBe(false)
    expect(sameView([1, 2, 3, 4], [0, 2, 3, 4])).toBe(false)
  })

  it('offers to zoom out only with points that are fitted tighter than the world', () => {
    expect(canZoomOut([group(1, 1)], fit, world)).toBe(true)
    expect(canZoomOut([], fit, world)).toBe(false)
    expect(canZoomOut([group(1, 1)], world.viewBox, world)).toBe(false)
  })

  it('places a dot as a percentage of the box', () => {
    expect(percentAt([-10, -20, 40, 16], 10, 0)).toEqual({ left: '25.000%', top: '62.500%' })
  })
})

describe('popoverPlacement', () => {
  const view: ViewBox = [0, 0, 100, 100]
  const frame = { width: 200, height: 100 }
  const at = (lat: number, lon: number, count = 1) => ({ lat, lon, count, lastAt: 'x' })

  it('has no placement before the map has a size', () => {
    expect(popoverPlacement(view, at(-10, 50), { width: 0, height: 0 }, 40)).toBeNull()
  })

  it('hangs below a dot in the upper half, clear of the dot', () => {
    expect(popoverPlacement(view, at(-10, 50), frame, 40)).toEqual({
      left: 80,
      side: 'top',
      offset: 10 + 6 + 4,
    })
  })

  it('stands above a dot in the lower half', () => {
    expect(popoverPlacement(view, at(-80, 50), frame, 40)).toEqual({
      left: 80,
      side: 'bottom',
      offset: 20 + 6 + 4,
    })
  })

  it('treats the exact middle as the upper half', () => {
    expect(popoverPlacement(view, at(-50, 50), frame, 40)?.side).toBe('top')
  })

  it('keeps a margin from both edges', () => {
    expect(popoverPlacement(view, at(-10, 0), frame, 40)?.left).toBe(4)
    expect(popoverPlacement(view, at(-10, 100), frame, 40)?.left).toBe(156)
  })

  it('measures from the corner of a zoomed box', () => {
    expect(popoverPlacement([10, 20, 100, 100], at(-30, 60), frame, 40)).toEqual({
      left: 80,
      side: 'top',
      offset: 10 + 6 + 4,
    })
  })

  it('leaves more room for bigger dots', () => {
    expect(popoverPlacement(view, at(-10, 50, 8), frame, 40)?.offset).toBe(10 + 12 + 4)
  })
})
