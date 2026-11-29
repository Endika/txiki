import { decryptNote, NOTE_MAX } from '@/note-crypto'

export type NoteState = { kind: 'none' } | { kind: 'text'; text: string } | { kind: 'unreadable' }

export function noteLength(text: string): number {
  return [...text].length
}

export function noteTooLong(text: string): boolean {
  return noteLength(text) > NOTE_MAX
}

export async function readNote(
  token: string,
  code: string,
  blob: string | null,
): Promise<NoteState> {
  if (blob === null) return { kind: 'none' }
  const text = await decryptNote(token, code, blob)
  return text === null || text === '' ? { kind: 'unreadable' } : { kind: 'text', text }
}

export type NoteSave = { kind: 'too-long' } | { kind: 'save'; text: string | null }

export function planNoteSave(value: string): NoteSave {
  const text = value.trim()
  if (noteTooLong(text)) return { kind: 'too-long' }
  return { kind: 'save', text: text === '' ? null : text }
}

export function noteFromText(text: string | null): NoteState {
  return text === null ? { kind: 'none' } : { kind: 'text', text }
}

export function draftOf(note: NoteState): string {
  return note.kind === 'text' ? note.text : ''
}
