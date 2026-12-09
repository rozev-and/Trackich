import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { App } from '@capacitor/app'
import { LocalNotifications } from '@capacitor/local-notifications'
import { useStore, running, save } from '../store'
import { periodStart, sumMs } from './time'
import { appUpdate } from './updates'

/**
 * Свой плагин Android (android/app/src/main/java/app/timich/TimerNotificationPlugin.java):
 * уведомление идущего таймера, виджет на рабочем столе, ярлыки на иконке приложения.
 * Кнопки виджета, «Стоп» в уведомлении и ярлыки работают и без открытого приложения — нативная часть
 * копит их как действия, а приложение забирает их через consumeActions()
 */
interface Action {
  type: 'start' | 'stop' | 'pause' | 'finish'
  taskId?: string
  at: number
}
interface TimerNotification {
  show(o: { taskId: string; title: string; text: string; start: number; color: string; paused: boolean; elapsed: number }): Promise<void>
  hide(): Promise<void>
  consumeActions(): Promise<{ actions: Action[] }>
  setWidget(o: { taskId: string | null; title: string; text: string; running: boolean; start: number; color: string }): Promise<void>
  setShortcuts(o: { items: { id: string; title: string }[] }): Promise<void>
  addListener(event: 'action', cb: () => void): Promise<PluginListenerHandle>
}
const Native = registerPlugin<TimerNotification>('TimerNotification')

const ID_LONG = 50
const ID_POMO = 60
const ID_DAILY = 100 // 100…106 — на неделю вперёд
const ID_UPDATE = 70
const UPD_NOTIFIED = 'trackich-upd-notified' // о какой версии уже сказали — по одному уведомлению на версию

/** Применить нажатия, сделанные вне приложения: в виджете, в уведомлении, на ярлыке */
async function pullActions() {
  const { actions } = await Native.consumeActions()
  for (const a of actions) {
    const s = useStore.getState()
    const run = running(s)
    if (a.type === 'stop') {
      if (run && run.start < a.at) s.stop(a.at)
    } else if (a.type === 'pause') {
      // «Стоп» в уведомлении: пауза ровно с момента нажатия, даже если приложение открыли позже
      if (run && run.start < a.at) {
        s.stop()
        s.updateEntry(run.id, { end: a.at })
      }
    } else if (a.type === 'finish') {
      // «Завершить» на паузе: время уже записано, подход закончен
      if (!run && s.paused) s.setPaused(null)
    } else if (a.taskId && s.tasks.some((t) => t.id === a.taskId)) {
      if (running(s)?.taskId !== a.taskId) s.start(a.taskId, a.at)
    }
  }
}

const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--red').trim() || '#d71921'

/** Запустить, только если ключ поменялся: каждый вызов натива — лишняя работа */
const once = () => {
  let last = ''
  return (key: string, fn: () => unknown) => {
    if (key === last) return
    last = key
    try {
      void Promise.resolve(fn()).catch(() => {})
    } catch {
      /* без натива — ничего */
    }
  }
}

