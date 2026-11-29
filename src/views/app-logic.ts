import { isLocale, type Locale } from '@/i18n'
import type { Route } from '@/route'

export const STORAGE_KEY = 'txiki.locale'

export type Gate = 'framed' | 'privacy' | 'config' | 'open'

export function readStoredLocale(storage: Storage): Locale | null {
  try {
    const value = storage.getItem(STORAGE_KEY)
    return isLocale(value) ? value : null
  } catch {
    return null
  }
}

export function storeLocale(storage: Storage, locale: Locale): void {
  try {
    storage.setItem(STORAGE_KEY, locale)
  } catch {
    // Storage can be blocked; the choice then lasts only for this visit.
  }
}

export function widthOf(route: Route): 'narrow' | 'mid' | 'wide' {
  if (route.kind === 'stats') return 'wide'
  if (route.kind === 'links') return 'mid'
  return 'narrow'
}

export function currentNav(route: Route): { create: boolean; links: boolean } {
  return { create: route.kind === 'home', links: route.kind === 'links' || route.kind === 'stats' }
}

export function gateFor(route: Route, framed: boolean, hasApi: boolean): Gate {
  if (framed) return 'framed'
  if (route.kind === 'privacy') return 'privacy'
  return hasApi ? 'open' : 'config'
}
