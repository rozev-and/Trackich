import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Calendar, Check, MoreVertical, Palette, Pencil, Trash2 } from 'lucide-react'
import { useStore, running, type Entry } from '../store'
import { Confirm, HmInput, PlayButton, Sheet, Slider, useNow } from '../components/ui'
import { Pic, PhotoSheet } from '../components/Photo'
import { money } from '../lib/share'
import { clock, dateInput, dayKey, dayName, entryMs, hm, human, periodStart, sumMs } from '../lib/time'
import { count, outOf, unitOf, type Unit } from '../lib/units'
import { UnitChips } from '../components/UnitChips'


type Tab = 'timer' | 'pomo' | 'add' | 'history'
const TABS: { id: Tab; name: string }[] = [
  { id: 'timer', name: 'Таймер' },
  { id: 'pomo', name: 'Помодоро' },
  { id: 'add', name: 'Добавить' },
  { id: 'history', name: 'История' },
]

const toMs = (h: string, m: string) => ((Number(h) || 0) * 60 + (Number(m) || 0)) * 60000

/** Шторка дела: таймер и помодоро, добавить время вручную, история отрезков */
export function TaskSheet({ id }: { id: string }) {
  const { tasks, projects, entries: all, pomo, prefs, openTask, start, stop, startPomo, addTime, updateTask, updateEntry, deleteTask, deleteEntry, paused } = useStore()
  const now = useNow()
  const task = tasks.find((t) => t.id === id)
  const unit = unitOf(task?.unit) // материал: в чём считается (страницы, уроки…)
  const [done, setDone] = useState('') // материал: сколько пройдено за этот подход
  const [h, setH] = useState('')
  const [m, setM] = useState('')
  const [day, setDay] = useState(dateInput(Date.now()))
  const dayRef = useRef<HTMLInputElement>(null)
  // календарь открывается сразу по нажатию на дату
  const openDay = () => {
    const el = dayRef.current
    if (!el) return
    try {
      el.showPicker()
    } catch {
      el.focus()
      el.click()
    }
  }
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(task?.name ?? '')
  const [deleting, setDeleting] = useState(false)
  const [coverOpen, setCoverOpen] = useState(false)
  const [editEntry, setEditEntry] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>(pomo?.taskId === id ? 'pomo' : 'timer')

  const entries = useMemo(() => all.filter((e) => e.taskId === id).sort((a, b) => b.start - a.start), [all, id])
  const days = useMemo(() => {
    const g = new Map<number, Entry[]>()
    for (const e of entries) g.set(dayKey(e.start), [...(g.get(dayKey(e.start)) ?? []), e])
    return [...g.entries()]
  }, [entries])

  if (!task) return null
  const project = projects.find((p) => p.id === task.projectId)
  const run = running({ entries: all })
  const on = run?.taskId === id
  const myPomo = pomo?.taskId === id ? pomo : null
  const total = sumMs(entries, 0, now)
  const pagesRead = entries.reduce((a, e) => a + (e.pages ?? 0), 0)
  // подход: отрезки на паузе плюс идущий сейчас; он ждёт «сохранить» или «очистить»
  const sessionIds = [...(paused?.taskId === id ? paused.ids : []), ...(on && run ? [run.id] : [])]
  const sessionMs = sessionIds.reduce((a, sid) => {
    const e = all.find((x) => x.id === sid)
    return a + (e ? entryMs(e, 0, now) : 0)
  }, 0)
  const today = sumMs(entries, periodStart('today', now), now)

  const add = (ms: number) => {
    const [y, mo, d] = day.split('-').map(Number)
    addTime(id, ms, new Date(y, mo - 1, d).getTime())
    setFlash(`+ ${human(ms)}`)
    setTimeout(() => setFlash(null), 1400)
  }

  return (
    <Sheet
      onClose={() => openTask(null)}
      headerActions={<TaskMenu onCover={() => setCoverOpen(true)} onRename={() => setRenaming(true)} onDelete={() => setDeleting(true)} />}
      title={
        renaming ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim()) updateTask(id, { name: name.trim() })
              setRenaming(false)
            }}
          >
            <input className="field py-2" value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={80} />
            <button type="submit" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sel text-on-sel" aria-label="Сохранить">
              <Check size={18} />
            </button>
          </form>
        ) : (
          <span className="flex min-w-0 items-center gap-3">
            <button onClick={() => setCoverOpen(true)} className="shrink-0" aria-label="Иконка дела">
              <Pic kind="task" src={task.photo} icon={task.icon} iconColor={task.iconColor} fallback={task.name} color={task.color ?? project?.color} size={34} />
            </button>
            <span className="block truncate">{task.name}</span>
          </span>
        )
      }
    >
      {project && (
        <div className="label -mt-2 mb-4 flex items-center gap-1.5 text-muted">
          <span className="h-2 w-2 rounded-full" style={{ background: project.color }} />
          {project.name}
        </div>
      )}

      {/* материал: наверху, если дело — материал */}
      <BookBlock id={id} pages={task.pages} read={pagesRead} unit={unit} />

      {/* три вкладки: таймер, помодоро, добавить время */}
      <div className="mb-5">
        <Slider items={TABS} value={tab} onChange={setTab} />
      </div>

      {tab === 'timer' && (
        <div className="mb-5 flex items-center gap-4 rounded-3xl bg-card-2 p-4">
          <div className="min-w-0 flex-1">
            {/* крупно — текущий подход (идёт или на паузе; не начат — нули), мелко внизу — сегодня и всего */}
            <div className="label mb-2 text-muted">{on ? 'Идёт сейчас' : sessionIds.length ? 'На паузе' : 'Сейчас'}</div>
            <div className={on ? 'text-red' : sessionIds.length ? '' : 'text-muted'}>
              <span className="font-dot text-4xl font-bold tabular-nums">{clock(sessionMs)}</span>
            </div>
            <div className="label mt-2 text-muted">
              сегодня {human(today)} · всего {human(total)}
            </div>
          </div>
          <PlayButton
            big
            on={on}
            onClick={() => {
              if (!on) return start(id)
              // стоп = записать: время уже в истории, у материала — ещё и пройденное
              if (task.pages && run && Number(done) > 0) updateEntry(run.id, { pages: Number(done) })
              stop(Date.now())
              setDone('')
            }}
          />
        </div>
      )}
      {tab === 'timer' && on && !!task.pages && (
        <div className="mb-5">
          <input
            className="field font-dot text-2xl font-bold"
            inputMode="numeric"
            placeholder={`Пройдено ${unit.many}`}
            value={done}
            onChange={(e) => setDone(e.target.value.replace(/\D/g, '').slice(0, 5))}
          />
          {Number(done) > task.pages - pagesRead && (
            <div className="mt-3 text-sm text-red">
              Осталось {count(Math.max(0, task.pages - pagesRead), unit)}, а вы вводите {Number(done)}. Материал станет длиннее — это ошибка?
            </div>
          )}
          <div className="label mt-2 text-muted">запишется, когда остановишь таймер</div>
        </div>
      )}

      {tab === 'pomo' && (
        <div className="mb-5 flex items-center gap-4 rounded-3xl bg-card-2 p-4">
          <div className="min-w-0 flex-1">
            <div className="label mb-2 text-muted">
              {myPomo ? (myPomo.frozen !== undefined ? 'Помодоро · на паузе' : myPomo.phase === 'work' ? 'Помодоро · работа' : 'Помодоро · перерыв') : `Помодоро · ${prefs.pomoWork}/${prefs.pomoRest} мин`}
            </div>
            <div className={myPomo ? 'text-red' : ''}>
              {myPomo ? (
                <span className="font-dot text-4xl font-bold tabular-nums">{clock(Math.max(0, myPomo.frozen ?? myPomo.until - now)).replace(/^00:/, '')}</span>
              ) : (
                <span className="text-sm text-muted">Работа без остановки, потом короткий перерыв</span>
              )}
            </div>
            {myPomo && <div className="label mt-2 text-muted">{myPomo.phase === 'work' ? 'осталось до перерыва' : 'отдыхай'}</div>}
          </div>
          <PlayButton big on={!!myPomo && myPomo.frozen === undefined} onClick={() => (myPomo && myPomo.frozen === undefined ? stop() : startPomo(id))} />
        </div>
      )}
      {tab === 'pomo' && sessionIds.length > 0 && <SessionRow ids={sessionIds} lastId={sessionIds[sessionIds.length - 1]} book={!!task.pages} unit={unit} running={on} left={task.pages ? task.pages - pagesRead : undefined} />}

      {tab === 'add' && (
        <div className="mb-5">
          {flash && <div className="pop mb-2 text-right text-sm text-green">{flash}</div>}
          <div className="relative mb-4">
          <button onClick={() => openDay()} className="flex w-full items-center justify-between rounded-2xl bg-card-2 px-4 py-3.5 font-medium">
            <span>{dayLabel(day)}</span>
            <Calendar size={18} className="text-muted" />
          </button>
          {/* скрытое поле даты: из него открывается только системный календарь */}
          <input ref={dayRef} type="date" value={day} max={dateInput(Date.now())} onChange={(e) => e.target.value && setDay(e.target.value)} tabIndex={-1} aria-hidden className="pointer-events-none absolute inset-0 opacity-0" />
          </div>
          <HmInput h={h} m={m} onH={setH} onM={setM} />
          <button
            disabled={toMs(h, m) <= 0}
            onClick={() => {
              add(toMs(h, m))
              setH('')
              setM('')
            }}
            className="mt-3 w-full rounded-full bg-sel py-3.5 font-semibold text-on-sel disabled:opacity-30"
          >
            Добавить
          </button>
        </div>
      )}

      {/* работа: ставка и заработок */}
      <WorkBlock id={id} rate={task.rate} fallback={project?.rate} ms={total} currency={prefs.currency} />

      {/* история */}
      {tab === 'history' && (
        <div className="mb-5">
          {days.length === 0 && <div className="rounded-3xl bg-card-2 p-4 text-sm text-muted">Пока ни одного отрезка. Запусти таймер или добавь время.</div>}
        </div>
      )}
      {tab === 'history' && days.length > 0 && (
        <>
          <div className="label mb-2 text-muted">Тап, чтобы поправить</div>
          <div className="flex flex-col gap-3">
            {days.map(([d, list]) => (
              <div key={d}>
                <div className="mb-1 flex justify-between px-1 text-xs text-muted">
                  <span>{dayName(d, now)}</span>
                  <span>{human(list.reduce((a, e) => a + entryMs(e, 0, now), 0))}</span>
                </div>
                <div className="overflow-hidden rounded-2xl bg-card-2">
                  {list.map((e) => (
                    <button key={e.id} onClick={() => e.end !== null && setEditEntry(e.id)} className="block w-full border-b border-line px-4 py-3 text-left last:border-0">
                      <span className="flex items-center gap-3">
                        <span className="flex-1 text-sm">
                          {e.manual ? 'Вручную' : `${hm(e.start)} – ${e.end ? hm(e.end) : 'сейчас'}`}
                          {e.pages ? <span className="text-muted"> · {count(e.pages, unit)}</span> : null}
                        </span>
                        <span className={`font-dot text-lg font-bold tabular-nums ${e.end === null ? 'text-red' : ''}`}>{clock(entryMs(e, 0, now))}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {coverOpen && (
        <PhotoSheet
          title="Иконка дела"
          src={task.photo}
          onChange={(photo) => updateTask(id, photo ? { photo, icon: undefined, iconColor: undefined } : { photo: undefined })}
          icon={task.icon}
          iconColor={task.iconColor}
          color={task.color ?? project?.color}
          onColor={(c) => updateTask(id, { color: c, iconColor: task.icon ? c : task.iconColor })}
          onIcon={(icon, iconColor) => updateTask(id, { icon, iconColor, photo: icon ? undefined : task.photo })}
          onClose={() => setCoverOpen(false)}
        />
      )}
      {deleting && <Confirm text={`Удалить дело «${task.name}» и всё его время?`} yes="Удалить" onNo={() => setDeleting(false)} onYes={() => deleteTask(id)} />}
      {editEntry && (() => {
        const e = all.find((x) => x.id === editEntry)
        return e ? <EntryEditor entry={e} book={!!task.pages} unit={unit} left={task.pages ? task.pages - (pagesRead - (e.pages ?? 0)) : undefined} onClose={() => setEditEntry(null)} onDelete={() => (deleteEntry(e.id), setEditEntry(null))} /> : null
      })()}
    </Sheet>
  )
}

/** Поправить отрезок: день, начало и конец (или длительность), заметка; или удалить */
function EntryEditor({ entry, book, unit, left, onClose, onDelete }: { entry: Entry; book: boolean; unit: Unit; left?: number; onClose: () => void; onDelete: () => void }) {
  const updateEntry = useStore((s) => s.updateEntry)
  const end0 = entry.end ?? Date.now()
  const [day, setDay] = useState(dateInput(entry.start))
  const [from, setFrom] = useState(hm(entry.start))
  const [to, setTo] = useState(hm(end0))
  const [pages, setPages] = useState(entry.pages ? String(entry.pages) : '')

  // конец раньше начала — значит, после полуночи
  const [y, mo, d] = day.split('-').map(Number)
  const at = (t: string) => {
    const [hh, mm] = t.split(':').map(Number)
    return new Date(y, mo - 1, d, hh || 0, mm || 0).getTime()
  }
  const start = at(from)
  let end = at(to)
  if (end <= start) end += 86400000
  const ms = end - start
  const valid = Boolean(from && to && day) && ms > 0 && ms < 86400000

  const setDuration = (hh: string, mm: string) => {
    const t = new Date(start + toMs(hh, mm))
    setTo(hm(t.getTime()))
  }
  const h = String(Math.floor(ms / 3600000))
  const m = String(Math.floor((ms % 3600000) / 60000))

  return (
    <Sheet onClose={onClose} title="Отрезок времени">
      <div className="label mb-2 text-muted">День</div>
      <input type="date" className="field mb-4" value={day} max={dateInput(Date.now())} onChange={(e) => e.target.value && setDay(e.target.value)} />
      <div className="mb-4 flex gap-2">
        <label className="flex-1">
          <span className="label mb-2 block text-muted">Начало</span>
          <input type="time" className="field font-dot text-xl font-bold" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="flex-1">
          <span className="label mb-2 block text-muted">Конец</span>
          <input type="time" className="field font-dot text-xl font-bold" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      <div className="label mb-2 text-muted">Или длительность</div>
      <HmInput h={h} m={m} onH={(v) => setDuration(v, m)} onM={(v) => setDuration(h, v)} />
      {book && (
        <>
          <div className="label mb-2 mt-4 text-muted">Пройдено · {unit.many}</div>
          <input className="field font-dot text-xl font-bold" inputMode="numeric" placeholder="0" value={pages} onChange={(e) => setPages(e.target.value.replace(/\D/g, '').slice(0, 5))} />
        </>
      )}
      {book && left !== undefined && Number(pages) > left && (
        <div className="mb-2 text-sm text-red">Осталось {count(Math.max(0, left), unit)}, а вы вводите {Number(pages)}. Проверьте число.</div>
      )}
      <div className="mt-5 flex gap-2">
        <button onClick={onDelete} className="flex items-center gap-2 rounded-full bg-card-2 px-5 py-3 font-medium text-red">
          <Trash2 size={16} /> Удалить
        </button>
        <button
          disabled={!valid}
          onClick={() => {
            updateEntry(entry.id, { start, end, manual: false, pages: Number(pages) > 0 ? Number(pages) : undefined })
            onClose()
          }}
          className="flex-1 rounded-full bg-sel py-3 font-semibold text-on-sel disabled:opacity-30"
        >
          Сохранить
        </button>
      </div>
    </Sheet>
  )
}

/** Материал: сколько всего (страниц, уроков…) и сколько пройдено по всем отрезкам дела; единицу можно сменить */
function BookBlock({ id, pages, read, unit }: { id: string; pages?: number; read: number; unit: Unit }) {
  const updateTask = useStore((s) => s.updateTask)
  // форма открывается только по кнопке «Изменить», а не сама по себе
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(pages ? String(pages) : '')
  const [unitId, setUnitId] = useState(unit.id)
  const draft = unitOf(unitId)
  const clean = (v: string) => v.replace(/\D/g, '').slice(0, 5)

  // у обычного дела блока нет: тип («материал», «дело», «работа») выбирается при создании через «+»
  if (!pages) return null

  if (editing)
    return (
      <div className="mb-5 rounded-3xl bg-card-2 p-4">
        <div className="label mb-2 text-muted">Материал · в чём считать</div>
        <UnitChips value={unitId} onChange={setUnitId} />
        <div className="label mb-2 text-muted">Всего · {draft.many}</div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const n = Number(val)
            if (n > 0) {
              updateTask(id, { pages: n, unit: unitId })
              setEditing(false)
            }
          }}
        >
          <input className="field font-dot text-xl font-bold" inputMode="numeric" placeholder="0" value={val} onChange={(e) => setVal(clean(e.target.value))} autoFocus />
          <button type="submit" disabled={!(Number(val) > 0)} className="rounded-2xl bg-sel px-5 font-semibold text-on-sel disabled:opacity-30">
            Сохранить
          </button>
        </form>
        {Number(val) > 0 && Number(val) < read && (
          <div className="mt-2 text-sm text-red">Уже пройдено {count(read, draft)} — больше, чем вы вводите. Проверьте число.</div>
        )}
        {pages && (
          <button onClick={() => setEditing(false)} className="mt-3 text-sm text-muted underline">
            Отмена
          </button>
        )}
      </div>
    )

  const pct = Math.min(100, Math.round((read / (pages ?? 1)) * 100))
  return (
    <div className="mb-5 rounded-3xl bg-card-2 p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="label mb-2 text-muted">Материал · пройдено</div>
          <span className="font-dot text-4xl font-bold tabular-nums">{pct}%</span>
        </div>
        <div className="label text-right text-muted">
          {read} {outOf(pages ?? 0, unit)}
        </div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-card-3">
        <div className="h-full rounded-full bg-sel transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-3 flex gap-4 text-sm text-muted">
        <button
          onClick={() => {
            setVal(String(pages))
            setUnitId(unit.id)
            setEditing(true)
          }}
          className="underline"
        >
          Изменить
        </button>
      </div>
    </div>
  )
}


/** Работа: ставка в час (своя или ставка проекта) и заработок за всё время дела */
function WorkBlock({ id, rate, fallback, ms, currency }: { id: string; rate?: number; fallback?: number; ms: number; currency: string }) {
  const updateTask = useStore((s) => s.updateTask)
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(rate ? String(rate) : '')
  const eff = rate ?? fallback ?? 0
  const save = () => {
    const n = Number(val)
    updateTask(id, { rate: n > 0 ? n : undefined })
    setEditing(false)
  }

  if (editing)
    return (
      <div className="mb-5 rounded-3xl bg-card-2 p-4">
        <div className="label mb-2 text-muted">Работа · ставка в час</div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <input className="field" inputMode="decimal" placeholder={fallback ? String(fallback) : '0'} value={val} onChange={(e) => setVal(e.target.value.replace(',', '.').replace(/[^d.]/g, ''))} autoFocus />
          <button type="submit" className="rounded-2xl bg-sel px-5 font-semibold text-on-sel">Сохранить</button>
        </form>
        <div className="mt-3 flex gap-4 text-sm text-muted">
          <button onClick={() => setEditing(false)} className="underline">Отмена</button>
          {rate ? <button onClick={() => { updateTask(id, { rate: undefined }); setEditing(false) }} className="underline">Взять ставку проекта</button> : null}
        </div>
      </div>
    )

  // без ставки (ни своей, ни проекта) блок не показываем: кнопки «Это работа» больше нет
  if (!eff) return null

  return (
    <div className="mb-5 rounded-3xl bg-card-2 p-4">
      <div className="label mb-2 text-muted">Работа · {rate ? 'своя ставка' : 'ставка проекта'}</div>
      <div className="flex items-end justify-between gap-3">
        <span className="font-dot text-4xl font-bold tabular-nums text-green">{money((eff * ms) / 3600000, currency)}</span>
        <span className="label text-muted">{eff} {currency}/ч</span>
      </div>
      <button onClick={() => { setVal(rate ? String(rate) : ''); setEditing(true) }} className="mt-3 text-sm text-muted underline">
        Изменить ставку
      </button>
    </div>
  )
}

/** Подход: «Сохранить» — оставить время (и завершить, если идёт), «Очистить» — удалить все отрезки подхода; у материала — сколько пройдено */
function SessionRow({ ids, lastId, book, unit, running, left }: { ids: string[]; lastId: string; book: boolean; unit: Unit; running: boolean; left?: number }) {
  const { updateEntry, dropSession, stop, setPaused } = useStore()
  const [val, setVal] = useState('')
  return (
    <div className="mb-5">
      {book && (
        <input
          className="field mb-3 font-dot text-2xl font-bold"
          inputMode="numeric"
          placeholder={`Пройдено ${unit.many}`}
          value={val}
          onChange={(e) => setVal(e.target.value.replace(/\D/g, '').slice(0, 5))}
        />
      )}
      {book && left !== undefined && Number(val) > left && (
        <div className="mb-3 text-sm text-red">
          Осталось {count(Math.max(0, left), unit)}, а вы вводите {Number(val)}. Материал станет длиннее на {count(Number(val) - Math.max(0, left), unit)} — это ошибка?
        </div>
      )}
      <div className="flex gap-2">
        <button onClick={() => dropSession(ids)} className="rounded-full bg-card-2 px-5 py-3 font-medium text-red">
          Очистить
        </button>
        <button
          onClick={() => {
            if (book && Number(val) > 0) updateEntry(lastId, { pages: Number(val) })
            if (running) stop(Date.now())
            else setPaused(null)
          }}
          className="flex-1 rounded-full bg-sel py-3 font-semibold text-on-sel"
        >
          Сохранить
        </button>
      </div>
    </div>
  )
}

/** Меню дела: иконка и фото, переименовать и удалить — спрятаны, чтобы не нажать случайно */
function TaskMenu({ onCover, onRename, onDelete }: { onCover: () => void; onRename: () => void; onDelete: () => void }) {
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
      <button onClick={() => setOpen(!open)} className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-muted" aria-label="Действия с делом">
        <MoreVertical size={18} />
      </button>
      {open && (
        <div className="widget solid absolute right-0 top-11 z-50 w-52 overflow-hidden p-1 shadow-2xl shadow-black/40">
          {item('Иконка и фото', <Palette size={16} />, onCover)}
          {item('Переименовать', <Pencil size={16} />, onRename)}
          {item('Удалить дело', <Trash2 size={16} />, onDelete, true)}
        </div>
      )}
    </div>
  )
}

/** Подпись даты: «Сегодня», «Вчера» или день.месяц.год */
function dayLabel(d: string) {
  const today = dateInput(Date.now())
  const yesterday = dateInput(Date.now() - 86400000)
  const [y, m, dd] = d.split('-')
  const date = `${dd}.${m}.${y}`
  return d === today ? `Сегодня · ${date}` : d === yesterday ? `Вчера · ${date}` : date
}
