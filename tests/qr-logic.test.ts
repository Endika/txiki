import { describe, expect, it } from 'vitest'
import {
  ENCODE_OPTIONS,
  PNG_SCALE,
  QUIET,
  darkCells,
  fileName,
  modulesPath,
  pngSide,
  span,
} from '@/views/qr-logic'

const matrix = [
  [true, false, true],
  [false, true, false],
  [false, false, true],
]

describe('QR geometry', () => {
  it('surrounds the modules with a quiet zone on every side', () => {
    expect(QUIET).toBe(4)
    expect(span(matrix)).toBe(11)
  })

  it('scales the PNG by 10 pixels per module', () => {
    expect(PNG_SCALE).toBe(10)
    expect(pngSide(matrix)).toBe(110)
  })

  it('lists the dark modules shifted by the quiet zone', () => {
    expect(darkCells(matrix)).toEqual([
      { x: 4, y: 4 },
      { x: 6, y: 4 },
      { x: 5, y: 5 },
      { x: 6, y: 6 },
    ])
    expect(darkCells([[false]])).toEqual([])
  })

  it('draws every dark module as a unit square in one path', () => {
    expect(modulesPath(matrix)).toBe('M4 4h1v1h-1zM6 4h1v1h-1zM5 5h1v1h-1zM6 6h1v1h-1z')
    expect(modulesPath([])).toBe('')
  })

  it('encodes with medium error correction and no built-in border', () => {
    expect(ENCODE_OPTIONS).toEqual({ ecc: 'M', border: 0 })
  })

  it('names the downloads after the link', () => {
    expect(fileName('txiki-abc', 'svg')).toBe('txiki-abc.svg')
    expect(fileName('txiki-abc', 'png')).toBe('txiki-abc.png')
  })
})
