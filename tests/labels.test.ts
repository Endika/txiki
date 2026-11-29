import { beforeEach, describe, expect, it } from 'vitest'
import { setLocale } from '@/i18n'
import { deviceLabel, plain } from '@/views/stats/labels'

beforeEach(() => setLocale('es'))

describe('labels', () => {
  it.each([
    ['mobile', 'Móvil'],
    ['tablet', 'Tableta'],
    ['desktop', 'Ordenador'],
    ['toaster', 'toaster'],
  ])('deviceLabel(%s) is %s', (device, expected) => {
    expect(deviceLabel(device)).toBe(expected)
  })

  it.each([
    [null, 'Desconocido'],
    ['Other', 'Otro'],
    ['Firefox', 'Firefox'],
  ])('plain(%j) is %s', (key, expected) => {
    expect(plain(key)).toBe(expected)
  })
})
