import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { useStore, exportData } from '../store'

/**
 * Копия на телефоне: архив всех данных в обычной папке Documents/TRACKICH.
 * При удалении приложения Android стирает его данные, а эту папку не трогает — после переустановки
 * «Восстановить из архива» и выбрать файл отсюда. Включено по умолчанию (prefs.autoCopy).
 *
 * Пишем через минуту после изменений и сразу при уходе приложения в фон.
 * После переустановки старый файл «чужой» (его создала прошлая установка) и перезаписать его нельзя —
 * тогда пишем рядом новый файл с датой и дальше обновляем его.
 */

const DIR = 'TRACKICH'
const NAME_KEY = 'trackich-copy-name' // каким файлом пишем (после переустановки — новым)
const STATUS_KEY = 'trackich-copy-status' // { at, ok } — для подписи в настройках
const DELAY = 60_000

export interface CopyStatus {
  at: number
  ok: boolean
  file: string
}

export const copyStatus = (): CopyStatus | null => {
  try {
    return JSON.parse(localStorage.getItem(STATUS_KEY) ?? 'null')
  } catch {
    return null
  }
}

const write = (file: string, data: string) =>
  Filesystem.writeFile({ path: `${DIR}/${file}`, data, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true })

/** Записать копию сейчас; true — получилось */
export async function copyNow(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false
  const s = useStore.getState()
  // пустое (свежая установка) не пишем — не стоит хранить «ничего»
  if (!s.projects.length && !s.entries.length) return false
  // Android 9–10: папка документов — только с разрешения (новые пускают и так, там ответ «granted»)
  try {
    if ((await Filesystem.checkPermissions()).publicStorage !== 'granted') await Filesystem.requestPermissions()
  } catch {
    /* нет — попробуем записать всё равно */
  }
  const data = exportData()
  let file = localStorage.getItem(NAME_KEY) || 'trackich-копия.json'
  let ok = false
  try {
    await write(file, data)
    ok = true
  } catch {
    // файл от прошлой установки — свой, новый, с датой
    file = `trackich-копия-${new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '')}.json`
    try {
      await write(file, data)
      ok = true
    } catch {
      /* папка недоступна — скажем в настройках */
    }
  }
  if (ok) localStorage.setItem(NAME_KEY, file)
  localStorage.setItem(STATUS_KEY, JSON.stringify({ at: Date.now(), ok, file: `Documents/${DIR}/${file}` }))
  return ok
}

export function startAutoCopy() {
  if (!Capacitor.isNativePlatform()) return
  let timer: ReturnType<typeof setTimeout> | null = null
  let dirty = false
  const flush = () => {
    if (timer) clearTimeout(timer)
    timer = null
    if (!dirty || !useStore.getState().prefs.autoCopy) return
    dirty = false
    void copyNow()
  }
  const pick = (s: ReturnType<typeof useStore.getState>) => [s.projects, s.tasks, s.entries, s.profile, s.look, s.prefs]
  let last = pick(useStore.getState())
  useStore.subscribe((s) => {
    const next = pick(s)
    if (next.every((v, i) => v === last[i])) return
    last = next
    dirty = true
    if (timer) clearTimeout(timer)
    timer = setTimeout(flush, DELAY)
  })
  App.addListener('pause', flush)
  // при запуске — если копии сегодня ещё не было
  const st = copyStatus()
  if (useStore.getState().prefs.autoCopy && (!st || !st.ok || new Date(st.at).toDateString() !== new Date().toDateString())) {
    dirty = true
    flush()
  }
}
