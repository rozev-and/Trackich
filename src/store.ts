import { create } from 'zustand'
import { Preferences } from '@capacitor/preferences'
import type { Period } from './lib/time'

/** Цель проекта: сколько часов набрать за день, неделю, месяц или всего */
export type GoalKind = 'day' | 'week' | 'month' | 'total'
export interface Goal {
  kind: GoalKind
  ms: number
}

/** Проект — папка для дел; время проекта — сумма времени его дел */
export interface Project {
  id: string
  name: string
  color: string
  created: number
  archived?: boolean
  goal?: Goal
  rate?: number // ставка, ₽ в час
  photo?: string // иконка проекта: data-URL; нет — первая буква на цвете проекта
  icon?: string // или значок из набора (ключ из components/Icons.tsx); работает, когда нет фото
  iconColor?: string // цвет значка; нет — цвет проекта
}

/** Дело внутри проекта */
export interface Task {
  id: string
  projectId: string
  name: string
  created: number
  done?: boolean
  pages?: number // материал (книга, курс…): сколько всего — страниц, уроков…; нет — обычное дело
  unit?: string // материал: в чём считать (lib/units); нет — страницы, как у старых книг
  rate?: number // работа: ставка ₽/час для этого дела; нет — ставка проекта
  photo?: string // фото дела (data-URL); как у проекта
  icon?: string // или иконка из набора
  iconColor?: string // цвет иконки
  color?: string // цвет дела (для буквы и иконки); нет — цвет проекта
  tags?: string[] // метки были в ранних версиях; больше не показываются, остаются только в старых архивах
}

/** Отрезок времени: от таймера (end = null — идёт сейчас) или добавленный вручную */
export interface Entry {
  id: string
  taskId: string
  start: number
  end: number | null
  manual?: boolean
  note?: string
  pages?: number // материал: сколько пройдено за этот отрезок (в единицах материала)
}

/** Помодоро: работа (таймер идёт) → перерыв (таймер стоит) → конец */
export interface Pomo {
  taskId: string
  phase: 'work' | 'rest'
  until: number
  frozen?: number // пауза: сколько осталось фазы, пока стоим
}

/** Профиль — кто пользуется телефоном: заводится при первом запуске, без пароля и сервера */
export interface Profile {
  name: string
  avatar: string // эмодзи — заглушка, пока нет фото
  photo?: string // своё фото: data-URL квадратного JPEG (обрезан в приложении)
  created: number
}

export type Mode = 'light' | 'dark' | 'system'

/** Форма аватарки: круг, скруглённый, мягкий, квадрат */
export type AvatarShape = 'circle' | 'squircle' | 'soft' | 'square'

export interface Look {
  mode: Mode
  palette: string
  accent: string | null // null — как в теме
  blocks: string | null // null — как в теме, 'accent' — оттенок акцента
  radius: number // скругление углов: множитель, 0 — острые, 1 — средние
  scale: number // размер интерфейса: 1 — обычный, больше — крупнее (всё в rem)
  textFont: string | null // шрифт текста (id из lib/fonts.ts); null — как в теме
  digitFont: string // шрифт цифр; doto — точечный шрифт Nothing
  avatarUser: AvatarShape // форма аватарки пользователя
  avatarProject: AvatarShape // форма аватарки проектов
  avatarTask: AvatarShape // форма аватарки дел
}

/** Порядок проектов на главной */
export type ProjectSort = 'name' | 'name-desc' | 'new' | 'old' | 'time' | 'recent'

export interface Prefs {
  homeSort: ProjectSort
  taskSort: ProjectSort // порядок дел внутри проекта
  longRunH: number // напомнить, если таймер идёт столько часов; 0 — не напоминать
  dailyAt: string | null // «ничего не отмечено» в это время ('20:00'); null — выключено
  pomoWork: number // минуты
  pomoRest: number
  currency: string
  autoCopy: boolean // копия данных в папке телефона — переживает удаление приложения
}

/** Раздел настроек: открывается отдельной страницей со стрелкой «назад» */
export type SettingsSection = 'look' | 'timer' | 'money' | 'data'
export type Screen = { name: 'home' } | { name: 'project'; id: string } | { name: 'settings'; section?: SettingsSection } | { name: 'stats' }

export interface Data {
  projects: Project[]
  tasks: Task[]
  entries: Entry[]
  pomo?: Pomo | null
  paused?: { taskId: string; ids: string[] } | null
}

