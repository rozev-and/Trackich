import { useRef, useState } from 'react'
import { ArrowRight, Check, Upload } from 'lucide-react'
import { useStore, parseArchive, type Archive, type Mode } from '../store'
import { effectiveTheme, PALETTE_NAMES, paletteById, previewBackground, themeAccent } from '../lib/themes'
import { systemDark } from '../theme'

export const AVATARS = ['🐱', '🦊', '🐰', '🐻', '🐼', '🐸', '🌸', '🍓', '☕', '📚', '🎨', '🌙', '⭐', '🔥', '🍀', '🎧']

// для первого знакомства — несколько тем; остальные в настройках
const STARTER = ['nothing', 'sakura', 'violet', 'mint', 'peach', 'midnight', 'sunset', 'claude', 'obsidian']

const MODES: { id: Mode; name: string }[] = [
  { id: 'light', name: 'Светлая' },
  { id: 'dark', name: 'Тёмная' },
  { id: 'system', name: 'Как в системе' },
]

/** Первый запуск: имя и аватар, потом тема. Без пароля и сервера — всё остаётся на телефоне */
export function Onboarding() {
  const { look, setLook, setProfile, importData, projects } = useStore()
  const [step, setStep] = useState<'name' | 'theme'>('name')
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState(AVATARS[0])
  const [error, setError] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const mode = look.mode === 'system' ? (systemDark() ? 'dark' : 'light') : look.mode

  const restore = async (f: File) => {
    let a: Archive
    try {
      a = parseArchive(await f.text())
    } catch {
      setError('Это не архив TRACKICH')
      return
    }
    importData(a)
    // в старых архивах профиля нет — тогда имя спросим, а данные уже на месте
    if (a.profile) return
    setError(null)
    setName('')
  }

  return (
    <div className="view-in mx-auto flex min-h-full max-w-xl flex-col px-4 pb-8 pt-10">
      <div className="font-logo mb-1 text-5xl font-black tracking-tight">
        TRACKICH<span className="text-red">.</span>
      </div>
      <div className="label mb-10 text-ink-muted">Время по проектам и делам</div>

      {step === 'name' ? (
        <>
          <section className="widget mb-3 p-5">
            <div className="text-lg font-semibold">Как тебя зовут?</div>
            <div className="mt-0.5 text-sm text-muted">Имя будет в профиле и в названии архива. Всё хранится только на этом телефоне.</div>
            <input className="field mt-4 text-lg" placeholder="Имя" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus />
            <div className="label mb-2 mt-5 text-muted">Аватар</div>
            <div className="grid grid-cols-8 gap-1.5">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  onClick={() => setAvatar(a)}
                  className={`flex aspect-square items-center justify-center rounded-full text-xl transition-transform ${avatar === a ? 'scale-110 bg-sel' : 'bg-card-2'}`}
                  aria-label={a}
                >
                  {a}
                </button>
              ))}
            </div>
          </section>

          {projects.length > 0 && <div className="mb-3 px-1 text-sm text-ink-muted">Твои проекты и время на месте — осталось только представиться.</div>}

          <button
            disabled={!name.trim()}
            onClick={() => setStep('theme')}
            className="flex items-center justify-center gap-2 rounded-full bg-sel-page py-4 font-semibold text-on-sel-page disabled:opacity-40"
          >
            Дальше <ArrowRight size={18} />
          </button>

          <button onClick={() => file.current?.click()} className="mt-3 flex items-center justify-center gap-2 rounded-full py-3 text-sm text-ink-muted">
            <Upload size={16} /> У меня есть архив — восстановить
          </button>
          {error && <div className="text-center text-sm text-red">{error}</div>}
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void restore(f)
              e.target.value = ''
            }}
          />
        </>
      ) : (
        <>
          <section className="widget mb-3 p-5">
            <div className="text-lg font-semibold">
              Привет, {name.trim()} {avatar}
            </div>
            <div className="mt-0.5 text-sm text-muted">Выбери, как будет выглядеть TRACKICH. Остальные темы и цвета — в настройках.</div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {MODES.map((m) => (
                <button key={m.id} onClick={() => setLook({ mode: m.id })} className={`rounded-full px-4 py-2 text-sm font-medium ${look.mode === m.id ? 'bg-sel text-on-sel' : 'bg-card-2'}`}>
                  {m.name}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {STARTER.map((id) => {
                const p = paletteById(id)
                const t = effectiveTheme(p, mode)
                const m = p[t]
                const active = look.palette === id
                return (
                  <button key={id} onClick={() => setLook({ palette: id })} className="text-left">
                    <div className="relative h-16 overflow-hidden rounded-2xl p-1.5" style={{ ...previewBackground(m), boxShadow: active ? '0 0 0 2px var(--red)' : 'inset 0 0 0 1px var(--line)' }}>
                      <div className="flex h-full flex-col justify-end gap-1 rounded-xl p-1.5" style={{ background: m.card }}>
                        <div className="h-1.5 w-1/2 rounded-full" style={{ background: themeAccent(p, t) }} />
                      </div>
                      {active && (
                        <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red text-on-red">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <div className="mt-1 truncate px-0.5 text-xs">{PALETTE_NAMES[id]}</div>
                  </button>
                )
              })}
            </div>
          </section>

          <button
            onClick={() => setProfile({ name: name.trim(), avatar, created: Date.now() })}
            className="flex items-center justify-center gap-2 rounded-full bg-sel-page py-4 font-semibold text-on-sel-page"
          >
            Начать <ArrowRight size={18} />
          </button>
          <button onClick={() => setStep('name')} className="mt-3 py-3 text-sm text-ink-muted">
            Назад
          </button>
        </>
      )}
    </div>
  )
}
