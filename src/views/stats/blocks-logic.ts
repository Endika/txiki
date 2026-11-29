import type { Stats } from '@/api/port'
import { OTHER_KEY, collapse, type BarItem } from '@/charts'
import { dayLabel, localDay, shiftDay } from '@/format'
import { t, type MessageKey } from '@/i18n'

export const DAYS = 14
export const HOUR_TICKS = [0, 6, 12, 18, 23]
const CAPTION_ITEMS = 5

export function dayAxis(now: number): { today: string; labels: string[] } {
  const today = localDay(now)
  const start = shiftDay(today, -(DAYS - 1))
  const mid = shiftDay(today, -Math.floor(DAYS / 2))
  return { today, labels: [dayLabel(start), dayLabel(mid), t('today')] }
}

export function hourAxis(): string[] {
  return HOUR_TICKS.map((hour, i) => (i === 0 ? t('hourShort', { h: hour }) : String(hour)))
}

export function summaryText(items: BarItem[], label: (key: string | null) => string): string {
  return collapse(items, CAPTION_ITEMS)
    .map((i) => `${i.key === OTHER_KEY ? t('other') : label(i.key)} ${i.count}`)
    .join(' · ')
}

export function captionText(
  title: MessageKey,
  items: BarItem[],
  label: (key: string | null) => string,
): string | null {
  return items.length > 0 ? `${t(title)}: ${summaryText(items, label)}` : null
}

export function hasMapData(stats: Pick<Stats, 'points' | 'countries'>): boolean {
  return stats.points.length > 0 || stats.countries.some((c) => c.key && c.key !== OTHER_KEY)
}
