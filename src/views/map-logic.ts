import type { Stats } from '@/api/port'
import { clockTime, countryName, formatNumber } from '@/format'
import { t, tCount } from '@/i18n'
import { tier, tierRanges, type PointGroup, type World } from '@/map'

export interface Painted {
  code: string
  name: string
  count: number
}

export interface LegendEntry {
  text: string
  swatch: string | null
  title: boolean
}

export function paintedCountries(stats: Pick<Stats, 'countries'>, world: World): Painted[] {
  const known = new Set(world.countries.map((c) => c.code))
  const out: Painted[] = []
  for (const c of stats.countries) {
    // Stryker disable next-line ConditionalExpression: the null check only narrows the type, an unknown code is skipped by the next one
    if (c.key === null || !known.has(c.key)) continue
    out.push({ code: c.key, name: countryName(c.key) ?? c.key, count: c.count })
  }
  return out
}

export function maxCount(painted: Painted[]): number {
  return Math.max(0, ...painted.map((c) => c.count))
}

export function mapSummary(countries: number, places: number): string {
  const parts: string[] = []
  if (countries > 0) parts.push(tCount('mapInCountries', countries))
  if (places > 0) parts.push(tCount('mapInPlaces', places))
  return `${t('mapSummaryLead')} ${parts.join(` ${t('mapAnd')} `)}`
}

export function landClass(hit: Painted | undefined, max: number): string {
  return `land t${hit ? tier(hit.count, max) : 0}`
}

export function countryTitle(hit: Painted): string {
  return `${hit.name}: ${formatNumber(hit.count)}`
}

export function describeGroup(group: PointGroup, now: number): string {
  const time = clockTime(group.lastAt, now)
  return group.count > 1
    ? t('mapPointMany', { n: formatNumber(group.count), time })
    : t('mapPointOne', { time })
}

export function legendEntries(painted: Painted[], hasPoints: boolean): LegendEntry[] {
  const entries: LegendEntry[] = []
  if (painted.length > 0) {
    entries.push({ text: t('mapLegendTitle'), swatch: null, title: true })
    entries.push({ text: t('mapLegendNone'), swatch: 't0', title: false })
    for (const r of tierRanges(maxCount(painted))) {
      entries.push({ text: r.label, swatch: `t${r.tier}`, title: false })
    }
  }
  if (hasPoints) entries.push({ text: t('mapLegendPoint'), swatch: 'pt', title: false })
  return entries
}
