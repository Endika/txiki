import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requireEnv } from '../../supabase/functions/_shared/env.ts'

describe('requireEnv', () => {
  const get = vi.fn<(name: string) => string | undefined>()

  beforeEach(() => {
    get.mockReset()
    vi.stubGlobal('Deno', { env: { get } })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns the value of the requested variable', () => {
    get.mockImplementation((name) => (name === 'TURNSTILE_SECRET' ? 's3cret' : undefined))
    expect(requireEnv('TURNSTILE_SECRET')).toBe('s3cret')
  })

  it.each([undefined, ''])('throws naming the variable when it is %j', (value) => {
    get.mockReturnValue(value)
    expect(() => requireEnv('SERVICE_KEY')).toThrow('missing env SERVICE_KEY')
  })
})
