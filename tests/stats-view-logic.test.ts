import { beforeEach, describe, expect, it } from 'vitest'
import { dayLabel } from '@/format'
import { setLocale } from '@/i18n'
import { captionText, dayAxis, hasMapData, hourAxis, summaryText } from '@/views/stats/blocks-logic'
import { channelState, ownerLinks, qrName, targetLine } from '@/views/stats/dashboard-logic'
import { clickLine, coordinates, placesNote } from '@/views/stats/feed-logic'

const CODE = 'abcdefg'
const TOKEN = 'T'.repeat(43)
const BASE = 'https://x.dev/txiki/'

const click = {
  at: '2026-10-30T10:00:00Z',
  country: 'ES',
  browser: 'Safari',
  os: 'iOS',
  device: 'mobile',
  referrerHost: null,
  network: null,
  city: null,
  channel: null,
}

beforeEach(() => setLocale('es'))

describe('chart axes', () => {
  it('labels the first, middle and last of the 14 days', () => {
    const now = new Date(2026, 9, 30, 12).getTime()
    expect(dayAxis(now)).toEqual({
      today: '2026-10-30',
      labels: [dayLabel('2026-10-17'), dayLabel('2026-10-23'), 'hoy'],
    })
  })

  it('writes the unit only on the first hour tick', () => {
    expect(hourAxis()).toEqual(['0 h', '6', '12', '18', '23'])
  })
})

describe('captions', () => {
  const label = (key: string | null) => `<${key}>`

  it('lists the first five items and folds the rest into “Otros”', () => {
    const items = [1, 2, 3, 4, 5, 6].map((n) => ({ key: `k${n}`, count: n }))
    expect(summaryText(items, label)).toBe('<k1> 1 · <k2> 2 · <k3> 3 · <k4> 4 · Otros 11')
  })

  it('names the server’s other bucket without asking the label', () => {
    expect(
      summaryText(
        [
          { key: 'a', count: 2 },
          { key: '__other__', count: 1 },
        ],
        label,
      ),
    ).toBe('<a> 2 · Otros 1')
  })

  it('has no caption without items', () => {
    expect(captionText('withDevices', [], label)).toBeNull()
    expect(captionText('withDevices', [{ key: 'a', count: 2 }], label)).toBe('Dispositivos: <a> 2')
  })
})

describe('hasMapData', () => {
  const point = { lat: 1, lon: 2, at: 'x' }
  it.each([
    ['nothing', [], [], false],
    ['only the server’s other bucket', [], [{ key: '__other__', count: 1 }], false],
    ['only unknown countries', [], [{ key: null, count: 1 }], false],
    ['a country', [], [{ key: 'ES', count: 1 }], true],
    ['a point', [point], [], true],
  ])('is decided for %s', (_label, points, countries, expected) => {
    expect(hasMapData({ points, countries })).toBe(expected)
  })
})

describe('channel generator', () => {
  it('normalizes the typed channel and builds its link and QR', () => {
    expect(channelState(CODE, BASE, 'Insta Gram!')).toEqual({
      channel: 'insta-gram',
      link: `${BASE}#${CODE}/insta-gram`,
      qr: { link: `${BASE}#${CODE}/insta-gram`, name: `txiki-${CODE}-insta-gram` },
    })
  })

  it('has no QR for an empty channel and links the plain short link', () => {
    expect(channelState(CODE, BASE, '!!')).toEqual({
      channel: '',
      link: `${BASE}#${CODE}`,
      qr: null,
    })
  })

  it('names QR downloads after the code and channel', () => {
    expect(qrName(CODE)).toBe('txiki-abcdefg')
    expect(qrName(CODE, 'tv')).toBe('txiki-abcdefg-tv')
  })
})

describe('dashboard texts', () => {
  it('builds the public link and the private key link', () => {
    expect(ownerLinks(CODE, TOKEN, BASE)).toEqual({
      short: `${BASE}#${CODE}`,
      key: `${BASE}#s/${CODE}.${TOKEN}`,
    })
  })

  it('says where the link goes and when it was created', () => {
    const line = targetLine({
      target: 'https://example.com/a?b=1',
      createdAt: '2026-10-16T10:00:00Z',
    })
    expect(line).toBe('→ example.com/a?b=1 · creado el 16 oct')
  })
})

describe('feed', () => {
  it('names where, with what and how a visitor came, skipping what is unknown', () => {
    expect(clickLine(click)).toBe('España · Móvil · Safari')
    expect(clickLine({ ...click, city: 'Vigo', network: 'Orange', referrerHost: 'a.com' })).toBe(
      'Vigo · Móvil · Safari · Orange · desde a.com',
    )
  })

  it('rounds coordinates to two decimals', () => {
    expect(coordinates({ lat: 40.41678, lon: -3.70379 })).toBe('40.42, -3.70')
  })

  it('mentions shared places only when there are some', () => {
    expect(placesNote(0)).toBeNull()
    expect(placesNote(3)).toBe('ubicación compartida en 3')
  })
})
