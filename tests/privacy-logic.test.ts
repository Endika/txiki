import { expect, it } from 'vitest'
import { splitAttribution } from '@/views/privacy-logic'

it.each([
  ['Data by {link}, thanks', ['Data by ', ', thanks']],
  ['{link} only', ['', ' only']],
  ['no placeholder', ['no placeholder', '']],
])('splits %j around the link', (text, expected) => {
  expect(splitAttribution(text)).toEqual(expected)
})
