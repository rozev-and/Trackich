import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Plus } from 'lucide-react'
import { useStore, running, type Project, type ProjectSort } from '../store'
import { Dur, PeriodTabs, useNow } from '../components/ui'
import { PopupSheet } from '../components/Popup'
import { ProjectEditor } from './ProjectEditor'
import { Pic } from '../components/Photo'
import { entryMs, goalProgress, periodStart, plural, PERIODS } from '../lib/time'

const SORTS: { id: ProjectSort; name: string }[] = [
  { id: 'name', name: 'По названию А–Я' },
  { id: 'name-desc', name: 'По названию Я–А' },
  { id: 'new', name: 'Сначала новые' },
  { id: 'old', name: 'Сначала старые' },
  { id: 'time', name: 'По времени за период' },
  { id: 'recent', name: 'Недавно активные' },
]

/** Сортировка проектов: список вариантов, выбор применяется по «Применить» */
function SortPopup({ value, onClose, onApply }: { value: ProjectSort; onClose: () => void; onApply: (v: ProjectSort) => void }) {
  const [d, setD] = useState<ProjectSort>(value)
  return (
    <PopupSheet title="Сортировка" desc="Порядок проектов на главной" onClose={onClose} onApply={() => onApply(d)}>
      <div className="flex flex-col gap-2">
        {SORTS.map((o) => (
          <button key={o.id} onClick={() => setD(o.id)} className={`flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-left ${d === o.id ? 'bg-sel text-on-sel' : 'bg-card-2'}`}>
            <span className="font-medium">{o.name}</span>
            <span className={`h-5 w-5 shrink-0 rounded-full border-2 ${d === o.id ? 'border-on-sel bg-on-sel' : 'border-muted'}`} />
          </button>
        ))}
      </div>
    </PopupSheet>
  )
}