/** Архив профиля: всё, что нужно, чтобы перенести TRACKICH на другой телефон */
export interface Archive extends Data {
  profile?: Profile | null
  look?: Look
  prefs?: Prefs
}

interface State extends Data {
  ready: boolean
  profile: Profile | null
  setProfile: (p: Profile) => void
  look: Look
  prefs: Prefs
  pomo: Pomo | null
  period: Period
  screen: Screen
  taskOpen: string | null // открытая шторка дела
  paused: { taskId: string; ids: string[] } | null // пауза: отрезки подхода, который ждёт «сохранить» или «очистить»
  setPaused: (p: { taskId: string; ids: string[] } | null) => void
  dropSession: (ids: string[]) => void

  go: (s: Screen) => void
  back: () => boolean
  openTask: (id: string | null) => void
  setPeriod: (p: Period) => void
  setLook: (l: Partial<Look>) => void
  setPrefs: (p: Partial<Prefs>) => void

  addProject: (p: Omit<Project, 'id' | 'created'>) => string
  updateProject: (id: string, p: Partial<Project>) => void
  deleteProject: (id: string) => void
  addTask: (projectId: string, name: string) => string
  updateTask: (id: string, t: Partial<Task>) => void
  deleteTask: (id: string) => void

  start: (taskId: string, at?: number) => void
  stop: (at?: number) => void
  startPomo: (taskId: string) => void
  pomoTick: (now: number) => 'rest' | 'end' | null
  addTime: (taskId: string, ms: number, day: number) => void
  updateEntry: (id: string, e: Partial<Entry>) => void
  deleteEntry: (id: string) => void

