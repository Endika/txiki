import type { Stats } from '@/api/port'
import { t } from '@/i18n'
import { normalizeChannel, shortLink, statsLink } from '@/route'
import { displayTarget } from '@/url'
import { shortDate } from '@/format'

export interface ChannelState {
  channel: string
  link: string
  qr: { link: string; name: string } | null
}

export function qrName(code: string, channel = ''): string {
  return channel === '' ? `txiki-${code}` : `txiki-${code}-${channel}`
}

export function channelState(code: string, base: string, raw: string): ChannelState {
  const channel = normalizeChannel(raw)
  const link = shortLink(code, base, channel)
  return {
    channel,
    link,
    qr: channel === '' ? null : { link, name: qrName(code, channel) },
  }
}

export function ownerLinks(
  code: string,
  token: string,
  base: string,
): { short: string; key: string } {
  return { short: shortLink(code, base), key: statsLink(code, token, base) }
}

export function targetLine(stats: Pick<Stats, 'target' | 'createdAt'>): string {
  return `→ ${displayTarget(stats.target)} · ${t('statsCreated', { date: shortDate(stats.createdAt) })}`
}
