export const QUIET = 4
export const PNG_SCALE = 10
export const ENCODE_OPTIONS = { ecc: 'M', border: 0 } as const

type Matrix = readonly (readonly boolean[])[]

export function span(matrix: Matrix): number {
  return matrix.length + QUIET * 2
}

export function pngSide(matrix: Matrix): number {
  return span(matrix) * PNG_SCALE
}

export function darkCells(matrix: Matrix): { x: number; y: number }[] {
  return matrix.flatMap((row, y) =>
    row.flatMap((dark, x) => (dark ? [{ x: x + QUIET, y: y + QUIET }] : [])),
  )
}

export function modulesPath(matrix: Matrix): string {
  return darkCells(matrix)
    .map(({ x, y }) => `M${x} ${y}h1v1h-1z`)
    .join('')
}

export function fileName(name: string, extension: 'svg' | 'png'): string {
  return `${name}.${extension}`
}
