import { formatNumber, isRecent, relativeTime } from '@/format'
import { t } from '@/i18n'
import type { NoteState } from '@/note-state'
import type { SavedLink } from '@/storage'
import { displayTarget } from '@/url'

export const CONCURRENCY = 4

export type Summary =
  { total: number; lastAt: string | null; note: string | null } | 'gone' | 'error'

export type RowText = {
  title: string
  titled: boolean
  host: string
  count: string
  when: string
  fresh: boolean
}

export function summarize(
  stats: { total: number; lastAt: string | null },
  note: NoteState,
): Summary {
  return {
    total: stats.total,
    lastAt: stats.lastAt,
    note: note.kind === 'text' ? note.text : null,
  }
}

export function hostOf(link: Pick<SavedLink, 'target'>): string {
  return link.target ? displayTarget(link.target) : ''
}

function clicksText(
  summary: Summary | undefined,
  now: number,
): Pick<RowText, 'count' | 'when' | 'fresh'> {
  if (summary === 'gone') return { count: '', when: t('linkUnavailable'), fresh: false }
  if (summary === 'error') return { count: '', when: t('linkLoadError'), fresh: false }
  if (!summary) return { count: '…', when: '', fresh: false }
  const count = formatNumber(summary.total)
  if (!summary.lastAt) return { count, when: t('noClicks'), fresh: false }
  return {
    count,
    when: relativeTime(summary.lastAt, now),
    fresh: isRecent(summary.lastAt, now),
  }
}

export function rowText(
  link: Pick<SavedLink, 'code' | 'target'>,
  summary: Summary | undefined,
  now: number,
): RowText {
  const note = typeof summary === 'object' ? summary.note : null
  const host = hostOf(link)
  return {
    ...clicksText(summary, now),
    title: note ?? link.code,
    titled: note !== null,
    host: note === null ? host : host ? `${link.code} · ${host}` : link.code,
  }
}

export async function runPool<T>(
  items: readonly T[],
  limit: number,
  work: (item: T) => Promise<boolean>,
): Promise<void> {
  const queue = [...items]
  const worker = async (): Promise<void> => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      if (!(await work(item))) return
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
}
