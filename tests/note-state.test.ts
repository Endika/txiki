import { describe, expect, it } from 'vitest'
import { draftOf, noteFromText, planNoteSave, readNote } from '@/note-state'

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

describe('note editing', () => {
  it.each([
    ['trims the note', '  CV  ', { kind: 'save', text: 'CV' }],
    ['clears on blank', '   ', { kind: 'save', text: null }],
    ['accepts 100 code points', '😀'.repeat(100), { kind: 'save', text: '😀'.repeat(100) }],
    ['refuses 101 code points', '😀'.repeat(101), { kind: 'too-long' }],
    ['measures after trimming', ` ${'a'.repeat(100)} `, { kind: 'save', text: 'a'.repeat(100) }],
  ])('plans a save that %s', (_label, value, expected) => {
    expect(planNoteSave(value)).toEqual(expected)
  })

  it('turns a saved text into a state and back into a draft', () => {
    expect(noteFromText(null)).toEqual({ kind: 'none' })
    expect(noteFromText('CV')).toEqual({ kind: 'text', text: 'CV' })
    expect(draftOf({ kind: 'text', text: 'CV' })).toBe('CV')
    expect(draftOf({ kind: 'none' })).toBe('')
    expect(draftOf({ kind: 'unreadable' })).toBe('')
  })
})