  importData: (d: Archive) => void
  mergeData: (d: Archive) => { projects: number; tasks: number; entries: number }
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

export const PROJECT_COLORS = ['#d71921', '#ff6a13', '#ffc21a', '#2fbf5b', '#14b8a6', '#2f6bff', '#8b5cf6', '#ff3d7f', '#9ca3af']

const DEFAULT_LOOK: Look = { mode: 'dark', palette: 'nothing', accent: null, blocks: null, radius: 1, scale: 1.1, textFont: null, digitFont: 'doto', avatarUser: 'circle', avatarProject: 'squircle', avatarTask: 'circle' }
const DEFAULT_PREFS: Prefs = { homeSort: 'name', taskSort: 'name', longRunH: 3, dailyAt: null, pomoWork: 25, pomoRest: 5, currency: '₽', autoCopy: true }

/** Закрыть идущий отрезок моментом at; меньше секунды — случайное нажатие, не храним */
const closeRunning = (entries: Entry[], at: number) =>
  entries.flatMap((e) => (e.end === null ? (at - e.start < 1000 ? [] : [{ ...e, end: Math.max(at, e.start) }]) : [e]))

export const useStore = create<State>()((set, get) => ({
  ready: false,
  profile: null,
  setProfile: (profile) => set({ profile }),
  projects: [],
  tasks: [],
  entries: [],
  pomo: null,
  look: DEFAULT_LOOK,
  prefs: DEFAULT_PREFS,
  period: 'today',
  screen: { name: 'home' },
  taskOpen: null,
  paused: null,
  setPaused: (paused) => set(paused ? { paused } : { paused, pomo: null }),
  dropSession: (ids) => set({ entries: get().entries.filter((e) => !ids.includes(e.id)), paused: null, pomo: null }),

  go: (screen) => set({ screen, taskOpen: null }),
  // «назад» (кнопка Android): закрыть шторку → вернуться на главную; false — уже на главной
  back: () => {
    const { taskOpen, screen } = get()
    if (taskOpen) return set({ taskOpen: null }), true
    if (screen.name === 'settings' && screen.section) return set({ screen: { name: 'settings' } }), true
    if (screen.name !== 'home') return set({ screen: { name: 'home' } }), true
    return false
  },
  openTask: (taskOpen) => set({ taskOpen }),
  setPeriod: (period) => set({ period }),
  setLook: (l) => set({ look: { ...get().look, ...l } }),
  setPrefs: (p) => set({ prefs: { ...get().prefs, ...p } }),

  addProject: (p) => {
    const id = uid()
    set({ projects: [...get().projects, { ...p, id, created: Date.now() }] })
    return id
  },
  updateProject: (id, p) => set({ projects: get().projects.map((x) => (x.id === id ? { ...x, ...p } : x)) }),
  deleteProject: (id) => {
    const taskIds = new Set(get().tasks.filter((t) => t.projectId === id).map((t) => t.id))
    set({
      projects: get().projects.filter((p) => p.id !== id),
      tasks: get().tasks.filter((t) => !taskIds.has(t.id)),
      entries: get().entries.filter((e) => !taskIds.has(e.taskId)),
      pomo: get().pomo && taskIds.has(get().pomo!.taskId) ? null : get().pomo,
    })
  },
  addTask: (projectId, name) => {
    const id = uid()
    set({ tasks: [...get().tasks, { id, projectId, name, created: Date.now() }] })
    return id
  },
  updateTask: (id, t) => set({ tasks: get().tasks.map((x) => (x.id === id ? { ...x, ...t } : x)) }),
  deleteTask: (id) => {
    set({
      tasks: get().tasks.filter((t) => t.id !== id),
      entries: get().entries.filter((e) => e.taskId !== id),
      taskOpen: null,
      pomo: get().pomo?.taskId === id ? null : get().pomo,
    })
  },

  // таймер идёт один: запуск другого дела останавливает текущее. Обычный запуск/стоп выключает помодоро
  start: (taskId, at) => {
    const now = at ?? Date.now()
    const prev = get().paused
    set({ entries: [...closeRunning(get().entries, now), { id: uid(), taskId, start: now, end: null }], pomo: null, paused: prev?.taskId === taskId ? prev : null })
  },
  stop: (at) => {
    const s = get()
    const open = s.entries.find((e) => e.end === null)
    const now = Date.now()
    const entries = closeRunning(s.entries, at ?? now)
    // в этой версии пауз нет: стоп всегда записывает время и заканчивает
    if (at !== undefined || import.meta.env.VITE_RELEASE_TAG === 'p') return set({ entries, pomo: null, paused: null })
    // пауза: отрезок закрыт, но подход (все отрезки дела) ждёт «сохранить» или «очистить»
    const prev = s.paused
    const ids = open ? [...(prev && prev.taskId === open.taskId ? prev.ids : []), open.id] : []
    // помодоро на паузе: запоминаем, сколько осталось фазы, и стоим, а не сбрасываемся
    const pomo = open && s.pomo && s.pomo.taskId === open.taskId && s.pomo.frozen === undefined ? { ...s.pomo, frozen: Math.max(0, s.pomo.until - now) } : s.pomo
    set({ entries, pomo, paused: open ? { taskId: open.taskId, ids } : prev })
  },
  startPomo: (taskId) => {
    const now = Date.now()
    const p = get().pomo
    // продолжить помодоро с паузы — с того же места; иначе новое
    const resume: Pomo | null = p && p.taskId === taskId && p.frozen !== undefined ? { ...p, until: now + p.frozen, frozen: undefined } : null
    set({
      entries: [...closeRunning(get().entries, now), { id: uid(), taskId, start: now, end: null }],
      pomo: resume ?? { taskId, phase: 'work', until: now + get().prefs.pomoWork * 60000 },
    })
  },
  // время фазы вышло: работа → таймер стоп (ровно в конце фазы) и перерыв; перерыв → конец
  pomoTick: (now) => {
    const p = get().pomo
    if (!p || p.frozen !== undefined || now < p.until) return null
    if (p.phase === 'rest') return set({ pomo: null }), 'end'
    const entries = closeRunning(get().entries, p.until)
    const rest: Pomo = { ...p, phase: 'rest', until: p.until + get().prefs.pomoRest * 60000 }
    // приложение было закрыто дольше перерыва — сразу конец
    if (now >= rest.until) return set({ entries, pomo: null }), 'end'
    set({ entries, pomo: rest })
    return 'rest'
  },
  // вручную: отрезок заканчивается сейчас (если выбран сегодняшний день) или в 18:00 выбранного дня.
  // Время всегда остаётся внутри выбранного дня: не помещается до конца — начинаем с полуночи этого дня
  addTime: (taskId, ms, day) => {
    if (ms <= 0) return
    const d = new Date(day)
    const from = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    ms = Math.min(ms, 24 * 3600000)
    const today = new Date()
    let end = d.toDateString() === today.toDateString() ? today.getTime() : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18).getTime()
    if (end - ms < from) end = from + ms
    set({ entries: [...get().entries, { id: uid(), taskId, start: end - ms, end, manual: true }] })
  },
  updateEntry: (id, e) => set({ entries: get().entries.map((x) => (x.id === id ? { ...x, ...e } : x)) }),
  deleteEntry: (id) => set({ entries: get().entries.filter((e) => e.id !== id) }),

  /**
   * Добавить из файла, ничего не удаляя: проект с тем же именем — тот же проект, дело с тем же именем в нём — то же дело,
   * отрезок, который уже есть (тот же id или то же дело, начало и конец), второй раз не добавляется.
   * Профиль, тема и настройки остаются свои
   */
  mergeData: (d) => {
    const s = get()
    const projects = [...s.projects]
    const tasks = [...s.tasks]
    const entries = [...s.entries]
    const norm = (x: string) => x.trim().toLowerCase()
    const pMap = new Map<string, string>()
    const tMap = new Map<string, string>()
    const added = { projects: 0, tasks: 0, entries: 0 }
    for (const p of d.projects ?? []) {
      const same = projects.find((x) => x.id === p.id || norm(x.name) === norm(p.name))
      if (same) pMap.set(p.id, same.id)
      else {
        projects.push(p)
        pMap.set(p.id, p.id)
        added.projects++
      }
    }
    for (const t of d.tasks ?? []) {
      const pid = pMap.get(t.projectId)
      if (!pid) continue
      const same = tasks.find((x) => x.id === t.id || (x.projectId === pid && norm(x.name) === norm(t.name)))
      if (same) tMap.set(t.id, same.id)
      else {
        tasks.push({ ...t, projectId: pid })
        tMap.set(t.id, t.id)
        added.tasks++
      }
    }
    for (const e of d.entries ?? []) {
      const tid = tMap.get(e.taskId)
      // идущий таймер из файла не переносим — он относится к другому телефону
      if (!tid || e.end === null) continue
      if (entries.some((x) => x.id === e.id || (x.taskId === tid && x.start === e.start && x.end === e.end))) continue
      entries.push({ ...e, taskId: tid })
      added.entries++
    }
    set({ projects, tasks, entries })
    return added
  },
  // из архива: данные всегда, профиль и оформление — если они в архиве есть
  // идущий таймер из архива не переносим: он остался на том телефоне, иначе здесь «шёл» бы с момента выгрузки
  importData: (d) =>
    set({
      projects: d.projects ?? [],
      tasks: d.tasks ?? [],
      entries: (d.entries ?? []).filter((e) => e.end !== null),
      pomo: null,
      paused: null,
      ...(d.profile ? { profile: d.profile } : {}),
      ...(d.look ? { look: { ...DEFAULT_LOOK, ...d.look } } : {}),
      ...(d.prefs ? { prefs: { ...DEFAULT_PREFS, ...d.prefs } } : {}),
    }),
}))

