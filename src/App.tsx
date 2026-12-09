import { useEffect } from 'react'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { BarChart3, FolderOpen, Pause, Settings as SettingsIcon } from 'lucide-react'
import { useStore, running, save } from './store'
import { useLook } from './theme'
import { closeTopSheet, useNow } from './components/ui'
import { Pic } from './components/Photo'
import { clock } from './lib/time'
import { Home } from './views/Home'
import { ProjectView } from './views/ProjectView'
import { TaskSheet } from './views/TaskSheet'
import { Settings } from './views/Settings'
import { Stats } from './views/Stats'
import { Onboarding } from './views/Onboarding'

export function App() {
  useLook()
  const screen = useStore((s) => s.screen)
  const taskOpen = useStore((s) => s.taskOpen)
  const hasProfile = useStore((s) => s.profile !== null)
  usePomodoro()

  // Android: «назад» листает экраны приложения, а не закрывает его; уходя в фон — сразу сохраняем
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const subs = [
      CapApp.addListener('backButton', () => {
        // сначала закрыть открытую шторку (как «Отмена»), потом — назад по экранам, на главной — свернуть
        if (closeTopSheet()) return
        if (!useStore.getState().back()) CapApp.minimizeApp()
      }),
      CapApp.addListener('pause', () => void save()),
    ]
    return () => subs.forEach((s) => s.then((h) => h.remove()))
  }, [])

  // при смене экрана — наверх
  // фигурные скобки обязательны: в новом Chromium scrollTo возвращает Promise, и React падал, приняв его за очистку
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  // первый запуск — знакомство
  if (!hasProfile) return <Onboarding />

  return (
    <>
      {screen.name === 'home' && <Home />}
      {screen.name === 'project' && <ProjectView key={screen.id} id={screen.id} />}
      {screen.name === 'settings' && <Settings />}
      {screen.name === 'stats' && <Stats />}
      {taskOpen && <TaskSheet key={taskOpen} id={taskOpen} />}
      <RunningBar />
      <BottomNav />
    </>
  )
}

/** Помодоро: раз в секунду проверяем, не кончилась ли фаза (и сразу — при возвращении в приложение) */
function usePomodoro() {
  const active = useStore((s) => s.pomo !== null)
  useEffect(() => {
    if (!active) return
    const tick = () => {
      const r = useStore.getState().pomoTick(Date.now())
      if (r && document.visibilityState === 'visible') navigator.vibrate?.(r === 'rest' ? [200, 100, 200] : [400])
    }
    tick()
    const id = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [active])
}

/**
 * Нижняя панель как в MUSICH: плавающий блок с крупными значками без подписей, выбранный раздел ярче.
 * Проект открыт — подсвечены «Проекты»
 */
function BottomNav() {
  const screen = useStore((s) => s.screen)
  const go = useStore((s) => s.go)
  const section = screen.name === 'project' ? 'home' : screen.name
  const items = [
    { id: 'home', label: 'Проекты', icon: FolderOpen },
    { id: 'stats', label: 'Статистика', icon: BarChart3 },
    { id: 'settings', label: 'Настройки', icon: SettingsIcon },
  ] as const
  return (
    <nav className="widget float fixed inset-x-2 z-30 mx-auto flex h-16 max-w-xl justify-around px-2" style={{ bottom: 'calc(0.5rem + var(--safe-bottom))' }}>
      {items.map(({ id, label, icon: Icon }) => {
        const active = section === id
        return (
          <button
            key={id}
            onClick={() => (active && screen.name === id ? window.scrollTo({ top: 0, behavior: 'smooth' }) : go({ name: id }))}
            aria-label={label}
            className={`flex flex-1 items-center justify-center rounded-2xl transition-colors ${active ? 'text-fg' : 'text-muted opacity-50'}`}
          >
            <Icon size={26} strokeWidth={active ? 2 : 1.6} />
          </button>
        )
      })}
    </nav>
  )
}

/** Плашка идущего таймера внизу: видно с любого экрана, тап — к делу */
function RunningBar() {
  const { entries, tasks, projects, taskOpen, pomo, stop, go, openTask } = useStore()
  const now = useNow()
  const run = running({ entries })
  // перерыв помодоро — таймер стоит, но плашка остаётся с обратным отсчётом
  // помодоро на паузе и ни одного идущего отрезка — плашку не показываем, как при паузе таймера
  if (!run && pomo?.frozen !== undefined) return null
  const taskId = run?.taskId ?? pomo?.taskId
  if (!taskId || taskOpen === taskId) return null
  const task = tasks.find((t) => t.id === taskId)
  const project = task && projects.find((p) => p.id === task.projectId)
  if (!task || !project) return null
  // материал: полоска — сколько пройдено; у остальных полоски нет
  const read = entries.reduce((a, e) => a + (e.taskId === task.id ? (e.pages ?? 0) : 0), 0)
  const pct = task.pages ? Math.min(100, Math.round((read / task.pages) * 100)) : null
  const time = pomo ? clock(Math.max(0, pomo.until - now)).replace(/^00:/, '') : run ? clock(now - run.start) : ''
  return (
    // над нижней панелью: панель 4rem + её отступ снизу 0.5rem + зазор 0.5rem
    <div className="fixed inset-x-0 z-30 px-2" style={{ bottom: 'calc(var(--safe-bottom) + 5rem)' }}>
      <div
        onClick={() => {
          go({ name: 'project', id: project.id })
          openTask(task.id)
        }}
        className="widget float rise mx-auto max-w-xl cursor-pointer p-3 shadow-2xl shadow-black/40"
      >
        <div className="flex items-center gap-3">
          {/* у дела своя аватарка — показываем её, иначе аватарку проекта */}
          {task.photo || task.icon ? (
            <Pic kind="task" src={task.photo} icon={task.icon} iconColor={task.iconColor} fallback={task.name} color={task.color ?? project.color} size={46} />
          ) : (
            <Pic src={project.photo} icon={project.icon} iconColor={project.iconColor} fallback={project.name} color={project.color} size={46} />
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{task.name}</div>
            <div className="mt-0.5 flex items-center gap-2 text-sm text-muted">
              <span className="truncate">{pomo ? (pomo.phase === 'work' ? 'помодоро · работа' : 'помодоро · перерыв') : project.name}</span>
              <span className="font-dot font-bold tabular-nums text-red">{time}</span>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation()
              navigator.vibrate?.(15)
              stop()
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sel text-on-sel"
            aria-label="Остановить"
          >
            <Pause size={18} fill="currentColor" strokeWidth={0} />
          </button>
        </div>
        {pct !== null && (
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-card-3">
            <div className="h-full rounded-full bg-sel transition-all" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
    </div>
  )
}
