import { h } from '@/dom'
import { t } from '@/i18n'
import { readNote } from '@/note-state'
import { statsHash } from '@/route'
import { loadLinks, type SavedLink } from '@/storage'
import { CONCURRENCY, hostOf, rowText, runPool, summarize, type Summary } from './links-logic'
import type { View, ViewDeps } from './types'

type Row = {
  li: HTMLElement
  a: HTMLElement
  title: HTMLElement
  n: HTMLElement
  host: HTMLElement
  when: HTMLElement
}

export function linksView(container: HTMLElement, deps: ViewDeps): View {
  const links = loadLinks(deps.storage)
  const summaries = new Map<string, Summary>()
  const rows = new Map<string, Row>()
  let disposed = false
  let started = false

  function paint(link: SavedLink): void {
    const row = rows.get(link.code)
    if (!row) return
    const text = rowText(link, summaries.get(link.code), deps.now())
    row.title.textContent = text.title
    row.title.classList.toggle('titled', text.titled)
    row.host.textContent = text.host
    row.a.classList.toggle('fresh', text.fresh)
    row.n.replaceChildren(h('span', { class: 'sr' }, `${t('clicksSr')}: `), text.count)
    row.when.textContent = text.when
  }

  async function fetchOne(link: SavedLink): Promise<boolean> {
    try {
      const stats = await deps.api.stats(link.code, link.token, deps.client.tz)
      if (stats) {
        const note = await readNote(link.token, link.code, stats.note)
        summaries.set(link.code, summarize(stats, note))
      } else summaries.set(link.code, 'gone')
    } catch {
      summaries.set(link.code, 'error')
    }
    if (disposed) return false
    paint(link)
    return true
  }

  function row(link: SavedLink): HTMLElement {
    const n = h('span', { class: 'n' })
    const when = h('span', { class: 'when' })
    const title = h('span', { class: 'code' }, link.code)
    const host = h('span', { class: 'host' }, hostOf(link))
    const a = h('a', { class: 'li', href: statsHash(link.code, link.token) }, title, n, host, when)
    const li = h('li', {}, a)
    rows.set(link.code, { li, a, title, n, host, when })
    return li
  }

  function draw(): void {
    rows.clear()
    if (links.length === 0) {
      container.replaceChildren(
        h(
          'section',
          { class: 'card stack' },
          h('h1', { tabindex: '-1' }, t('linksEmptyTitle')),
          h('p', { class: 'lead' }, t('linksEmptyLead')),
          h('a', { class: 'btn', href: '#/' }, t('linksEmptyCta')),
          h('p', { class: 'cap' }, t('linksNote')),
        ),
      )
      return
    }
    container.replaceChildren(
      h(
        'div',
        { class: 'page-title' },
        h('h1', { tabindex: '-1' }, t('linksTitle')),
        h('a', { href: '#/' }, t('linksNew')),
      ),
      h('ul', { class: 'list' }, ...links.map(row)),
      h('p', { class: 'cap' }, t('linksNote')),
    )
    for (const link of links) paint(link)
  }

  return {
    draw() {
      draw()
      if (!started) {
        started = true
        void runPool(links, CONCURRENCY, fetchOne)
      }
    },
    dispose() {
      disposed = true
    },
  }
}
