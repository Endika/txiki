import { copyText, h, icon } from '@/dom'
import { t, type MessageKey } from '@/i18n'
import { COPIED_MS, copyFeedback } from './copy-logic'

export function copyButton(
  text: string,
  fallbackTarget: HTMLElement,
  key: MessageKey = 'copy',
  note?: HTMLElement,
  glyph: 'copy' | 'lock' = 'copy',
): HTMLButtonElement {
  const label = h('span', {}, t(key))
  const button = h('button', { type: 'button', class: 'mini' }, icon(glyph), label)
  let timer: ReturnType<typeof setTimeout> | undefined
  button.addEventListener('click', async () => {
    const feedback = copyFeedback(await copyText(text, fallbackTarget), key, glyph)
    clearTimeout(timer)
    label.textContent = feedback.label
    button.replaceChildren(icon(feedback.glyph), label)
    if (note) note.textContent = feedback.failure
    if (feedback.revert) {
      timer = setTimeout(() => {
        label.textContent = t(key)
        button.replaceChildren(icon(glyph), label)
      }, COPIED_MS)
    }
  })
  return button
}

export function fallbackInput(value: string, label: string): HTMLInputElement {
  const input = h('input', {
    class: 'sr',
    readonly: true,
    tabindex: '-1',
    'aria-label': label,
  })
  input.value = value
  return input
}
