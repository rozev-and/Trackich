import type { ProjectSort } from '../store'

/** Варианты сортировки: для проектов на главной и для дел внутри проекта */
export const SORTS: { id: ProjectSort; name: string }[] = [
  { id: 'name', name: 'По названию А–Я' },
  { id: 'name-desc', name: 'По названию Я–А' },
  { id: 'new', name: 'Сначала новые' },
  { id: 'old', name: 'Сначала старые' },
  { id: 'time', name: 'По времени за период' },
  { id: 'recent', name: 'Недавно активные' },
]

/** Отсортировать список: metric — время (для «по времени»), last — когда последний раз трогали */
export function sortItems<T extends { name: string; created: number }>(list: T[], sort: ProjectSort, metric: (x: T) => number, last: (x: T) => number): T[] {
  return [...list].sort((a, b) => {
    switch (sort) {
      case 'name': return a.name.localeCompare(b.name, 'ru')
      case 'name-desc': return b.name.localeCompare(a.name, 'ru')
      case 'new': return b.created - a.created
      case 'old': return a.created - b.created
      case 'time': return metric(b) - metric(a)
      case 'recent': return last(b) - last(a)
    }
  })
}
