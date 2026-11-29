import type { Stats } from '@/api/port'
import { t } from '@/i18n'
import { country, deviceLabel, plain } from './labels'

type Click = Stats['recent'][number]

export function clickLine(click: Click): string {
  const parts = [
    click.city ?? country(click.country),
    deviceLabel(click.device),
    plain(click.browser),
  ]
  if (click.network) parts.push(click.network)
  if (click.referrerHost) parts.push(t('viaWeb', { host: click.referrerHost }))
  return parts.join(' · ')
}

export function coordinates(point: { lat: number; lon: number }): string {
  return `${point.lat.toFixed(2)}, ${point.lon.toFixed(2)}`
}

export function placesNote(count: number): string | null {
  return count > 0 ? t('blockRecentPlaces', { n: count }) : null
}
