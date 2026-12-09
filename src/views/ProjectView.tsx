import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Archive, ArchiveRestore, ArrowLeft, ChevronDown, MoreVertical, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import { SORTS, sortItems } from '../lib/sort'
import { SortPopup } from '../components/Popup'
import { useStore, running, rateOf } from '../store'
import { NewTaskSheet } from './NewTask'
import { Confirm, Dur, PeriodTabs, PlayButton, Slider, useNow } from '../components/ui'
import { ProjectEditor } from './ProjectEditor'
import { Pic, PhotoSheet } from '../components/Photo'
import { entryMs, goalProgress, human, periodStart, PERIODS, plural } from '../lib/time'
import { money } from '../lib/share'
import { outOf, unitOf } from '../lib/units'

export function ProjectView({ id }: { id: string }) {
  const { projects, tasks: allTasks, entries, period, go, start, stop, openTask, deleteProject, updateProject, prefs, setPrefs } = useStore()
  const [sortOpen, setSortOpen] = useState(false)
  // вкладки: всё вместе, только дела, только материалы
  const [view, setView] = useState<'all' | 'tasks' | 'books'>('all')
  const now = useNow()
  const project = projects.find((p) => p.id === id)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [archiving, setArchiving] = useState(false) // окно «Убрать в архив?»
  const [photoOpen, setPhotoOpen] = useState(false)
  const run = running({ entries })

  const tasks = useMemo(() => allTasks.filter((t) => t.projectId === id), [allTasks, id])
  // сколько пройдено по каждому материалу (страниц, уроков…)
  const pagesOf = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of entries) if (e.pages) m.set(e.taskId, (m.get(e.taskId) ?? 0) + e.pages)
    return m
  }, [entries])

  const totals = useMemo(() => {
    const from = periodStart(period, now)
    const m = new Map<string, number>()
    for (const e of entries) if (tasks.some((t) => t.id === e.taskId)) m.set(e.taskId, (m.get(e.taskId) ?? 0) + entryMs(e, from, now))
    return m
  }, [entries, tasks, period, now])
  const total = [...totals.values()].reduce((a, b) => a + b, 0)
  // деньги: у каждого дела своя ставка или ставка проекта
  const earned = tasks.reduce((a, t) => a + (rateOf(t, project) * (totals.get(t.id) ?? 0)) / 3600000, 0)
  // когда последний раз трогали каждое дело (конец или начало самого свежего отрезка)
  const lastUsed = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of entries) if (tasks.some((t) => t.id === e.taskId)) m.set(e.taskId, Math.max(m.get(e.taskId) ?? 0, e.end ?? e.start))
    return m
  }, [entries, tasks])
  const sortedTasks = useMemo(
    () => sortItems(tasks, prefs.taskSort, (t) => totals.get(t.id) ?? 0, (t) => lastUsed.get(t.id) ?? 0),
    [tasks, prefs.taskSort, totals, lastUsed],
  )
  // вкладки: дела — без объёма, материалы — с объёмом (pages)
  const visibleTasks = useMemo(() => sortedTasks.filter((t) => (view === 'all' ? true : view === 'books' ? !!t.pages : !t.pages)), [sortedTasks, view])

  if (!project) return null
  const projectEntries = entries.filter((e) => tasks.some((t) => t.id === e.taskId))
  const goal = project.goal && goalProgress(project.goal, projectEntries, now)
  const projectRunning = run !== null && tasks.some((t) => t.id === run.taskId)

  return (
    <div className="view-in mx-auto max-w-xl px-2 pb-48 pt-4">
      <header className="mb-5 flex items-center gap-2">
        <button onClick={() => go({ name: 'home' })} className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full" aria-label="Назад">
          <ArrowLeft size={22} />
        </button>
        <button onClick={() => setPhotoOpen(true)} className="shrink-0" aria-label="Иконка проекта">
          <Pic src={project.photo} icon={project.icon} iconColor={project.iconColor} fallback={project.name} color={project.color} size={40} />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{project.name}</h1>
        {/* изменить, архив, удалить — одним меню «три точки»; архив и удаление — с подтверждением */}
        <ProjectMenu
          archived={!!project.archived}
          onEdit={() => setEditing(true)}
          onArchive={() => (project.archived ? updateProject(id, { archived: false }) : setArchiving(true))}
          onDelete={() => setDeleting(true)}
        />
      </header>

      <div className="mb-3 overflow-x-auto">
        <PeriodTabs />
      </div>

      <section className="widget mb-4 p-5">
        <div className="label mb-3 flex justify-between text-muted">
          <span>Проект · {PERIODS.find((p) => p.id === period)?.name}</span>
          <span>
            {tasks.filter((t) => !t.pages).length} {plural(tasks.filter((t) => !t.pages).length, 'дело', 'дела', 'дел')}
            {tasks.some((t) => t.pages) && ` · ${tasks.filter((t) => t.pages).length} ${plural(tasks.filter((t) => t.pages).length, 'материал', 'материала', 'материалов')}`}
          </span>
        </div>
        <Dur ms={total} size="xl" seconds={projectRunning} />
        {earned > 0 ? <div className="mt-2 font-semibold text-green">≈ {money(earned, prefs.currency)}</div> : null}
        {goal && (
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-muted">
                <Target size={14} /> Цель {goal.label}
              </span>
              <span className={goal.ratio >= 1 ? 'font-semibold text-green' : ''}>
                {human(goal.done)} из {human(goal.target)}
                {goal.ratio >= 1 && ' ✓'}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-card-3">
              <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, goal.ratio * 100)}%`, background: goal.ratio >= 1 ? 'var(--green)' : project.color }} />
            </div>
          </div>
        )}
        {project.archived && <div className="label mt-4 text-muted">В архиве</div>}
      </section>

      <div className="mb-4">
        <Slider
          items={[
            { id: 'all' as const, name: 'Все' },
            { id: 'tasks' as const, name: 'Дела' },
            { id: 'books' as const, name: 'Материалы' },
          ]}
          value={view}
          onChange={setView}
        />
      </div>
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="label text-ink-muted">{view === 'books' ? 'Материалы' : view === 'tasks' ? 'Дела' : 'Дела и материалы'}</div>
        <button onClick={() => setSortOpen(true)} className="label flex items-center gap-1 text-ink-muted" aria-label="Сортировка дел">
          {SORTS.find((o) => o.id === prefs.taskSort)?.name}
          <ChevronDown size={14} />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {/* пустые «Дела» и «Материалы» — без подсказок, просто пусто */}
        {visibleTasks.map((t, i) => {
          const ms = totals.get(t.id) ?? 0
          const on = run?.taskId === t.id
          return (
            <div key={t.id} onClick={() => openTask(t.id)} className="widget rise cursor-pointer p-4" style={{ animationDelay: `${i * 30}ms` }}>
              <div className="flex items-center gap-3">
                <Pic kind="task" src={t.photo} icon={t.icon} iconColor={t.iconColor} fallback={t.name} color={t.color ?? project.color} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <span className="truncate">{t.name}</span>
                  </div>
                  {rateOf(t, project) ? <div className="label mt-1 text-green">{money((rateOf(t, project) * ms) / 3600000, prefs.currency)}</div> : null}
                  {t.pages ? (
                    <div className="label mt-1 text-muted">
                      {Math.min(100, Math.round(((pagesOf.get(t.id) ?? 0) / t.pages) * 100))}% · {pagesOf.get(t.id) ?? 0} {outOf(t.pages, unitOf(t.unit))}
                    </div>
                  ) : null}
                  <div className={`mt-1.5 ${on ? 'text-red' : ''}`}>
                    <Dur ms={ms} size="sm" seconds={on} />
                  </div>
                </div>
                <PlayButton on={on} onClick={() => (on ? stop() : start(t.id))} />
              </div>
            </div>
          )
        })}

        {/* как «Новый проект» на главной: широкая кнопка под списком. В «Материалах» — сразу форма материала */}
        <button onClick={() => setAdding(true)} className="mt-1 flex items-center justify-center gap-2 rounded-full bg-sel-page py-4 font-semibold text-on-sel-page">
          <Plus size={20} /> {view === 'books' ? 'Новый материал' : view === 'tasks' ? 'Новое дело' : 'Добавить'}
        </button>
      </div>

      {sortOpen && (
        <SortPopup
          title="Сортировка дел"
          desc="Порядок дел в этом проекте"
          options={SORTS}
          value={prefs.taskSort}
          onClose={() => setSortOpen(false)}
          onApply={(v) => {
            setPrefs({ taskSort: v as typeof prefs.taskSort })
            setSortOpen(false)
          }}
        />
      )}
      {adding && <NewTaskSheet projectId={id} kind={view === 'books' ? 'book' : undefined} onClose={() => setAdding(false)} />}

      {photoOpen && (
        <PhotoSheet
          title="Иконка проекта"
          src={project.photo}
          onChange={(photo) => updateProject(id, photo ? { photo, icon: undefined, iconColor: undefined } : { photo: undefined })}
          icon={project.icon}
          iconColor={project.iconColor}
          color={project.color}
          onColor={(c) => updateProject(id, { color: c, iconColor: project.icon ? c : project.iconColor })}
          onIcon={(icon, iconColor) => updateProject(id, { icon, iconColor, photo: icon ? undefined : project.photo })}
          onClose={() => setPhotoOpen(false)}
        />
      )}
      {editing && <ProjectEditor project={project} onClose={() => setEditing(false)} />}
      {archiving && (
        <Confirm
          text={`Убрать «${project.name}» в архив? Он пропадёт с главной, время сохранится. Вернуть можно из архива.`}
          yes="В архив"
          onNo={() => setArchiving(false)}
          onYes={() => {
            updateProject(id, { archived: true })
            go({ name: 'home' })
          }}
        />
      )}
      {deleting && (
        <Confirm
          text={`Удалить «${project.name}» со всеми делами и временем?`}
          yes="Удалить"
          onNo={() => setDeleting(false)}
          onYes={() => {
            deleteProject(id)
            go({ name: 'home' })
          }}
        />
      )}
    </div>
  )
}

/** Меню проекта «три точки»: изменить, архив, удалить — как меню дела, выпадает под кнопкой */
function ProjectMenu({ archived, onEdit, onArchive, onDelete }: { archived: boolean; onEdit: () => void; onArchive: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', off)
    return () => document.removeEventListener('mousedown', off)
  }, [open])
  const item = (label: string, icon: ReactNode, onClick: () => void, danger = false) => (
    <button
      onClick={() => {
        setOpen(false)
        onClick()
      }}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left ${danger ? 'text-red' : ''}`}
    >
      {icon} {label}
    </button>
  )
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted" aria-label="Действия с проектом">
        <MoreVertical size={18} />
      </button>
      {open && (
        <div className="widget solid absolute right-0 top-12 z-50 w-56 overflow-hidden p-1 shadow-2xl shadow-black/40">
          {item('Изменить', <Pencil size={16} />, onEdit)}
          {item(archived ? 'Вернуть из архива' : 'В архив', archived ? <ArchiveRestore size={16} /> : <Archive size={16} />, onArchive)}
          {item('Удалить проект', <Trash2 size={16} />, onDelete, true)}
        </div>
      )}
    </div>
  )
}