export const running = (s: { entries: Entry[] }) => s.entries.find((e) => e.end === null) ?? null

/** Ставка в час для времени дела: своя ставка дела, иначе ставка проекта, иначе 0 */
export const rateOf = (t?: Pick<Task, 'rate'> | null, p?: Pick<Project, 'rate'> | null) => t?.rate ?? p?.rate ?? 0

// ---------- хранение на телефоне ----------
// Preferences — это SharedPreferences Android: не пропадает, даже если система почистит память WebView

const DATA_KEY = 'timich-data'
const LOOK_KEY = 'timich-look'
const PREFS_KEY = 'timich-prefs'
const PROFILE_KEY = 'timich-profile'

/** Испорченная запись: её копию — в отдельный ключ (не перезапишется), чтобы можно было достать вручную */
const BROKEN_PREFIX = 'timich-broken-'

/**
 * Каждая запись читается отдельно: сломанное оформление не мешает загрузить проекты и время.
 * Раньше одна битая запись сбрасывала всё — приложение показывало «Как тебя зовут?»,
 * и первое же сохранение затирало настоящие данные пустыми
 */
async function readKey<T>(key: string): Promise<T | null> {
  let raw: string | null = null
  try {
    raw = (await Preferences.get({ key })).value
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    if (raw) await Preferences.set({ key: BROKEN_PREFIX + key + '-' + Date.now(), value: raw }).catch(() => {})
    return null
  }
}

