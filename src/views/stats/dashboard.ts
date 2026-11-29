import type { Stats } from '@/api/port'
import { h } from '@/dom'
import { t, tCount } from '@/i18n'
import { lastClickSentence } from '@/stats-logic'
import { copyButton, fallbackInput } from '../copy'
import { charts, type MapHost } from './blocks'
import { channelState, ownerLinks, qrName, targetLine } from './dashboard-logic'
import { feed } from './feed'
import { noteRow, type NoteHost } from './note'
import { qrControl } from '../qr'

export interface DashboardContext {
  code: string
  token: string
  location: Pick<Location, 'origin' | 'pathname'>
  now: number
  deleting: boolean
  deleteFailed: boolean
  onRemove: () => void
  map: MapHost
  note: NoteHost
}

function channelBuilder(code: string, base: string): HTMLElement {
  const input = h('input', {
    type: 'text',
    id: 'channel',
    class: 'field mono',
    placeholder: t('channelPlaceholder'),
    maxlength: '24',
    autocomplete: 'off',
    autocapitalize: 'none',
    spellcheck: 'false',
    'aria-label': t('channelLabel'),
  })
  const fallback = fallbackInput('', t('channelTitle'))
  const note = h('p', { class: 'hint', role: 'status' })
  const slot = h('span', { class: 'chan-copy' })
  const qr = qrControl()
  function update(): void {
    const state = channelState(code, base, input.value)
    if (input.value !== state.channel) input.value = state.channel
    fallback.value = state.link
    const button = copyButton(state.link, fallback, 'copy', note)
    button.disabled = state.channel === ''
    slot.replaceChildren(button)
    qr.set(state.qr)
  }
  input.addEventListener('input', update)
  update()
  return h(
    'div',
    { class: 'chan' },
    h('label', { for: 'channel' }, t('channelTitle')),
    h('div', { class: 'chan-row' }, input, slot, qr.button, fallback),
    qr.panel,
    h('p', { class: 'hint' }, t('channelHint')),
    note,
  )
}

export function dashboard(stats: Stats, ctx: DashboardContext): HTMLElement {
  const { code, token, location, deleting, deleteFailed } = ctx
  const base = location.origin + location.pathname
  const { short, key } = ownerLinks(code, token, base)
  const fallbackLink = fallbackInput(short, t('copyLink'))
  const fallbackKey = fallbackInput(key, t('copyKey'))
  const note = h('p', { class: 'hint', role: 'status' })
  const qr = qrControl()
  qr.set({ link: short, name: qrName(code) })
  const last = lastClickSentence(stats, ctx.now)
  const answer =
    stats.total === 0
      ? [
          h('p', { class: 'answer' }, t('answerNone')),
          h('p', { class: 'lead' }, t('answerNoneSub')),
        ]
      : [
          h(
            'p',
            { class: 'answer' },
            tCount('answerTimes', stats.total),
            ' ',
            h('em', {}, tCount('answerPeople', stats.uniques)),
            last ? ' ' : null,
            last ? h('span', { class: 'last' }, last) : null,
          ),
        ]
  const deleteBtn = h(
    'button',
    { type: 'button', class: 'link-btn danger', onclick: ctx.onRemove },
    deleting ? t('deleting') : t('deleteLink'),
  )
  deleteBtn.disabled = deleting
  return h(
    'div',
    { class: 'dash' },
    h('a', { class: 'back', href: '#/links' }, t('statsBack')),
    h(
      'div',
      { class: 'linkhead' },
      h(
        'div',
        {},
        h(
          'h1',
          { class: 'code', tabindex: '-1' },
          code,
          stats.askLocation ? h('span', { class: 'tag' }, t('statsAsksLocation')) : null,
        ),
        h('div', { class: 'to' }, targetLine(stats)),
        noteRow(ctx.note),
      ),
      h(
        'div',
        { class: 'actions' },
        fallbackLink,
        fallbackKey,
        copyButton(short, fallbackLink, 'copyLink', note),
        copyButton(key, fallbackKey, 'copyKey', note, 'lock'),
        qr.button,
      ),
    ),
    h('p', { class: 'hint' }, t('keysHint')),
    note,
    qr.panel,
    channelBuilder(code, base),
    stats.disabled ? h('p', { class: 'band', role: 'status' }, t('disabledBand')) : null,
    ...answer,
    stats.bots > 0
      ? h('p', { class: 'hint', role: 'status' }, tCount('botVisits', stats.bots))
      : null,
    ...(stats.total > 0
      ? [h('div', { class: 'blocks' }, ...charts(stats, ctx.now, ctx.map), ...feed(stats, ctx.now))]
      : []),
    deleteFailed ? h('p', { class: 'error', role: 'alert' }, t('errDelete')) : null,
    h('div', { class: 'foot-row' }, h('span', {}, t('retentionNote')), deleteBtn),
  )
}
