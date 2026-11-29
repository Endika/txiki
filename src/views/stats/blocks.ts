import type { Stats } from '@/api/port'
import { barList, dayLine, hourColumns, type BarItem } from '@/charts'
import { h } from '@/dom'
import { dayLabel } from '@/format'
import { getLocale, t, type MessageKey } from '@/i18n'
import { worldMap, type WorldMap } from '../map'
import { DAYS, captionText, dayAxis, hasMapData, hourAxis } from './blocks-logic'
import {
  channel,
  city,
  country,
  deviceLabel,
  language,
  model,
  network,
  plain,
  screenLabel,
} from './labels'

export interface MapHost {
  disposed(): boolean
  adopt(map: WorldMap): void
}

export function block(
  cls: string,
  title: string,
  note: string | null,
  ...content: (Node | null)[]
): HTMLElement {
  return h(
    'section',
    { class: `blk ${cls}`.trim() },
    h('h2', {}, title, note ? h('span', {}, note) : null),
    ...content,
  )
}

function axis(...labels: string[]): HTMLElement {
  return h('div', { class: 'axis', 'aria-hidden': 'true' }, ...labels.map((l) => h('span', {}, l)))
}

function captionFor(title: MessageKey, items: BarItem[], label: (k: string | null) => string) {
  const text = captionText(title, items, label)
  return text === null ? null : h('p', { class: 'cap' }, text)
}

export function charts(stats: Stats, now: number, map: MapHost): HTMLElement[] {
  const { today, labels } = dayAxis(now)
  const days = block(
    'half',
    t('blockDays'),
    t('blockDaysNote', { n: DAYS }),
    dayLine(stats.byDay, {
      days: DAYS,
      end: today,
      summary: t('daysSummary', { n: DAYS }),
      label: (day, n) => `${dayLabel(day)}: ${n}`,
    }),
    axis(...labels),
  )
  const hours = block(
    'half',
    t('blockHours'),
    t('blockHoursNote'),
    hourColumns(stats.byHour, {
      summary: t('hoursSummary'),
      label: (hour, n) => `${t('hourShort', { h: hour })}: ${n}`,
    }),
    axis(...hourAxis()),
  )
  const where = block(
    'third',
    t('blockWhere'),
    null,
    barList(stats.countries, {
      label: country,
      otherLabel: t('other'),
      locale: getLocale(),
    }),
  )
  const withWhat = block(
    'third',
    t('blockWith'),
    null,
    barList(stats.browsers, { label: plain, otherLabel: t('other'), locale: getLocale() }),
    captionFor('withDevices', stats.devices, (k) => (k === null ? t('unknown') : deviceLabel(k))),
    captionFor('withSystems', stats.os, plain),
    captionFor('withLangs', stats.langs, language),
  )
  const web = block(
    'third',
    t('blockWeb'),
    null,
    barList(stats.referrers, {
      label: (k) => (k === null ? t('direct') : k),
      otherLabel: t('other'),
      locale: getLocale(),
    }),
  )
  return [
    days,
    hours,
    ...listBlock(stats.channels, 'blockChannels', null, channel),
    where,
    ...mapBlock(stats, now, map),
    withWhat,
    web,
    ...listBlock(stats.networks, 'blockNetworks', null, network),
    ...listBlock(stats.cities, 'blockCities', 'noteSpainOnly', city),
    ...listBlock(stats.models, 'blockModels', 'noteAndroidChrome', model),
    ...listBlock(stats.screens, 'blockScreens', null, screenLabel),
  ]
}

function listBlock(
  items: BarItem[],
  title: MessageKey,
  note: MessageKey | null,
  label: (key: string | null) => string,
): HTMLElement[] {
  if (items.length === 0) return []
  return [
    block(
      'third',
      t(title),
      note ? t(note) : null,
      barList(items, { label, otherLabel: t('other'), locale: getLocale() }),
    ),
  ]
}

function mapBlock(stats: Stats, now: number, host: MapHost): HTMLElement[] {
  if (!hasMapData(stats)) return []
  const slot = block('', t('mapTitle'), null)
  void import('@/world-data').then(({ WORLD }) => {
    if (host.disposed() || !slot.isConnected) return
    const drawn = worldMap(stats, WORLD, now)
    if (!drawn) {
      slot.remove()
      return
    }
    host.adopt(drawn)
    slot.append(drawn.el)
  })
  return [slot]
}
