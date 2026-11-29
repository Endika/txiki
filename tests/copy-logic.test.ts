import { beforeEach, describe, expect, it } from 'vitest'
import { setLocale } from '@/i18n'
import { COPIED_MS, copyFeedback } from '@/views/copy-logic'

beforeEach(() => setLocale('es'))

describe('copyFeedback', () => {
  it('confirms a copy with a check and goes back after two seconds', () => {
    expect(COPIED_MS).toBe(2000)
    expect(copyFeedback(true, 'copyKey', 'lock')).toEqual({
      label: 'Copiado',
      glyph: 'check',
      failure: '',
      revert: true,
    })
  })

  it('keeps the button as it was and explains a failed copy', () => {
    expect(copyFeedback(false, 'copyKey', 'lock')).toEqual({
      label: 'Copiar llave privada',
      glyph: 'lock',
      failure: 'Seleccionado: pulsa Ctrl+C para copiar.',
      revert: false,
    })
  })
})
