import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Flame, Layers } from 'lucide-react'
import { useStore, rateOf } from '../store'
import { Dur, PeriodTabs, Sheet, useNow } from '../components/ui'
import { Pic } from '../components/Photo'
import { byDay, dayName, dayTotals, entryMs, human, MONTHS_SHORT, periodStart, PERIODS, WEEKDAYS } from '../lib/time'
import { money } from '../lib/share'

const WEEKS = 53

const startOfDay = (t: number) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
const addDays = (t: number, n: number) => {
  const d = new Date(t)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

/** Горизонтальная полоска с подписью: проекты, метки, дни недели */
function Bar({ label, ms, max, color, extra }: { label: string; ms: number; max: number; color?: string; extra?: string }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          {color && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />}
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 text-muted">
          {human(ms)}
          {extra && <span className="ml-2 text-fg">{extra}</span>}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-card-3">
        <div className="h-full rounded-full transition-all" style={{ width: `${max > 0 ? (ms / max) * 100 : 0}%`, background: color ?? 'var(--red)' }} />
      </div>
    </div>
  )
}

export function Stats() {
  const { projects, tasks, entries: all, period, prefs } = useStore()
  const now = useNow()
  const [only, setOnly] = useState<string | null>(null) // один проект или все
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)

  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects])
  const entries = useMemo(() => (only ? all.filter((e) => taskById.get(e.taskId)?.projectId === only) : all), [all, only, taskById])
  const allTotals = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of all) {
      const pid = taskById.get(e.taskId)?.projectId
      if (pid) m.set(pid, (m.get(pid) ?? 0) + entryMs(e, 0, now))
    }
    return m
  }, [all, taskById, now])
  const days = useMemo(() => dayTotals(entries, now), [entries, now])

  // ---------- карта активности: 53 недели, колонка — неделя с понедельника ----------
  const today = startOfDay(now)
  const firstMonday = addDays(today, -((new Date(today).getDay() + 6) % 7) - (WEEKS - 1) * 7)
  const max = Math.max(0, ...days.values())
  const level = (ms: number) => (ms <= 0 ? 0 : Math.min(4, Math.ceil((ms / max) * 4)))
  const LEVELS = ['var(--card-3)', 'color-mix(in srgb, var(--red) 30%, var(--card-3))', 'color-mix(in srgb, var(--red) 55%, var(--card-3))', 'color-mix(in srgb, var(--red) 78%, var(--card-3))', 'var(--red)']
  const weeks = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(firstMonday, w * 7 + d)))

  useEffect(() => {
    // карта открывается на последних неделях
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth })
  }, [])

  // ---------- серии дней подряд ----------
  const { streak, best, activeDays } = useMemo(() => {
    const active = [...days.entries()].filter(([, ms]) => ms >= 60000).map(([d]) => d)
    const set = new Set(active)
    let streak = 0
    // сегодня ещё не начинала — серия считается со вчера
    for (let d = set.has(today) ? today : addDays(today, -1); set.has(d); d = addDays(d, -1)) streak++
    let best = 0
    for (const d of active) {
      if (set.has(addDays(d, -1))) continue
      let n = 0
      for (let x = d; set.has(x); x = addDays(x, 1)) n++
      best = Math.max(best, n)
    }
    return { streak, best, activeDays: active.length }
  }, [days, today])

  // ---------- выбранный период ----------
  const from = periodStart(period, now)
  const inPeriod = useMemo(() => entries.filter((e) => (e.end ?? now) > from), [entries, from, now])
  const total = inPeriod.reduce((a, e) => a + entryMs(e, from, now), 0)

  // время и деньги по проектам; деньги — по ставке каждого дела (своя или проекта)
  const [byProject, moneyBy] = useMemo(() => {
    const m = new Map<string, number>()
    const money = new Map<string, number>()
    for (const e of inPeriod) {
      const t = taskById.get(e.taskId)
      const p = t?.projectId
      if (!p) continue
      const ms = entryMs(e, from, now)
      m.set(p, (m.get(p) ?? 0) + ms)
      money.set(p, (money.get(p) ?? 0) + (rateOf(t, projectById.get(p)) * ms) / 3600000)
    }
    return [[...m.entries()].sort((a, b) => b[1] - a[1]), money] as const
  }, [inPeriod, taskById, projectById, from, now])

  // последние 14 дней — столбики по проектам
  const last14 = useMemo(() => {
    const start = addDays(today, -13)
    const cols = Array.from({ length: 14 }, (_, i) => ({ day: addDays(start, i), parts: new Map<string, number>() }))
    for (const e of entries) {
      if ((e.end ?? now) < start) continue
      const p = taskById.get(e.taskId)?.projectId ?? ''
      for (const [d, ms] of byDay(e, now)) {
        const col = cols.find((c) => c.day === d)
        if (col) col.parts.set(p, (col.parts.get(p) ?? 0) + ms)
      }
    }
    return cols
  }, [entries, taskById, today, now])
  const max14 = Math.max(1, ...last14.map((c) => [...c.parts.values()].reduce((a, b) => a + b, 0)))

  const earnings = [...moneyBy.values()].reduce((a, b) => a + b, 0)

  // ---------- выбранный день на карте ----------
  const pickedParts = useMemo(() => {
    if (picked === null) return []
    const m = new Map<string, number>()
    for (const e of entries)
      for (const [d, ms] of byDay(e, now)) if (d === picked) {
        const p = taskById.get(e.taskId)?.projectId ?? ''
        m.set(p, (m.get(p) ?? 0) + ms)
      }
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [picked, entries, taskById, now])

  const monthLabel = (w: number) => {
    const first = weeks[w][0]
    const prev = w > 0 ? weeks[w - 1][0] : null
    return prev === null || new Date(first).getMonth() !== new Date(prev).getMonth() ? MONTHS_SHORT[new Date(first).getMonth()] : ''
  }

  return (
    <div className="view-in mx-auto max-w-xl px-2 pb-48 pt-4">
      <header className="mb-4 flex items-center gap-2">
        <h1 className="flex-1 px-2 text-2xl font-bold">Статистика</h1>
        {/* какой проект смотреть — кнопка открывает список: длинные названия больше не обрезаются лентой */}
        {projects.length > 1 && (
          <button onClick={() => setPicking(true)} className="flex max-w-[55%] items-center gap-2 rounded-full bg-sel-page px-3.5 py-2 text-sm font-medium text-on-sel-page">
            {only && projectById.get(only) && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: projectById.get(only)!.color }} />}
            <span className="truncate">{only ? (projectById.get(only)?.name ?? 'Проект') : 'Все проекты'}</span>
            <ChevronDown size={16} className="shrink-0" />
          </button>
        )}
      </header>


      {/* активность */}
      <section className="widget mb-3 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="label text-muted">Активность</span>
          <span className="label flex items-center gap-1 text-muted">
            меньше
            {LEVELS.map((c, i) => (
              <span key={i} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />
            ))}
            больше
          </span>
        </div>
        <div className="flex gap-1.5">
          {/* подписи — та же сетка, что у колонки недели: строка месяца h-6, потом 7 строк h-7 через 6px.
              Так они совпадают с клетками при любом «Размере интерфейса» */}
          <div className="label flex shrink-0 flex-col text-muted" style={{ gap: 6 }}>
            <span className="h-6" />
            {WEEKDAYS.map((d) => (
              <span key={d} className="flex h-7 items-center">
                {d}
              </span>
            ))}
          </div>
          <div
            ref={scroller}
            className="select-none overflow-x-auto"
            // на ПК мышью карту можно тянуть, как пальцем; после перетаскивания тап по дню не срабатывает
            onPointerDown={(e) => {
              if (e.pointerType !== 'mouse' || !scroller.current) return
              drag.current = { x: e.clientX, left: scroller.current.scrollLeft, moved: false }
            }}
            onPointerMove={(e) => {
              const d = drag.current
              if (!d || !scroller.current) return
              if (Math.abs(e.clientX - d.x) > 4) d.moved = true
              if (d.moved) scroller.current.scrollLeft = d.left - (e.clientX - d.x)
            }}
            onPointerUp={() => setTimeout(() => (drag.current = null))}
            onPointerLeave={() => (drag.current = null)}
            onClickCapture={(e) => {
              if (drag.current?.moved) {
                e.stopPropagation()
                e.preventDefault()
              }
            }}
            style={{ cursor: 'grab' }}
          >
            <div className="flex" style={{ gap: 6 }}>
              {weeks.map((week, w) => (
                <div key={w} className="flex flex-col" style={{ gap: 6 }}>
                  <span className="label h-6 whitespace-nowrap text-muted">{monthLabel(w)}</span>
                  {week.map((d) => {
                    const ms = days.get(d) ?? 0
                    const future = d > today
                    return (
                      <button
                        key={d}
                        disabled={future}
                        onClick={() => setPicked(picked === d ? null : d)}
                        className="h-7 w-7 rounded-[8px]"
                        style={{
                          background: future ? 'transparent' : LEVELS[level(ms)],
                          boxShadow: picked === d ? '0 0 0 1.5px var(--fg)' : d === today ? 'inset 0 0 0 1px var(--muted)' : undefined,
                        }}
                        aria-label={`${dayName(d, now)}: ${human(ms)}`}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {picked !== null && (
          <div className="fade-in mt-4 rounded-2xl bg-card-2 p-3">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-semibold">{dayName(picked, now)}</span>
              <span className="text-muted">{human(days.get(picked) ?? 0)}</span>
            </div>
            {pickedParts.length === 0 ? (
              <div className="text-sm text-muted">В этот день ничего не отмечено</div>
            ) : (
              <div className="flex flex-col gap-2">
                {pickedParts.map(([p, ms]) => (
                  <Bar key={p} label={projectById.get(p)?.name ?? '—'} ms={ms} max={pickedParts[0][1]} color={projectById.get(p)?.color} />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-card-2 p-3">
            <div className="flex items-center justify-center gap-1 font-dot text-2xl font-bold">
              {streak}
              {streak > 0 && <Flame size={16} className="text-red" />}
            </div>
            <div className="label mt-1 text-muted">дней подряд</div>
          </div>
          <div className="rounded-2xl bg-card-2 p-3">
            <div className="font-dot text-2xl font-bold">{best}</div>
            <div className="label mt-1 text-muted">лучшая серия</div>
          </div>
          <div className="rounded-2xl bg-card-2 p-3">
            <div className="font-dot text-2xl font-bold">{activeDays}</div>
            <div className="label mt-1 text-muted">дней с делами</div>
          </div>
        </div>
      </section>

      {/* последние две недели */}
      <section className="widget mb-3 p-4">
        <div className="label mb-3 text-muted">Последние 14 дней</div>
        <div className="flex h-32 items-end gap-1">
          {last14.map((c) => {
            const sum = [...c.parts.values()].reduce((a, b) => a + b, 0)
            return (
              <div key={c.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div className="flex w-full flex-col-reverse overflow-hidden rounded-md" style={{ height: `${(sum / max14) * 100}%`, minHeight: sum > 0 ? 3 : 0 }}>
                  {[...c.parts.entries()].map(([p, ms]) => (
                    <div key={p} style={{ flexGrow: ms, background: projectById.get(p)?.color ?? 'var(--red)' }} />
                  ))}
                </div>
                <span className={`label ${c.day === today ? 'text-fg' : 'text-muted'}`}>{new Date(c.day).getDate()}</span>
              </div>
            )
          })}
        </div>
      </section>

      <div className="mb-3 overflow-x-auto">
        <PeriodTabs />
      </div>

      <section className="widget mb-3 p-5">
        <div className="label mb-3 text-muted">Всего · {PERIODS.find((p) => p.id === period)?.name}</div>
        <Dur ms={total} size="lg" />
        {earnings > 0 && <div className="mt-2 font-semibold text-green">≈ {money(earnings, prefs.currency)}</div>}
      </section>

      {byProject.length > 0 && !only && (
        <section className="widget mb-3 flex flex-col gap-3 p-5">
          <div className="label text-muted">Проекты</div>
          {byProject.map(([p, ms]) => {
            const pr = projectById.get(p)
            return (
              <Bar
                key={p}
                label={`${pr?.name ?? '—'} · ${Math.round((ms / total) * 100)}%`}
                ms={ms}
                max={byProject[0][1]}
                color={pr?.color}
                extra={moneyBy.get(p) ? money(moneyBy.get(p)!, prefs.currency) : undefined}
              />
            )
          })}
        </section>
      )}

      {all.length === 0 && <div className="mt-6 text-center text-sm text-ink-muted">Статистика появится, когда отметишь первое время.</div>}
      {picking && (
        <Sheet onClose={() => setPicking(false)} title="Какой проект смотреть">
          <div className="flex flex-col gap-1">
            {[null, ...projects.map((p) => p.id)].map((id) => {
              const p = id ? projectById.get(id) : null
              const ms = id ? allTotals.get(id) ?? 0 : [...allTotals.values()].reduce((x, y) => x + y, 0)
              const active = only === id
              return (
                <button
                  key={id ?? 'all'}
                  onClick={() => {
                    setOnly(id)
                    setPicked(null)
                    setPicking(false)
                  }}
                  className={`flex items-center gap-3 rounded-2xl p-2.5 text-left ${active ? 'bg-card-2' : ''}`}
                >
                  {p ? (
                    <Pic src={p.photo} icon={p.icon} iconColor={p.iconColor} fallback={p.name} color={p.color} size={40} />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card-3">
                      <Layers size={18} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p ? p.name : 'Все проекты'}</span>
                    <span className="label text-muted">
                      {human(ms)}
                      {p?.archived ? ' · в архиве' : ''}
                    </span>
                  </span>
                  {active && <Check size={20} className="shrink-0 text-red" />}
                </button>
              )
            })}
          </div>
        </Sheet>
      )}
    </div>
  )
}

