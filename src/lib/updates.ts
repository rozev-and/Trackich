// Новые версии TRACKICH — как в MUSICH.
//
// При открытии приложения (не чаще раза в полчаса) спрашиваем GitHub, какой последний релиз в официальном репозитории. Уходит только запрос
// «какая версия последняя» — о человеке и его данных ничего. Новее нашей (__APP_VERSION__ из package.json) —
// в настройках плашка «Вышло обновление», а на телефон — одно уведомление на каждую новую версию.
//
// Как выпустить обновление: поднять version в package.json, собрать APK, на GitHub создать релиз
// с тегом v0.2.0 (та же версия), в описании — что нового, файлом — APK.
//
// Сборка смотрит только на релизы со своей приставкой тега (VITE_RELEASE_TAG, по умолчанию «v»): берём список
// релизов и выбираем первый подходящий, а не просто «последний» — иначе чужой релиз в том же репозитории
// предлагался бы всем как обновление.

const REPO = 'rozev-and/Trackich'
const CACHE_KEY = 'trackich-upd-latest' // { at, v, url, notes } — чтобы не спрашивать GitHub при каждом переключении на приложение
const FRESH = 30 * 60_000 // ответ GitHub годен полчаса
const TAG = import.meta.env.VITE_RELEASE_TAG || 'v' // приставка тега: v0.2.0
// v0.2.0, v0.2 — да; v-что-то, vbeta — нет
const ours = (tag: string) => tag.startsWith(TAG) && /^\d+(\.\d+){0,2}$/.test(tag.slice(TAG.length))

export interface Release {
  v: string // версия без «v»: 0.2.0
  url: string // страница релиза на GitHub
  notes: string // описание релиза (Markdown) — «что нового»
}

/** a новее b? Версии вида 0.2.1 (буква v в начале не мешает) */
export function newer(a: string, b: string) {
  const pa = a.replace(/^v/, '').split('.').map(Number)
  const pb = b.replace(/^v/, '').split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0)
  return false
}

/** Последний релиз на GitHub — из запомненного, если спрашивали меньше получаса назад */
async function latestRelease(): Promise<Release | null> {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as (Release & { at: number }) | null
    if (c && Date.now() - c.at < FRESH) return c.v ? c : null
  } catch {
    /* испорченная запись — спросим заново */
  }
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=30`, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) })
    if (!r.ok && r.status !== 404) throw new Error(String(r.status))
    const list = r.ok ? ((await r.json()) as { tag_name?: string; html_url?: string; body?: string | null; draft?: boolean; prerelease?: boolean }[]) : []
    // GitHub отдаёт новые первыми; черновики и пробные пропускаем
    const j = list.find((x) => !x.draft && !x.prerelease && ours(x.tag_name ?? ''))
    // своих релизов ещё нет: это ответ, а не ошибка, запоминаем
    if (!j) {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), v: '', url: '', notes: '' }))
      return null
    }
    const out: Release = { v: (j.tag_name ?? '').slice(TAG.length), url: j.html_url ?? `https://github.com/${REPO}/releases`, notes: (j.body ?? '').trim() }
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...out, at: Date.now() }))
    return out.v ? out : null
  } catch {
    // нет сети или GitHub не ответил — спросим при следующем открытии через полчаса
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), v: '', url: '', notes: '' }))
    return null
  }
}

/** Есть ли версия новее установленной */
export async function appUpdate(): Promise<Release | null> {
  const r = await latestRelease()
  return r && newer(r.v, __APP_VERSION__) ? r : null
}
