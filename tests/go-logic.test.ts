import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InvalidTargetError, NetworkError } from '@/api/port'
import {
  LOCATION_OPTIONS,
  asksLocation,
  clickRequest,
  failureKind,
  modelWithin,
  once,
  resolveWithin,
} from '@/views/go-logic'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('resolveWithin', () => {
  it('returns the value and leaves no timer behind', async () => {
    await expect(resolveWithin(Promise.resolve('a'), 50, 'x')).resolves.toBe('a')
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([
    ['rejects', () => Promise.reject(new Error('no'))],
    ['never settles', () => new Promise<string>(() => {})],
  ])('falls back to the default when the promise %s', async (_label, make) => {
    const result = resolveWithin(make(), 50, 'x')
    await vi.advanceTimersByTimeAsync(49)
    await vi.advanceTimersByTimeAsync(1)
    await expect(result).resolves.toBe('x')
  })

  it('does not give up before the time is up', async () => {
    let done = false
    void resolveWithin(new Promise<string>(() => {}), 50, 'x').then(() => (done = true))
    await vi.advanceTimersByTimeAsync(49)
    expect(done).toBe(false)
  })
})

describe('modelWithin', () => {
  it('waits at most 300 ms for the device model', async () => {
    let done = false
    void modelWithin(() => new Promise<string | null>(() => {})).then((m) => {
      done = m === null
    })
    await vi.advanceTimersByTimeAsync(299)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(done).toBe(true)
  })

  it('passes the model through', async () => {
    await expect(modelWithin(async () => 'Pixel 8')).resolves.toBe('Pixel 8')
  })
})

describe('clickRequest', () => {
  it('sends the client context, the bot flag and the page details', () => {
    const client = { lang: 'es-ES', tz: 'Europe/Madrid', referrer: 'https://a.dev/' }
    const request = clickRequest(client, {
      webdriver: true,
      channel: 'ig',
      screen: { w: 1, h: 2 },
      model: 'M',
    })
    expect(request).toEqual({
      lang: 'es-ES',
      tz: 'Europe/Madrid',
      referrer: 'https://a.dev/',
      bot: true,
      channel: 'ig',
      screen: { w: 1, h: 2 },
      model: 'M',
    })
  })
})

describe('once', () => {
  it('starts a request once per key and shares it', async () => {
    const cache = new Map<string, Promise<number>>()
    const start = vi.fn(() => Promise.resolve(1))
    const first = once(cache, 'a', start)
    expect(once(cache, 'a', start)).toBe(first)
    await first
    expect(start).toHaveBeenCalledTimes(1)
    once(cache, 'b', start)
    expect(start).toHaveBeenCalledTimes(2)
  })

  it('forgets a failed request so that it is asked again', async () => {
    const cache = new Map<string, Promise<number>>()
    const failing = once(cache, 'a', () => Promise.reject(new Error('x')))
    expect(cache.has('a')).toBe(true)
    await failing.catch(() => {})
    expect(cache.has('a')).toBe(false)
  })
})

describe('click outcome helpers', () => {
  it('tells an invalid destination from a failed request', () => {
    expect(failureKind(new InvalidTargetError())).toBe('invalid')
    expect(failureKind(new NetworkError())).toBe('failed')
  })

  it.each([
    [true, 'tok', true, true],
    [false, 'tok', true, false],
    [true, null, true, false],
    [true, 'tok', false, false],
  ])('asks for the location: ask=%s token=%s geolocation=%s -> %s', (ask, token, can, expected) => {
    expect(
      asksLocation({ target: 'https://a.dev/', askLocation: ask, locationToken: token }, can),
    ).toBe(expected)
  })

  it('never uses a cached or high accuracy position', () => {
    expect(LOCATION_OPTIONS).toEqual({ timeout: 10_000, maximumAge: 0, enableHighAccuracy: false })
  })
})
