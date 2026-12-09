import { plural } from './time'

/**
 * Материал (книга, курс, сериал…) считается в своих единицах: страницы, уроки, главы…
 * У старых «книг» единицы нет — значит, страницы
 */
export interface Unit {
  id: string
  name: string // на кнопке выбора: «Страницы»
  one: string // 1 страница
  few: string // 2 страницы
  many: string // 5 страниц
  ofOne: string // из 21 страницы
}

export const UNITS: Unit[] = [
  { id: 'pages', name: 'Страницы', one: 'страница', few: 'страницы', many: 'страниц', ofOne: 'страницы' },
  { id: 'lessons', name: 'Уроки', one: 'урок', few: 'урока', many: 'уроков', ofOne: 'урока' },
  { id: 'chapters', name: 'Главы', one: 'глава', few: 'главы', many: 'глав', ofOne: 'главы' },
  { id: 'episodes', name: 'Серии', one: 'серия', few: 'серии', many: 'серий', ofOne: 'серии' },
  { id: 'videos', name: 'Видео', one: 'видео', few: 'видео', many: 'видео', ofOne: 'видео' },
  { id: 'tasks', name: 'Задания', one: 'задание', few: 'задания', many: 'заданий', ofOne: 'задания' },
]

export const unitOf = (id?: string): Unit => UNITS.find((u) => u.id === id) ?? UNITS[0]

/** «5 уроков», «1 глава» */
export const count = (n: number, u: Unit) => `${n} ${plural(n, u.one, u.few, u.many)}`

/** «из 100 уроков», «из 21 урока» */
export const outOf = (n: number, u: Unit) => `из ${n} ${n % 10 === 1 && n % 100 !== 11 ? u.ofOne : u.many}`
