import type { Entry } from '../store'

export type Period = 'all' | 'today' | 'week' | 'month'

export const PERIODS: { id: Period; name: string }[] = [
  { id: 'today', name: 'Сегодня' },
  { id: 'week', name: 'Неделя' },
  { id: 'month', name: 'Месяц' },
  { id: 'all', name: 'Всё' },
]

const dayStart = (t: number) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Начало периода: сегодня с полуночи, неделя с понедельника, месяц с первого числа */
export function periodStart(p: Period, now = Date.now()): number {
  if (p === 'all') return 0
  const d = new Date(dayStart(now))
  if (p === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  if (p === 'month') d.setDate(1)
  return d.getTime()
}

/** Сколько времени записи попало в период; идущий таймер считается до «сейчас» */
export function entryMs(e: Entry, from: number, now: number): number {
  const end = e.end ?? now
  return Math.max(0, end - Math.max(e.start, from))
}

export const sumMs = (entries: Entry[], from: number, now: number) => entries.reduce((a, e) => a + entryMs(e, from, now), 0)

const pad = (n: number) => String(n).padStart(2, '0')

/** Часы, минуты, секунды */
export function split(ms: number) {
  const s = Math.floor(ms / 1000)
  return { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

/** «2 ч 05 мин», «45 мин», «12 с», «0 мин» */
export function human(ms: number): string {
  const { h, m, s } = split(ms)
  // меньше минуты — секунды, а не «0 мин» (иначе 3 секунды выглядели как ноль)
  if (h === 0 && m === 0 && s > 0) return `${s} с`
  if (h === 0) return `${m} мин`
  return `${h} ч ${pad(m)} мин`
}

/** 01:23:45 */
export function clock(ms: number): string {
  const { h, m, s } = split(ms)
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

export const hm = (t: number) => {
  const d = new Date(t)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

/** «Сегодня», «Вчера», «12 ноября», «12 ноября 2025» */
export function dayName(t: number, now = Date.now()): string {
  const diff = Math.round((dayStart(now) - dayStart(t)) / 86400000)
  if (diff === 0) return 'Сегодня'
  if (diff === 1) return 'Вчера'
  const d = new Date(t)
  const y = d.getFullYear() !== new Date(now).getFullYear() ? ` ${d.getFullYear()}` : ''
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${y}`
}

export const dayKey = (t: number) => dayStart(t)

/** Дата для <input type="date"> */
export const dateInput = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** «дела»: 1 дело, 2 дела, 5 дел */
export function plural(n: number, one: string, few: string, many: string) {
  const a = n % 10
  const b = n % 100
  if (a === 1 && b !== 11) return one
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few
  return many
}

/** Отрезок, разрезанный по суткам: [начало суток, мс в эти сутки] — через полночь время делится на два дня */
export function byDay(e: Entry, now: number): [number, number][] {
  const end = e.end ?? now
  const out: [number, number][] = []
  let t = e.start
  while (t < end) {
    const d = dayStart(t)
    const next = new Date(d)
    next.setDate(next.getDate() + 1)
    const stop = Math.min(end, next.getTime())
    out.push([d, stop - t])
    t = stop
  }
  return out
}

/** Время по дням: начало суток → мс */
export function dayTotals(entries: Entry[], now: number): Map<number, number> {
  const m = new Map<number, number>()
  for (const e of entries) for (const [d, ms] of byDay(e, now)) m.set(d, (m.get(d) ?? 0) + ms)
  return m
}

export const GOAL_KINDS = [
  { id: 'day', name: 'В день', period: 'today' },
  { id: 'week', name: 'В неделю', period: 'week' },
  { id: 'month', name: 'В месяц', period: 'month' },
  { id: 'total', name: 'Всего', period: 'all' },
] as const

/** Прогресс цели: сколько набрано за её период и сколько нужно */
export function goalProgress(goal: { kind: 'day' | 'week' | 'month' | 'total'; ms: number }, entries: Entry[], now: number) {
  const k = GOAL_KINDS.find((g) => g.id === goal.kind)!
  const done = sumMs(entries, periodStart(k.period, now), now)
  return { done, target: goal.ms, ratio: goal.ms > 0 ? done / goal.ms : 0, label: k.name.toLowerCase() }
}

export const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
export const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
export const timeInput = hm
