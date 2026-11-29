import type { Stats } from '@/api/port'
import { h } from '@/dom'
import { formatNumber } from '@/format'
import { t } from '@/i18n'
import {
  canZoomOut,
  dotSize,
  fitViewBox,
  groupPoints,
  osmHref,
  percentAt,
  popoverPlacement,
  sameView,
  type PointGroup,
  type ViewBox,
  type World,
} from '@/map'
import {
  countryTitle,
  describeGroup,
  landClass,
  legendEntries,
  mapSummary,
  maxCount,
  paintedCountries,
} from './map-logic'

const SVG_NS = 'http://www.w3.org/2000/svg'

export function osmLink(lat: number, lon: number, text: string): HTMLAnchorElement {
  return h('a', { href: osmHref(lat, lon), target: '_blank', rel: 'noopener noreferrer' }, text)
}

export interface WorldMap {
  el: HTMLElement
  dispose: () => void
}

function svgEl(tag: string, attrs: Record<string, string>): SVGElement {
  const el = document.createElementNS(SVG_NS, tag)
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value)
  return el
}

export function worldMap(
  stats: Pick<Stats, 'countries' | 'points'>,
  world: World,
  now: number,
): WorldMap | null {
  const painted = paintedCountries(stats, world)
  const groups = groupPoints(stats.points)
  if (painted.length === 0 && groups.length === 0) return null

  const max = maxCount(painted)
  const byCode = new Map(painted.map((c) => [c.code, c]))
  const fit = fitViewBox(groups, world)
  let view: ViewBox = fit

  const svg = svgEl('svg', {
    class: 'map-svg',
    role: 'img',
    'aria-label': mapSummary(painted.length, groups.length),
    viewBox: view.join(' '),
  })
  for (const c of world.countries) {
    const hit = byCode.get(c.code)
    const path = svgEl('path', { d: c.d, class: landClass(hit, max) })
    if (hit) {
      const title = svgEl('title', {})
      title.textContent = countryTitle(hit)
      path.append(title)
    }
    svg.append(path)
  }

  const layer = h('div', { class: 'map-points' })
  const stage = h('div', { class: 'map-stage' }, svg, layer)
  const pop = h('div', { class: 'map-pop', role: 'group', hidden: true })
  const wrap = h('div', { class: 'map-wrap' }, stage, pop)

  const buttons = new Map<PointGroup, HTMLButtonElement>()
  let openGroup: PointGroup | null = null

  function place(): void {
    for (const [g, btn] of buttons) {
      const { left, top } = percentAt(view, g.lat, g.lon)
      btn.style.left = left
      btn.style.top = top
    }
    svg.setAttribute('viewBox', view.join(' '))
  }

  function position(g: PointGroup): void {
    const placement = popoverPlacement(
      view,
      g,
      { width: wrap.clientWidth, height: wrap.clientHeight },
      pop.offsetWidth,
    )
    if (!placement) return
    pop.style.left = `${placement.left}px`
    pop.style.top = placement.side === 'top' ? `${placement.offset}px` : 'auto'
    pop.style.bottom = placement.side === 'bottom' ? `${placement.offset}px` : 'auto'
  }

  function onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') close(true)
  }

  function onPointerDown(event: Event): void {
    const target = event.target as Node
    if (!wrap.isConnected || (!pop.contains(target) && !layer.contains(target))) close(false)
  }

  function close(refocus: boolean): void {
    if (!openGroup) return
    const btn = buttons.get(openGroup)
    btn?.setAttribute('aria-expanded', 'false')
    pop.hidden = true
    pop.replaceChildren()
    openGroup = null
    document.removeEventListener('keydown', onKey)
    document.removeEventListener('pointerdown', onPointerDown)
    if (refocus) btn?.focus()
  }

  function open(g: PointGroup): void {
    close(false)
    openGroup = g
    buttons.get(g)?.setAttribute('aria-expanded', 'true')
    const link = osmLink(g.lat, g.lon, t('mapOpenOsm'))
    pop.replaceChildren(h('p', {}, h('time', { datetime: g.lastAt }, describeGroup(g, now))), link)
    pop.hidden = false
    position(g)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    link.focus()
  }

  for (const g of groups) {
    const size = `${dotSize(g.count)}px`
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'map-pt',
        'aria-label': describeGroup(g, now),
        'aria-expanded': 'false',
        onclick: () => (openGroup === g ? close(true) : open(g)),
      },
      g.count > 1 ? formatNumber(g.count) : null,
    )
    btn.style.width = size
    btn.style.height = size
    buttons.set(g, btn)
    layer.append(btn)
  }
  place()

  const legendItems = legendEntries(painted, groups.length > 0).map((entry) =>
    h(
      'li',
      { class: entry.title ? 'lt' : undefined },
      entry.swatch ? h('i', { class: `sw ${entry.swatch}` }) : null,
      entry.text,
    ),
  )

  let toggle: HTMLButtonElement | null = null
  if (canZoomOut(groups, fit, world)) {
    toggle = h('button', { type: 'button', class: 'link-btn' }, t('mapShowWorld'))
    const button = toggle
    button.addEventListener('click', () => {
      close(false)
      const zoomed = sameView(view, fit)
      view = zoomed ? world.viewBox : fit
      button.textContent = zoomed ? t('mapShowPoints') : t('mapShowWorld')
      place()
    })
  }

  const el = h(
    'div',
    { class: 'map' },
    wrap,
    h('div', { class: 'map-foot' }, h('ul', { class: 'map-legend' }, ...legendItems), toggle),
  )
  return { el, dispose: () => close(false) }
}
