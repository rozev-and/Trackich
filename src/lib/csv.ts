import { useStore, rateOf } from '../store'
import { entryMs, hm } from './time'
import { shareFile } from './share'

/** Таблица для Excel: все отрезки времени по порядку — дата, проект, дело, начало/конец, минуты, сумма, заметка */
export function exportCsv() {
  const { projects, tasks, entries, profile } = useStore.getState()
  const now = Date.now()
  const taskById = new Map(tasks.map((t) => [t.id, t]))
  const projectById = new Map(projects.map((p) => [p.id, p]))
  // в кавычки; начало с = + - @ Excel принял бы за формулу — ставим апостроф, чтобы это был просто текст
  const q = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`
  const date = (t: number) => new Date(t).toLocaleDateString('ru-RU')
  const rows = [['Дата', 'Проект', 'Дело', 'Начало', 'Конец', 'Минут', 'Сумма', 'Заметка'].join(';')]
  for (const e of [...entries].sort((a, b) => a.start - b.start)) {
    const t = taskById.get(e.taskId)
    const p = t && projectById.get(t.projectId)
    const ms = entryMs(e, 0, now)
    rows.push(
      [
        date(e.start),
        q(p?.name ?? ''),
        q(t?.name ?? ''),
        e.manual ? '' : hm(e.start),
        e.manual ? '' : e.end ? hm(e.end) : 'идёт',
        Math.round(ms / 60000),
        rateOf(t, p) ? Math.round((rateOf(t, p) * ms) / 3600000) : '',
        q(e.note ?? ''),
      ].join(';'),
    )
  }
  const who = (profile?.name ?? '').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  const name = `trackich-${who ? who + '-' : ''}таблица-${new Date().toISOString().slice(0, 10)}.csv`
  // BOM в начале — чтобы Excel открыл кириллицу без кракозябр
  return shareFile(name, '﻿' + rows.join('\r\n'), 'text/csv')
}
