import { describe, expect, it } from 'vitest'
import {
  CapacityError,
  CaptchaError,
  InvalidUrlError,
  NetworkError,
  RateLimitedError,
  RequestError,
} from '@/api/port'
import {
  checkSubmission,
  clearsOnToken,
  createResult,
  errorKey,
  keepsToken,
  noteIsTooLong,
} from '@/views/create-logic'

describe('errorKey', () => {
  it.each([
    [new InvalidUrlError(), 'errInvalidUrl'],
    [new CaptchaError(), 'errCaptcha'],
    [new RateLimitedError(), 'errRateLimited'],
    [new CapacityError(), 'errCapacity'],
    [new NetworkError(), 'errNetwork'],
    [new RequestError(400), 'errRequest'],
    [new Error('x'), 'errGeneric'],
    ['x', 'errGeneric'],
  ])('maps %o to %s', (cause, key) => {
    expect(errorKey(cause)).toBe(key)
  })
})

describe('checkSubmission', () => {
  const form = { url: 'example.com/a', note: '', token: 'tok', captchaFailed: false }

  it('is ready with the normalized target, trimmed note and the token', () => {
    expect(checkSubmission({ ...form, note: '  hi  ' })).toEqual({
      kind: 'ready',
      target: 'https://example.com/a',
      noteText: 'hi',
      token: 'tok',
    })
  })

  it('accepts a note of exactly 100 code points once trimmed', () => {
    const note = ` ${'😀'.repeat(100)} `
    expect(checkSubmission({ ...form, note }).kind).toBe('ready')
  })

  it('checks the URL before the note and the note before the captcha', () => {
    const long = '😀'.repeat(101)
    expect(checkSubmission({ ...form, url: 'two words', note: long, token: null })).toEqual({
      kind: 'invalid-url',
    })
    expect(checkSubmission({ ...form, note: long, token: null })).toEqual({
      kind: 'note-too-long',
    })
  })

  it.each([
    [false, 'errCaptchaPending'],
    [true, 'errCaptchaLoad'],
  ])('asks for the captcha when there is no token (failed=%s)', (captchaFailed, error) => {
    expect(checkSubmission({ ...form, token: null, captchaFailed })).toEqual({
      kind: 'captcha',
      error,
    })
  })

  it('treats an empty token as missing', () => {
    expect(checkSubmission({ ...form, token: '' }).kind).toBe('captcha')
  })
})

describe('note and captcha helpers', () => {
  it('measures the note after trimming', () => {
    expect(noteIsTooLong(` ${'a'.repeat(100)} `)).toBe(false)
    expect(noteIsTooLong('a'.repeat(101))).toBe(true)
  })

  it.each([
    ['errCaptchaLoad', true],
    ['errCaptchaPending', true],
    ['errCaptcha', false],
    ['errNetwork', false],
    [null, false],
  ] as const)('clears %s when a token arrives: %s', (error, expected) => {
    expect(clearsOnToken(error)).toBe(expected)
  })

  it('keeps the spent token only when the server rejected the URL', () => {
    expect(keepsToken(new InvalidUrlError())).toBe(true)
    expect(keepsToken(new CaptchaError())).toBe(false)
    expect(keepsToken(new NetworkError())).toBe(false)
  })
})

describe('createResult', () => {
  const created = { code: 'abcdefg', token: 't'.repeat(43) }
  const base = 'https://x.dev/txiki/'

  it('builds the links and keeps the note that was stored', () => {
    expect(createResult(created, 'hi', true, true, base)).toEqual({
      code: 'abcdefg',
      link: 'https://x.dev/txiki/#abcdefg',
      stats: `https://x.dev/txiki/#s/abcdefg.${created.token}`,
      hash: `#s/abcdefg.${created.token}`,
      saved: true,
      note: 'hi',
      noteFailed: false,
    })
  })

  it.each([
    ['no note', '', true, null, false],
    ['a note that failed to save', 'hi', false, null, true],
  ])('has no note for %s', (_label, text, noteSaved, note, noteFailed) => {
    const result = createResult(created, text, noteSaved, false, base)
    expect(result).toMatchObject({ note, noteFailed, saved: false })
  })
})
