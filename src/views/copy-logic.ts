import { t, type MessageKey } from '@/i18n'

export const COPIED_MS = 2000

export type Glyph = 'copy' | 'lock' | 'check'

export interface CopyFeedback {
  label: string
  glyph: Glyph
  failure: string
  revert: boolean
}

export function copyFeedback(ok: boolean, key: MessageKey, glyph: 'copy' | 'lock'): CopyFeedback {
  return {
    label: ok ? t('copied') : t(key),
    glyph: ok ? 'check' : glyph,
    failure: ok ? '' : t('copyFailed'),
    revert: ok,
  }
}
