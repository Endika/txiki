import {
  CapacityError,
  CaptchaError,
  InvalidUrlError,
  NetworkError,
  RateLimitedError,
  RequestError,
} from '@/api/port'
import type { MessageKey } from '@/i18n'
import { noteTooLong } from '@/note-state'
import { shortLink, statsHash, statsLink } from '@/route'
import { normalizeUrl } from '@/url'

export type CreateResult = {
  code: string
  link: string
  stats: string
  hash: string
  saved: boolean
  note: string | null
  noteFailed: boolean
}

export type Submission =
  | { kind: 'invalid-url' }
  | { kind: 'note-too-long' }
  | { kind: 'captcha'; error: MessageKey }
  | { kind: 'ready'; target: string; noteText: string; token: string }

export function errorKey(cause: unknown): MessageKey {
  if (cause instanceof InvalidUrlError) return 'errInvalidUrl'
  if (cause instanceof CaptchaError) return 'errCaptcha'
  if (cause instanceof RateLimitedError) return 'errRateLimited'
  if (cause instanceof CapacityError) return 'errCapacity'
  if (cause instanceof NetworkError) return 'errNetwork'
  if (cause instanceof RequestError) return 'errRequest'
  return 'errGeneric'
}

export function checkSubmission(form: {
  url: string
  note: string
  token: string | null
  captchaFailed: boolean
}): Submission {
  const target = normalizeUrl(form.url)
  if (!target) return { kind: 'invalid-url' }
  const noteText = form.note.trim()
  if (noteTooLong(noteText)) return { kind: 'note-too-long' }
  if (!form.token) {
    return { kind: 'captcha', error: form.captchaFailed ? 'errCaptchaLoad' : 'errCaptchaPending' }
  }
  return { kind: 'ready', target, noteText, token: form.token }
}

export function noteIsTooLong(note: string): boolean {
  return noteTooLong(note.trim())
}

export function clearsOnToken(error: MessageKey | null): boolean {
  return error === 'errCaptchaLoad' || error === 'errCaptchaPending'
}

export function keepsToken(cause: unknown): boolean {
  return cause instanceof InvalidUrlError
}

export function createResult(
  created: { code: string; token: string },
  noteText: string,
  noteSaved: boolean,
  saved: boolean,
  base: string,
): CreateResult {
  return {
    code: created.code,
    link: shortLink(created.code, base),
    stats: statsLink(created.code, created.token, base),
    hash: statsHash(created.code, created.token),
    saved,
    note: noteText !== '' && noteSaved ? noteText : null,
    noteFailed: !noteSaved,
  }
}
