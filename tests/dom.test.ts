import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText, h, icon, selectContents } from '@/dom'

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'clipboard')
  document.body.replaceChildren()
})

describe('h', () => {
  it('sets string attributes, empty for true, and skips false and undefined', () => {
    const el = h('input', { id: 'a', hidden: true, disabled: false, title: undefined })
    expect(el.getAttribute('id')).toBe('a')
    expect(el.getAttribute('hidden')).toBe('')
    expect(el.hasAttribute('disabled')).toBe(false)
    expect(el.hasAttribute('title')).toBe(false)
  })

  it('binds on* props as listeners instead of attributes', () => {
    const onclick = vi.fn()
    const el = h('button', { onclick })
    el.click()
    expect(onclick).toHaveBeenCalledOnce()
    expect(el.hasAttribute('onclick')).toBe(false)
  })

  it('appends nodes and strings, skipping null, false and undefined', () => {
    const el = h('p', {}, 'a', null, h('b'), false, undefined, 'c')
    expect(el.innerHTML).toBe('a<b></b>c')
  })
})

describe('icon', () => {
  it('builds an svg with the icon class and any extra class', () => {
    expect([...icon('lock').classList]).toEqual(['icon'])
    expect([...icon('lock', 'big').classList]).toEqual(['icon', 'big'])
    expect(icon('lock').querySelector('rect')).not.toBeNull()
  })
})

describe('selectContents', () => {
  it.each([['input'], ['textarea']] as const)('focuses and selects a %s', (tag) => {
    const el = h(tag)
    el.value = 'hello'
    document.body.append(el)
    selectContents(el)
    expect(document.activeElement).toBe(el)
    expect([el.selectionStart, el.selectionEnd]).toEqual([0, 5])
  })

  it('selects the text of any other element', () => {
    const el = h('p', {}, 'some text')
    document.body.append(el)
    selectContents(el)
    expect(window.getSelection()?.toString()).toBe('some text')
  })

  it('does nothing when there is no selection to use', () => {
    vi.spyOn(window, 'getSelection').mockReturnValue(null)
    expect(() => selectContents(h('p', {}, 'x'))).not.toThrow()
  })
})

describe('copyText', () => {
  it('writes to the clipboard and reports success', async () => {
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await expect(copyText('abc', h('p'))).resolves.toBe(true)
    expect(writeText).toHaveBeenCalledWith('abc')
  })

  it('selects the fallback target when the clipboard fails', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    })
    const target = h('p', {}, 'link')
    document.body.append(target)
    await expect(copyText('abc', target)).resolves.toBe(false)
    expect(window.getSelection()?.toString()).toBe('link')
  })
})