export async function hydrate() {
  const [d, l, p, profile] = await Promise.all([readKey<Data>(DATA_KEY), readKey<Partial<Look>>(LOOK_KEY), readKey<Partial<Prefs>>(PREFS_KEY), readKey<Profile>(PROFILE_KEY)])
  useStore.setState({
    ...(d ? { projects: d.projects ?? [], tasks: d.tasks ?? [], entries: d.entries ?? [], pomo: d.pomo ?? null, paused: null } : {}),
    ...(l ? { look: { ...DEFAULT_LOOK, ...l } } : {}),
    ...(p ? { prefs: { ...DEFAULT_PREFS, ...p } } : {}),
    // профиль сломан, но проекты есть — это не новый пользователь: заводим профиль-заглушку вместо знакомства
    ...(profile ? { profile } : d?.projects?.length ? { profile: { name: '', avatar: '🙂', created: Date.now() } } : {}),
  })
  useStore.setState({ ready: true })

  let timer: ReturnType<typeof setTimeout> | undefined
  let last = snapshot(useStore.getState())
  useStore.subscribe((s) => {
    const next = snapshot(s)
    if (next.every((v, i) => v === last[i])) return
    last = next
    clearTimeout(timer)
    timer = setTimeout(save, 250)
  })
}

const snapshot = (s: State) => [s.projects, s.tasks, s.entries, s.pomo, s.paused, s.look, s.prefs, s.profile]
const pick = (s: Data): Data => ({ projects: s.projects, tasks: s.tasks, entries: s.entries, pomo: s.pomo, paused: s.paused })

export async function save() {
  const s = useStore.getState()
  if (!s.ready) return
  await Promise.all([
    Preferences.set({ key: DATA_KEY, value: JSON.stringify(pick(s)) }),
    Preferences.set({ key: LOOK_KEY, value: JSON.stringify(s.look) }),
    Preferences.set({ key: PREFS_KEY, value: JSON.stringify(s.prefs) }),
    s.profile ? Preferences.set({ key: PROFILE_KEY, value: JSON.stringify(s.profile) }) : Preferences.remove({ key: PROFILE_KEY }),
  ])
}

/** Полный архив профиля: профиль, проекты, дела, всё время, оформление и настройки */
export const exportData = () => {
  const s = useStore.getState()
  const archive = { app: 'trackich', version: 3, exported: Date.now(), profile: s.profile, projects: s.projects, tasks: s.tasks, entries: s.entries, look: s.look, prefs: s.prefs }
  return JSON.stringify(archive, null, 2)
}

/** Имя файла архива: trackich-маша-2026-11-29.json */
export const archiveName = () => {
  const name = (useStore.getState().profile?.name ?? '').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  return `trackich-${name ? name + '-' : ''}${new Date().toISOString().slice(0, 10)}.json`
}

/** Фото — только встроенная картинка: ссылка на сервер выдала бы, что архив открыли, и тянула бы чужое */
const safePhoto = <T extends { photo?: string }>(x: T): T => (x.photo && !/^data:image\/(jpeg|png|webp|gif);base64,/.test(x.photo) ? { ...x, photo: undefined } : x)

/** Прочитать архив из файла; не архив TRACKICH — ошибка. Фото чистим, отрезки без чисел выбрасываем */
export function parseArchive(text: string): Archive {
  const d = JSON.parse(text)
  if (!d || !Array.isArray(d.projects) || !Array.isArray(d.tasks) || !Array.isArray(d.entries)) throw new Error('not trackich')
  const a = d as Archive
  return {
    ...a,
    projects: a.projects.map(safePhoto),
    tasks: a.tasks.map(safePhoto),
    entries: a.entries.filter((e) => typeof e.start === 'number' && (e.end === null || (typeof e.end === 'number' && e.end >= e.start))),
    profile: a.profile ? safePhoto(a.profile) : a.profile,
  }
}

/** Перед «Восстановить из архива»: текущие данные — в запасной ключ, чтобы ошибочную замену можно было отменить */
export const BEFORE_RESTORE_KEY = 'timich-before-restore'
export async function keepBeforeRestore() {
  await Preferences.set({ key: BEFORE_RESTORE_KEY, value: exportData() })
}

/** Запасная копия с прошлой замены: архив или null */
export async function beforeRestore(): Promise<Archive | null> {
  const v = (await Preferences.get({ key: BEFORE_RESTORE_KEY })).value
  try {
    return v ? parseArchive(v) : null
  } catch {
    return null
  }
}
