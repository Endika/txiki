import { describe, expect, it } from 'vitest'
import { readNote } from '@/note-state'

const CODE = 'Ab3dE9x'
const TOKEN = 'C'.repeat(43)

describe('readNote', () => {
  it.each([
    ['no blob', null, { kind: 'none' }],
    [
      'a readable blob',
      'AQEBAQEBAQEBAQEB730SPvPMNSCrIEtHhJVCG5mWrG8GTXrGQR6YGxTTTQ',
      { kind: 'text', text: 'CV · Empresa X' },
    ],
    ['a blob of an empty text', 'AgICAgICAgICAgICl2125AXlskMSMl2-MTmd9Q', { kind: 'unreadable' }],
    ['garbage', 'not a blob', { kind: 'unreadable' }],
  ])('reads %s', async (_, blob, expected) => {
    await expect(readNote(TOKEN, CODE, blob)).resolves.toEqual(expected)
  })
})
