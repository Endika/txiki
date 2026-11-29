import { beforeEach, describe, expect, it } from 'vitest'
import { formatNumber, relativeTime } from '@/format'
import { setLocale, t } from '@/i18n'
import { hostOf, rowText, runPool, summarize } from '@/views/links-logic'

const NOW = Date.parse('2026-10-30T12:00:00Z')
const link = { code: 'abcdefg', target: 'https://example.com/a?b=1' }

beforeEach(() => {
  setLocale('es')
})

describe('summarize', () => {
  it.each([
    [{ kind: 'text', text: 'CV' } as const, 'CV'],
    [{ kind: 'none' } as const, null],
    [{ kind: 'unreadable' } as const, null],
  ])('keeps the note only when it was readable (%o)', (note, expected) => {
    expect(summarize({ total: 3, lastAt: 'x' }, note)).toEqual({
      total: 3,
      lastAt: 'x',
      note: expected,
    })
  })
})

describe('hostOf', () => {
  it('shows the destination without scheme, or nothing when the target is unknown', () => {
    expect(hostOf(link)).toBe('example.com/a?b=1')
    expect(hostOf({ target: '' })).toBe('')
  })
})

describe('rowText', () => {
  it('shows a placeholder count while the stats are loading', () => {
    expect(rowText(link, undefined, NOW)).toEqual({
      title: 'abcdefg',
      titled: false,
      host: 'example.com/a?b=1',
      count: '…',
      when: '',
      fresh: false,
    })
  })

  it.each([
    ['gone', 'linkUnavailable'],
    ['error', 'linkLoadError'],
  ] as const)('explains a %s link instead of counting clicks', (summary, key) => {
    const text = rowText(link, summary, NOW)
    expect(text).toMatchObject({ count: '', when: t(key), fresh: false, titled: false })
  })

  it('counts clicks and says how long ago the last one was', () => {
    const lastAt = '2026-10-30T11:00:00Z'
    const text = rowText(link, { total: 1234, lastAt, note: null }, NOW)
    expect(text).toMatchObject({
      count: formatNumber(1234),
      when: relativeTime(lastAt, NOW),
      fresh: true,
    })
  })

  it('does not call an old click fresh', () => {
    const lastAt = '2026-10-20T11:00:00Z'
    expect(rowText(link, { total: 2, lastAt, note: null }, NOW).fresh).toBe(false)
  })

  it('says there are no clicks yet', () => {
    expect(rowText(link, { total: 0, lastAt: null, note: null }, NOW)).toMatchObject({
      count: '0',
      when: t('noClicks'),
      fresh: false,
    })
  })

  it('uses the note as title and moves the code before the host', () => {
    const text = rowText(link, { total: 0, lastAt: null, note: 'CV' }, NOW)
    expect(text).toMatchObject({ title: 'CV', titled: true, host: 'abcdefg · example.com/a?b=1' })
  })

  it('shows just the code under a note when the host is unknown', () => {
    const text = rowText(
      { code: 'abcdefg', target: '' },
      { total: 0, lastAt: null, note: 'CV' },
      NOW,
    )
    expect(text.host).toBe('abcdefg')
  })
})

describe('runPool', () => {
  it('never runs more than the limit at once and handles every item', async () => {
    let active = 0
    let peak = 0
    const seen: number[] = []
    await runPool([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      active++
      peak = Math.max(peak, active)
      await new Promise((resolve) => setTimeout(resolve, 1))
      seen.push(n)
      active--
      return true
    })
    expect(peak).toBe(3)
    expect(seen.sort()).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('stops a worker when the work says so', async () => {
    const seen: number[] = []
    await runPool([1, 2, 3], 1, async (n) => {
      seen.push(n)
      return n < 2
    })
    expect(seen).toEqual([1, 2])
  })
})
