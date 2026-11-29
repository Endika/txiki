import { beforeEach, describe, expect, it } from 'vitest'
import { setLocale } from '@/i18n'
import { deviceLabel, plain } from '@/views/stats/labels'

beforeEach(() => setLocale('es'))

describe('labels', () => {
  it.each([
    ['tablet', 'Tableta'],
    ['desktop', 'Ordenador'],
  ])('deviceLabel(%s) is %s', (device, expected) => {
    expect(deviceLabel(device)).toBe(expected)
  })

  it.each([
    [null, 'Desconocido'],
    ['Other', 'Otro'],
  ])('plain(%j) is %s', (key, expected) => {
    expect(plain(key)).toBe(expected)
  })
})