export async function startNotifications() {
  if (!Capacitor.isNativePlatform()) return
  await pullActions().catch(() => {})
  Native.addListener('action', () => void pullActions())
  App.addListener('resume', () => void pullActions())
  // уход в фон или закрытие: сразу записать состояние, не дожидаясь отложенной записи (250 мс) — запущенный отрезок не теряется
  App.addListener('pause', () => void save())

  await LocalNotifications.createChannel({ id: 'alerts', name: 'Помодоро и напоминания', importance: 4, vibration: true }).catch(() => {})
  let asked = false
  const ensurePermission = async () => {
    if (asked) return
    asked = true
    const p = await LocalNotifications.checkPermissions()
    if (p.display !== 'granted') await LocalNotifications.requestPermissions()
  }
  // новая версия на GitHub: при открытии приложения — одно уведомление на версию, нажатие открывает страницу с APK
  const checkUpdate = async () => {
    const r = await appUpdate()
    if (!r || localStorage.getItem(UPD_NOTIFIED) === r.v) return
    localStorage.setItem(UPD_NOTIFIED, r.v)
    await ensurePermission()
    await LocalNotifications.schedule({
      notifications: [{ id: ID_UPDATE, title: `Вышла версия ${r.v}`, body: 'Нажми, чтобы скачать. Данные сохранятся', channelId: 'alerts', smallIcon: 'ic_stat_timer', extra: { url: r.url } }],
    })
  }
  void LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
    const url = e.notification.extra?.url
    if (e.notification.id === ID_UPDATE && typeof url === 'string' && url.startsWith('https://github.com/')) window.open(url, '_blank')
  })
  void checkUpdate().catch(() => {})
  App.addListener('resume', () => void checkUpdate().catch(() => {}))

  const schedule = async (id: number, at: number, title: string, body: string) => {
    await LocalNotifications.cancel({ notifications: [{ id }] })
    if (at <= Date.now()) return
    await ensurePermission()
    await LocalNotifications.schedule({
      notifications: [{ id, title, body, channelId: 'alerts', smallIcon: 'ic_stat_timer', schedule: { at: new Date(at), allowWhileIdle: true } }],
    })
  }
  const cancel = (ids: number[]) => LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) })

  const timerN = once()
  const widgetN = once()
  const shortcutsN = once()
  const longN = once()
  const pomoN = once()
  const dailyN = once()

  const sync = () => {
    const s = useStore.getState()
    const run = running(s)
    const taskOf = (id?: string) => s.tasks.find((t) => t.id === id)
    const projectOf = (id?: string) => s.projects.find((p) => p.id === taskOf(id)?.projectId)
    const color = accent()

    // уведомление таймера: идёт — хронометр всего подхода; на паузе — замершее время; кнопки «Стоп/Старт» и «Завершить»
    const sid = run?.taskId ?? s.paused?.taskId
    const task = taskOf(sid)
    const done = s.paused && s.paused.taskId === sid ? s.paused.ids.reduce((a, id) => {
      const e = s.entries.find((x) => x.id === id)
      return a + (e && e.end !== null ? e.end - e.start : 0)
    }, 0) : 0
    const paused = !run
    const start = run ? run.start - done : 0
    timerN(task ? JSON.stringify([task.id, task.name, projectOf(task.id)?.name, color, paused, start, paused ? done : 0]) : '', () =>
      task
        ? Native.show({ taskId: task.id, title: task.name, text: projectOf(task.id)?.name ?? '', start, color, paused, elapsed: done })
        : Native.hide(),
    )

    // недавние дела: для виджета (последнее) и ярлыков на иконке (три последних)
    const recent: string[] = []
    for (const e of [...s.entries].sort((a, b) => b.start - a.start)) {
      const t = taskOf(e.taskId)
      if (!t || t.done || projectOf(t.id)?.archived || recent.includes(t.id)) continue
      recent.push(t.id)
      if (recent.length === 3) break
    }
    const wId = run?.taskId ?? recent[0] ?? null
    const w = taskOf(wId ?? undefined)
    const wData = { taskId: w ? w.id : null, title: w?.name ?? 'TRACKICH', text: w ? (projectOf(w.id)?.name ?? '') : 'Открой и создай первое дело', running: !!run, start: run?.start ?? 0, color }
    widgetN(JSON.stringify(wData), () => Native.setWidget(wData))
    const items = recent.map((id) => ({ id, title: taskOf(id)!.name }))
    shortcutsN(JSON.stringify(items), () => Native.setShortcuts({ items }))

    // «таймер идёт уже N часов»
    const h = s.prefs.longRunH
    longN(run && h ? `${run.id}:${h}` : '', () =>
      run && h ? schedule(ID_LONG, run.start + h * 3600000, `Таймер идёт уже ${h} ч`, `«${task?.name ?? 'Дело'}» всё ещё считается — может, пора выключить?`) : cancel([ID_LONG]),
    )

    // помодоро: конец работы и конец перерыва
    const p = s.pomo && s.pomo.frozen === undefined ? s.pomo : null // на паузе — напоминаний нет
    const pt = taskOf(p?.taskId)
    pomoN(p ? `${p.phase}:${p.until}` : '', () =>
      p
        ? p.phase === 'work'
          ? schedule(ID_POMO, p.until, 'Перерыв!', `${s.prefs.pomoWork} мин над «${pt?.name ?? 'делом'}» — отдохни ${s.prefs.pomoRest} мин`)
          : schedule(ID_POMO, p.until, 'Перерыв окончен', `Можно продолжать «${pt?.name ?? 'дело'}»`)
        : cancel([ID_POMO]),
    )

    // «сегодня ничего не отмечено»: на неделю вперёд; сегодня — только если ещё пусто
    const at = s.prefs.dailyAt
    const now = Date.now()
    const loggedToday = sumMs(s.entries, periodStart('today', now), now) > 0 || !!run
    const day = new Date().toDateString()
    dailyN(at ? `${at}:${loggedToday}:${day}` : 'off', async () => {
      await cancel(Array.from({ length: 7 }, (_, i) => ID_DAILY + i))
      if (!at) return
      const [hh, mm] = at.split(':').map(Number)
      const list = []
      for (let i = 0; i < 7; i++) {
        const d = new Date()
        d.setDate(d.getDate() + i)
        d.setHours(hh, mm, 0, 0)
        if (d.getTime() <= now || (i === 0 && loggedToday)) continue
        list.push({ id: ID_DAILY + i, title: 'Сегодня ничего не отмечено', body: 'Если что-то было — добавь время 🙂', channelId: 'alerts', smallIcon: 'ic_stat_timer', schedule: { at: d, allowWhileIdle: true } })
      }
      if (!list.length) return
      await ensurePermission()
      await LocalNotifications.schedule({ notifications: list })
    })
  }

  sync()
  useStore.subscribe(sync)
  // смена суток: пересчитать «сегодня» для напоминания
  setInterval(sync, 60000)
}
