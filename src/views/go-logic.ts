import { InvalidTargetError, type ClickResult } from '@/api/port'
import type { ClientContext } from './types'

export const MODEL_TIMEOUT_MS = 300

export const LOCATION_OPTIONS: PositionOptions = {
  timeout: 10_000,
  maximumAge: 0,
  enableHighAccuracy: false,
}

export async function resolveWithin<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms)
  })
  try {
    return await Promise.race([promise.catch(() => fallback), timeout])
  } finally {
    clearTimeout(timer)
  }
}

export function modelWithin(read: () => Promise<string | null>): Promise<string | null> {
  return resolveWithin(read(), MODEL_TIMEOUT_MS, null)
}

export function clickRequest(
  client: ClientContext,
  extra: {
    webdriver: boolean
    channel: string | null
    screen: { w: number; h: number }
    model: string | null
  },
) {
  return {
    lang: client.lang,
    tz: client.tz,
    referrer: client.referrer,
    bot: extra.webdriver,
    channel: extra.channel,
    screen: extra.screen,
    model: extra.model,
  }
}

export function once<K, V>(cache: Map<K, Promise<V>>, key: K, start: () => Promise<V>): Promise<V> {
  let pending = cache.get(key)
  if (!pending) {
    pending = start()
    cache.set(key, pending)
    pending.catch(() => cache.delete(key))
  }
  return pending
}

export function failureKind(cause: unknown): 'invalid' | 'failed' {
  return cause instanceof InvalidTargetError ? 'invalid' : 'failed'
}

export function asksLocation(click: ClickResult, canLocate: boolean): boolean {
  return click.askLocation && click.locationToken !== null && canLocate
}