export function Home() {
  const { projects, tasks, entries, period, go, profile, prefs, setPrefs } = useStore()
  const now = useNow()
  const [adding, setAdding] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [showArchive, setShowArchive] = useState(false)
  const run = running({ entries })
  const runTask = run ? tasks.find((t) => t.id === run.taskId) : null
  const activeRaw = projects.filter((p) => !p.archived)
  const archivedRaw = projects.filter((p) => p.archived)

  const taskProject = useMemo(() => new Map(tasks.map((t) => [t.id, t.projectId])), [tasks])

  // время каждого проекта за выбранный период
  const totals = useMemo(() => {
    const from = periodStart(period, now)
    const byProject = new Map<string, number>()
    for (const e of entries) {
      const p = taskProject.get(e.taskId)
      if (p) byProject.set(p, (byProject.get(p) ?? 0) + entryMs(e, from, now))
    }
    return byProject
  }, [entries, taskProject, period, now])
  const total = activeRaw.reduce((a, p) => a + (totals.get(p.id) ?? 0), 0)

  // когда в последний раз трогали проект: конец или начало самого свежего отрезка
  const lastUsed = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of entries) {
      const p = taskProject.get(e.taskId)
      if (p) m.set(p, Math.max(m.get(p) ?? 0, e.end ?? e.start))
    }
    return m
  }, [entries, taskProject])

  const sort = prefs.homeSort
  const sorted = (list: Project[]) =>
    [...list].sort((a, b) => {
      switch (sort) {
        case 'name': return a.name.localeCompare(b.name, 'ru')
        case 'name-desc': return b.name.localeCompare(a.name, 'ru')
        case 'new': return b.created - a.created
        case 'old': return a.created - b.created
        case 'time': return (totals.get(b.id) ?? 0) - (totals.get(a.id) ?? 0)
        case 'recent': return (lastUsed.get(b.id) ?? 0) - (lastUsed.get(a.id) ?? 0)
      }
    })
  const active = sorted(activeRaw)
  const archived = sorted(archivedRaw)

  const card = (p: Project, i: number) => {
    const count = tasks.filter((t) => t.projectId === p.id).length
    const live = runTask?.projectId === p.id
    const goal = p.goal && goalProgress(p.goal, entries.filter((e) => taskProject.get(e.taskId) === p.id), now)
    return (
      <button key={p.id} onClick={() => go({ name: 'project', id: p.id })} className="widget rise p-4 text-left" style={{ animationDelay: `${i * 30}ms` }}>
        <div className="flex items-center gap-4">
          <span className="relative shrink-0">
            <Pic src={p.photo} icon={p.icon} iconColor={p.iconColor} fallback={p.name} color={p.color} size={44} />
            {/* идёт таймер — красная точка на иконке */}
            {live && <span className="blink absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-[var(--card)] bg-red" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{p.name}</div>
            <div className="label mt-1 text-muted">
              {count} {plural(count, 'дело', 'дела', 'дел')}
              {live && <span className="text-red"> · идёт</span>}
            </div>
          </div>
          <Dur ms={totals.get(p.id) ?? 0} size="sm" />
          <ChevronRight size={18} className="text-muted" />
        </div>
        {goal && (
          <div className="mt-3 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-card-3">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, goal.ratio * 100)}%`, background: goal.ratio >= 1 ? 'var(--green)' : p.color }} />
            </div>
            <span className="label text-muted">
              {Math.round(goal.ratio * 100)}% {goal.label}
            </span>
          </div>
        )}
      </button>
    )
  }

  return (
    <div className="view-in mx-auto max-w-xl px-2 pb-48 pt-4">
      {/* как в MUSICH: слева знак приложения и название, справа аватар — нажал, открылись настройки (там и меняется) */}
      <header className="mb-5 flex items-center gap-3 px-1">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-9 w-9 shrink-0" draggable={false} />
        <div className="min-w-0 flex-1 font-logo text-3xl font-black tracking-tight">
          TRACKICH<span className="text-red">.</span>
        </div>
        {profile && (
          <button onClick={() => go({ name: 'settings' })} className="shrink-0 rounded-full transition-transform active:scale-95" aria-label="Профиль и настройки">
            <Pic kind="user" src={profile.photo} fallback={profile.avatar} size={44} />
          </button>
        )}
      </header>

      <div className="mb-3 overflow-x-auto">
        <PeriodTabs />
      </div>

      <section className="widget mb-4 p-5" onClick={() => go({ name: 'stats' })}>
        <div className="label mb-3 text-muted">Всего · {PERIODS.find((p) => p.id === period)?.name}</div>
        <Dur ms={total} size="xl" seconds={!!run} />
        {active.length > 0 && total > 0 && (
          <div className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full">
            {active.map((p) => {
              const v = totals.get(p.id) ?? 0
              return v > 0 ? <div key={p.id} style={{ flexGrow: v, background: p.color }} /> : null
            })}
          </div>
        )}
      </section>

      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="label text-ink-muted">Проекты</div>
        <button onClick={() => setSortOpen(true)} className="label flex items-center gap-1 text-ink-muted" aria-label="Сортировка проектов">
          {SORTS.find((o) => o.id === sort)?.name}
          <ChevronDown size={14} />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {active.map(card)}

        {projects.length === 0 && (
          <div className="widget p-6 text-center">
            <div className="font-dot mb-2 text-4xl font-bold text-red">00:00</div>
            <div className="font-semibold">Пока нет проектов</div>
            <div className="mt-1 text-sm text-muted">Создай проект, добавь в него дела и запускай таймер — время сложится само.</div>
          </div>
        )}

        <button onClick={() => setAdding(true)} className="mt-1 flex items-center justify-center gap-2 rounded-full bg-sel-page py-4 font-semibold text-on-sel-page">
          <Plus size={20} /> Новый проект
        </button>

        {archived.length > 0 && (
          <>
            <button onClick={() => setShowArchive(!showArchive)} className="label mt-4 flex items-center gap-1 px-1 text-ink-muted">
              Архив · {archived.length}
              <ChevronDown size={14} className={`transition-transform ${showArchive ? 'rotate-180' : ''}`} />
            </button>
            {showArchive && <div className="flex flex-col gap-2 opacity-70">{archived.map(card)}</div>}
          </>
        )}
      </div>

      {sortOpen && <SortPopup value={sort} onClose={() => setSortOpen(false)} onApply={(v) => { setPrefs({ homeSort: v }); setSortOpen(false) }} />}

      {adding && (
        <ProjectEditor
          onClose={() => setAdding(false)}
          onCreated={(id) => {
            setAdding(false)
            go({ name: 'project', id })
          }}
        />
      )}
    </div>
  )
}
