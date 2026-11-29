import { isCode, isToken } from '@/api/port'

export type SavedLink = { code: string; token: string; target: string; createdAt: string }

const KEY = 'txiki.links'

function isSavedLink(value: unknown): value is SavedLink {
  if (!(value instanceof Object)) return false
  const v = value as Record<string, unknown>
  return (
    isCode(v.code) &&
    isToken(v.token) &&
    typeof v.target === 'string' &&
    typeof v.createdAt === 'string'
  )
}

// Stryker disable BlockStatement: a failed parse yielding undefined instead of null ends in the same empty list
function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}
// Stryker restore BlockStatement

function parse(raw: string | null): SavedLink[] {
  // Stryker disable next-line ConditionalExpression: JSON.parse(null) is null, which the array check below turns into the same empty list
  if (raw === null) return []
  const data = parseJson(raw)
  if (!Array.isArray(data)) return []
  return data.filter(isSavedLink).map((l) => ({
    code: l.code,
    token: l.token,
    target: l.target,
    createdAt: l.createdAt,
  }))
}

export function loadLinks(s: Storage): SavedLink[] {
  try {
    return parse(s.getItem(KEY))
  } catch {
    return []
  }
}

function write(s: Storage, links: SavedLink[]): boolean {
  try {
    s.setItem(KEY, JSON.stringify(links))
    return true
  } catch {
    return false
  }
}

export function saveLink(s: Storage, link: SavedLink): boolean {
  if (!isSavedLink(link)) return false
  let current: SavedLink[]
  try {
    current = parse(s.getItem(KEY))
  } catch {
    return false
  }
  return write(s, [link, ...current.filter((l) => l.code !== link.code)])
}

export function removeLink(s: Storage, code: string): void {
  write(
    s,
    loadLinks(s).filter((l) => l.code !== code),
  )
}

export function importLink(s: Storage, link: SavedLink): void {
  if (!loadLinks(s).some((l) => l.code === link.code)) saveLink(s, link)
}
