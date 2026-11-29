export function displayTarget(target: string): string {
  try {
    const url = new URL(target)
    const path = url.pathname === '/' ? '' : url.pathname
    return `${url.host}${path}${url.search}`
  } catch {
    return target
  }
}

export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//i, '')
}

export function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

const OTHER_SCHEME = /^(javascript|data|vbscript|file|blob|mailto|tel|about):/i

export function normalizeUrl(input: string): string | null {
  const text = input.trim()
  if (!text || /\s/.test(text)) return null
  // Stryker disable next-line ConditionalExpression: defence in depth, every such scheme already fails the URL parse or the checks below
  if (OTHER_SCHEME.test(text)) return null
  const candidate = text.includes('://') ? text : `https://${text}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (url.username || url.password) return null
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null
    return candidate
  } catch {
    return null
  }
}
