import { Capacitor } from '@capacitor/core'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Bell, Check, ChevronDown, ChevronRight, CircleHelp, Coins, Database, Download, FilePlus, Heart, ImagePlus, Moon, Palette, Sheet as TableIcon, Sun, SunMoon, Undo2, Upload } from 'lucide-react'
import { exportCsv } from '../lib/csv'
import { copyNow, copyStatus } from '../lib/autocopy'
import { shareFile } from '../lib/share'
import { useStore, exportData, archiveName, parseArchive, keepBeforeRestore, beforeRestore, type Archive, type Mode, type SettingsSection } from '../store'
import { plural } from '../lib/time'
import { AVATARS } from './Onboarding'
import { Pic, PhotoSheet } from '../components/Photo'
import { ACCENTS, PALETTE_NAMES, RADIUS_PRESETS } from '../lib/themes'
import { BlocksPopup, FontPopup, PopupSheet, RadiusPopup, ShapePopup, SHAPE_NAMES, ThemePopup, ThemeTile } from '../components/Popup'
import { Confirm, Sheet } from '../components/ui'
import { UpdateBanner } from '../components/UpdateBanner'
import { systemDark } from '../theme'
import { DEFAULT_DIGIT_FONT, DIGIT_FONTS, TEXT_FONTS, digitFamily, textFamily } from '../lib/fonts'

/*
 * Настройки как в MUSICH: на первой странице профиль и список разделов, раздел — отдельной страницей.
 * Внутри раздела — карточки-группы, в каждой строки «название слева, значение справа» через тонкую линию.
 * Строка со стрелкой открывает окно выбора; простые выборы применяются сразу
 */

const MODES: { id: Mode; name: string; icon: typeof Sun }[] = [
  { id: 'light', name: 'Светлая', icon: Sun },
  { id: 'dark', name: 'Тёмная', icon: Moon },
  { id: 'system', name: 'Система', icon: SunMoon },
]

// размер интерфейса: 100% — обычный
const SCALES = [1, 1.1, 1.2, 1.3]

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** Название строки — для заголовка окна, которое открывает выбор внутри неё */
const RowTitle = createContext('')

/** Карточка-группа: мелкая подпись капсом сверху, ниже строки */
function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="widget mb-3 px-5 py-1">
      {title && <div className="label pb-1 pt-4 text-muted">{title}</div>}
      {children}
    </section>
  )
}

/** Кружок «?» рядом с названием: по нажатию — окно с пояснением */
function Help({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        className="text-muted transition-colors hover:text-fg"
        aria-label="Что это"
      >
        <CircleHelp size={15} />
      </button>
      {open && (
        <Sheet title={title} onClose={() => setOpen(false)}>
          <div className="text-[15px] leading-relaxed text-muted">{children}</div>
        </Sheet>
      )}
    </>
  )
}

/** Название и подсказка строки */
function RowText({ title, hint, help }: { title: string; hint?: string; help?: ReactNode }) {
  return (
    <>
      <span className="flex items-center gap-1.5 text-[15px]">
        {title}
        {help && <Help title={title}>{help}</Help>}
      </span>
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </>
  )
}

/** Строка настройки: название слева, выбор справа. Не помещается — выбор уходит строкой ниже */
function Row({ title, hint, help, children, full }: { title: string; hint?: string; help?: ReactNode; children: ReactNode; full?: boolean }) {
  return (
    <RowTitle.Provider value={title}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line py-4 last:border-0">
        <div className="min-w-[9rem] flex-1 basis-[9rem]">
          <RowText title={title} hint={hint} help={help} />
        </div>
        <div className={cx('ms-auto flex min-w-0 max-w-full justify-end', full && 'w-full [&>*]:w-full')}>{children}</div>
      </div>
    </RowTitle.Provider>
  )
}

/** Строка, которая открывает окно: справа текущее значение и кружок со стрелкой */
function LinkRow({ title, hint, help, value, icon, danger, onClick }: { title: string; hint?: string; help?: ReactNode; value?: ReactNode; icon?: ReactNode; danger?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex w-full items-center gap-3 border-b border-line py-4 text-left last:border-0">
      {icon && <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card-3', danger && 'text-red')}>{icon}</span>}
      <span className={cx('min-w-0 flex-1', danger && 'text-red')}>
        <RowText title={title} hint={hint} help={help} />
      </span>
      {value !== undefined && <span className="flex min-w-0 shrink-0 items-center gap-2 text-sm text-muted">{value}</span>}
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card-3 text-muted transition-colors group-active:text-fg">
        <ChevronRight size={16} />
      </span>
    </button>
  )
}

/** Выбор из нескольких вариантов: пилюля с текущим значением, по нажатию — список в окне; выбор сразу применяется */
function Choice<T extends string | number>({ value, options, onChange }: { value: T; options: { id: T; name: string; hint?: string }[]; onChange: (v: T) => void }) {
  const title = useContext(RowTitle)
  const [open, setOpen] = useState(false)
  const current = options.find((o) => o.id === value)
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-full bg-card-3 px-4 py-2 text-sm">
        {current?.name ?? '—'}
        <ChevronDown size={14} className="text-muted" />
      </button>
      {open && (
        <Sheet title={title} onClose={() => setOpen(false)}>
          <div className="flex flex-col gap-1">
            {options.map((o) => (
              <button
                key={String(o.id)}
                onClick={() => {
                  onChange(o.id)
                  setOpen(false)
                }}
                className={cx('flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] transition-colors', value === o.id ? 'bg-sel text-on-sel' : 'active:bg-card-2')}
              >
                <span className="min-w-0 flex-1">
                  <span className="block">{o.name}</span>
                  {o.hint && <span className={cx('block text-xs', value === o.id ? 'opacity-80' : 'text-muted')}>{o.hint}</span>}
                </span>
                {value === o.id && <Check size={16} />}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  )
}

/** Переключатель вкл/выкл */
function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cx('relative h-8 w-14 shrink-0 rounded-full transition-colors', on ? 'bg-sel' : 'bg-card-3')}>
      <span className={cx('absolute top-1 h-6 w-6 rounded-full transition-all', on ? 'left-7 bg-on-sel' : 'left-1 bg-muted')} />
    </button>
  )
}

/** Режим: светлая, тёмная, как в системе — плашка выбранного плавно переезжает */
function ModeSwitch({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  const i = Math.max(0, MODES.findIndex((m) => m.id === value))
  return (
    <div className="relative grid grid-cols-3 rounded-full bg-card-3 p-1">
      <span aria-hidden className="absolute inset-y-1 left-1 rounded-full bg-sel transition-transform duration-300 ease-[cubic-bezier(.4,0,.2,1)]" style={{ width: 'calc((100% - 0.5rem) / 3)', transform: `translateX(${i * 100}%)` }} />
      {MODES.map(({ id, name, icon: Icon }) => (
        <button key={id} onClick={() => onChange(id)} className={cx('relative flex items-center justify-center gap-1.5 rounded-full px-2 py-2 text-sm transition-colors duration-300', value === id ? 'text-on-sel' : 'text-muted')}>
          <Icon size={14} />
          {name}
        </button>
      ))}
    </div>
  )
}

/** Кружок текущего цвета — значение строки */
function Swatch({ color }: { color: string }) {
  return <span className="h-5 w-5 rounded-full" style={{ background: color, boxShadow: 'inset 0 0 0 1px var(--line)' }} />
}

/** Акцентный цвет: «как в теме», набор цветов и свой — в окне с «Применить» */
function AccentPopup({ value, onClose, onApply }: { value: string | null; onClose: () => void; onApply: (v: string | null) => void }) {
  const [d, setD] = useState(value)
  return (
    <PopupSheet title="Акцентный цвет" desc="Идущий таймер, кнопки, точка логотипа" onClose={onClose} onApply={() => onApply(d)}>
      <button onClick={() => setD(null)} className={cx('mb-4 flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px]', d === null ? 'bg-sel text-on-sel' : 'bg-card-2')}>
        <span className="flex-1">Как в теме</span>
        {d === null && <Check size={16} />}
      </button>
      <div className="flex flex-wrap items-center gap-3">
        {ACCENTS.map((c) => (
          <button key={c} onClick={() => setD(c)} className="h-10 w-10 rounded-full" style={{ background: c, boxShadow: d === c ? `0 0 0 3px var(--card), 0 0 0 5px ${c}` : 'inset 0 0 0 1px var(--line)' }} aria-label={c} />
        ))}
        <label className="relative h-10 w-10 overflow-hidden rounded-full" style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }} aria-label="Свой цвет">
          <input type="color" className="absolute inset-0 opacity-0" value={d ?? '#d71921'} onChange={(e) => setD(e.target.value)} />
        </label>
      </div>
    </PopupSheet>
  )
}

type Pop = 'text' | 'digits' | 'radius' | 'blocks' | 'theme' | 'accent' | 'avatarUser' | 'avatarProject' | 'avatarTask'

/** Оформление: тема и цвета, шрифты, форма, размер */
function LookSettings() {
  const { look, setLook } = useStore()
  const [pop, setPop] = useState<Pop | null>(null)
  const mode = look.mode === 'system' ? (systemDark() ? 'dark' : 'light') : look.mode
  const close = () => setPop(null)
  const textFont = TEXT_FONTS.find((f) => f.id === (look.textFont ?? 'theme'))?.name ?? 'Как в теме'
  const digitFont = DIGIT_FONTS.find((f) => f.id === (look.digitFont ?? DEFAULT_DIGIT_FONT))?.name ?? 'Doto'
  return (
    <>
      <Group title="Тема и цвета">
        <Row title="Режим" full>
          <ModeSwitch value={look.mode} onChange={(m) => setLook({ mode: m })} />
        </Row>
        <LinkRow
          title="Тема"
          value={
            <>
              <span className="max-w-32 truncate">{PALETTE_NAMES[look.palette] ?? look.palette}</span>
              <ThemeTile id={look.palette} mode={mode} className="h-8 w-11 shrink-0 !rounded-lg !p-1" />
            </>
          }
          onClick={() => setPop('theme')}
        />
        <LinkRow title="Акцентный цвет" hint="Идущий таймер, кнопки, точка логотипа" value={<Swatch color={look.accent ?? 'var(--red)'} />} onClick={() => setPop('accent')} />
        <LinkRow title="Цвет карточек" value={look.blocks === 'accent' ? 'Оттенок акцента' : 'Как в теме'} onClick={() => setPop('blocks')} />
      </Group>

      <Group title="Шрифты">
        <LinkRow title="Шрифт текста" hint="Всё, кроме логотипа" value={<span style={{ fontFamily: textFamily(look.textFont) ?? undefined }}>{textFont}</span>} onClick={() => setPop('text')} />
        <LinkRow
          title="Шрифт цифр"
          hint="Таймеры, суммы и время"
          help="По умолчанию — точечный Doto, как в телефонах Nothing. Им пишутся все цифры: идущий таймер, итоги за день и неделю, суммы заработка."
          value={<span style={{ fontFamily: digitFamily(look.digitFont) ?? undefined }}>{digitFont}</span>}
          onClick={() => setPop('digits')}
        />
      </Group>

      <Group title="Форма">
        <LinkRow title="Аватарка пользователя" value={SHAPE_NAMES[look.avatarUser]} onClick={() => setPop('avatarUser')} />
        <LinkRow title="Аватарки проектов" value={SHAPE_NAMES[look.avatarProject]} onClick={() => setPop('avatarProject')} />
        <LinkRow title="Аватарки дел" value={SHAPE_NAMES[look.avatarTask]} onClick={() => setPop('avatarTask')} />
        <LinkRow title="Углы" value={RADIUS_PRESETS.find((r) => r.value === look.radius)?.name ?? 'Средние'} onClick={() => setPop('radius')} />
      </Group>

      <Group title="Размер">
        <Row title="Размер интерфейса" hint="Текст, кнопки и цифры — всё вместе">
          <Choice value={look.scale} options={SCALES.map((v) => ({ id: v, name: `${Math.round(v * 100)}%` }))} onChange={(v) => setLook({ scale: v })} />
        </Row>
      </Group>

      {pop === 'text' && <FontPopup kind="text" value={look.textFont} onClose={close} onApply={(id) => { setLook({ textFont: id === 'theme' ? null : id }); close() }} />}
      {pop === 'digits' && <FontPopup kind="digits" value={look.digitFont} onClose={close} onApply={(id) => { setLook({ digitFont: id }); close() }} />}
      {pop === 'radius' && <RadiusPopup value={look.radius} onClose={close} onApply={(v) => { setLook({ radius: v }); close() }} />}
      {pop === 'blocks' && <BlocksPopup value={look.blocks} onClose={close} onApply={(v) => { setLook({ blocks: v }); close() }} />}
      {pop === 'theme' && <ThemePopup value={look.palette} mode={mode} onClose={close} onApply={(id) => { setLook({ palette: id }); close() }} />}
      {pop === 'accent' && <AccentPopup value={look.accent} onClose={close} onApply={(v) => { setLook({ accent: v }); close() }} />}
      {pop === 'avatarUser' && <ShapePopup title="Аватарка пользователя" value={look.avatarUser} onClose={close} onApply={(v) => { setLook({ avatarUser: v }); close() }} />}
      {pop === 'avatarProject' && <ShapePopup title="Аватарки проектов" value={look.avatarProject} onClose={close} onApply={(v) => { setLook({ avatarProject: v }); close() }} />}
      {pop === 'avatarTask' && <ShapePopup title="Аватарки дел" value={look.avatarTask} onClose={close} onApply={(v) => { setLook({ avatarTask: v }); close() }} />}
    </>
  )
}

/** Таймер и напоминания: помодоро и два уведомления */
function TimerSettings() {
  const { prefs, setPrefs } = useStore()
  return (
    <>
      <Group title="Помодоро">
        <Row title="Работа" help="Помодоро — работа, потом перерыв. В конце каждой части приходит уведомление со звуком.">
          <Choice value={prefs.pomoWork} options={[15, 25, 45, 50, 60].map((v) => ({ id: v, name: `${v} мин` }))} onChange={(v) => setPrefs({ pomoWork: v })} />
        </Row>
        <Row title="Перерыв">
          <Choice value={prefs.pomoRest} options={[5, 10, 15].map((v) => ({ id: v, name: `${v} мин` }))} onChange={(v) => setPrefs({ pomoRest: v })} />
        </Row>
      </Group>

      <Group title="Напоминания">
        <Row title="Таймер идёт слишком долго" hint="Если таймер забыт включённым">
          <Choice value={prefs.longRunH} options={[0, 1, 2, 3, 4, 6].map((h) => ({ id: h, name: h ? `через ${h} ч` : 'Выкл' }))} onChange={(v) => setPrefs({ longRunH: v })} />
        </Row>
        <Row title="За день ничего не отмечено" hint="Если за день нет ни минуты">
          <Toggle on={prefs.dailyAt !== null} onChange={(on) => setPrefs({ dailyAt: on ? '20:00' : null })} />
        </Row>
        {prefs.dailyAt && (
          <Row title="Во сколько напомнить">
            <input type="time" className="field w-28 py-2 font-dot text-lg font-bold" value={prefs.dailyAt} onChange={(e) => e.target.value && setPrefs({ dailyAt: e.target.value })} />
          </Row>
        )}
      </Group>
    </>
  )
}

/** Валюта: значок у сумм заработка */
function MoneySettings() {
  const { prefs, setPrefs } = useStore()
  return (
    <Group>
      <Row title="Значок у сумм" help="Нужен, только если у проекта указана ставка в час (карандаш в шапке проекта). Тогда рядом со временем видно, сколько заработано.">
        <Choice value={prefs.currency} options={['₽', '$', '€', '₸', 'BYN'].map((c) => ({ id: c, name: c }))} onChange={(v) => setPrefs({ currency: v })} />
      </Row>
    </Group>
  )
}

/** Данные: сколько всего, архив, таблица, восстановление */
/** Копия на телефоне: переключатель и когда сохранялась */
function AutoCopyRow() {
  const { prefs, setPrefs } = useStore()
  const [st, setSt] = useState(copyStatus)
  const when = st && new Date(st.at).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
  const hint = !prefs.autoCopy ? 'Выключено — при удалении приложения всё сотрётся' : !st ? 'Ещё не сохранялась' : st.ok ? `Сохранена ${when}` : 'Не получилось сохранить — выгрузи данные вручную'
  return (
    <Row
      title="Копия на телефоне"
      hint={hint}
      help={<>Приложение само хранит копию всех данных в папке <b>{st?.file ?? 'Documents/TRACKICH'}</b>. При удалении приложения Android стирает его данные, а эту папку — нет. После переустановки: «Восстановить из архива» и выбери файл оттуда.</>}
    >
      <Toggle
        on={prefs.autoCopy}
        onChange={(on) => {
          setPrefs({ autoCopy: on })
          if (on) void copyNow().then(() => setSt(copyStatus()))
        }}
      />
    </Row>
  )
}

function DataSettings() {
  const { projects, tasks, entries, importData, mergeData, go } = useStore()
  const file = useRef<HTMLInputElement>(null)
  // что делать с выбранным файлом: заменить всё или добавить к текущему
  const fileMode = useRef<'replace' | 'merge'>('replace')
  const [pending, setPending] = useState<{ archive: Archive; mode: 'replace' | 'merge' } | null>(null)
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null)
  // копия того, что было до последней замены архивом: можно вернуть
  const [undo, setUndo] = useState<Archive | null>(null)
  const [undoAsk, setUndoAsk] = useState(false)
  useEffect(() => {
    void beforeRestore().then(setUndo)
  }, [])
  const saved = (r: 'ok' | 'cancel' | 'error') => r === 'error' && setMsg({ text: 'Файл не сохранился — попробуй ещё раз' })
  const nProjects = (n: number) => `${n} ${plural(n, 'проект', 'проекта', 'проектов')}`
  const nTasks = (n: number) => `${n} ${plural(n, 'дело', 'дела', 'дел')}`
  const nEntries = (n: number) => `${n} ${plural(n, 'отрезок', 'отрезка', 'отрезков')}`

  const pick = (m: 'replace' | 'merge') => {
    fileMode.current = m
    file.current?.click()
  }
  const readFile = async (f: File) => {
    try {
      setPending({ archive: parseArchive(await f.text()), mode: fileMode.current })
    } catch {
      setMsg({ text: 'Это не архив TRACKICH' })
    }
  }

  return (
    <>
      <Group title="На этом телефоне">
        <div className="flex justify-around py-4 text-center">
          {[
            [projects.length, plural(projects.length, 'проект', 'проекта', 'проектов')],
            [tasks.length, plural(tasks.length, 'дело', 'дела', 'дел')],
            [entries.length, plural(entries.length, 'отрезок', 'отрезка', 'отрезков')],
          ].map(([n, l]) => (
            <div key={l}>
              <div className="font-dot text-3xl font-bold">{n}</div>
              <div className="label mt-1 text-muted">{l}</div>
            </div>
          ))}
        </div>
      </Group>

      <Group title="Сохранить">
        <LinkRow
          icon={<Upload size={18} />}
          title="Выгрузить все данные"
          hint="Архив одним файлом"
          help="Архив — один файл с профилем, проектами, временем, темой и настройками. Из него можно восстановиться на другом телефоне."
          onClick={() => void shareFile(archiveName(), exportData(), 'application/json').then(saved)}
        />
        <LinkRow icon={<TableIcon size={18} />} title="Таблица для Excel" hint="CSV: каждый отрезок времени строкой" onClick={() => void exportCsv().then(saved)} />
        {Capacitor.isNativePlatform() && <AutoCopyRow />}
      </Group>

      <Group title="Загрузить">
        <LinkRow icon={<FilePlus size={18} />} title="Добавить из файла" hint="Текущее останется, одинаковое объединится" onClick={() => pick('merge')} />
        <LinkRow icon={<Download size={18} />} title="Восстановить из архива" hint="Заменит всё, что сейчас есть" danger onClick={() => pick('replace')} />
        {undo && (
          <LinkRow
            icon={<Undo2 size={18} />}
            title="Вернуть как было"
            hint={`До восстановления: ${nProjects(undo.projects.length)}, ${nTasks(undo.tasks.length)}`}
            onClick={() => setUndoAsk(true)}
          />
        )}
      </Group>

      {msg && <div className={cx('mt-1 text-center text-sm', msg.ok ? 'text-green' : 'text-red')}>{msg.text}</div>}

      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void readFile(f)
          e.target.value = ''
        }}
      />

      {pending?.mode === 'replace' && (
        <Confirm
          text={`Заменить всё на архив${pending.archive.profile?.name ? ` «${pending.archive.profile.name}»` : ''}: ${nProjects(pending.archive.projects.length)}, ${nTasks(pending.archive.tasks.length)}? Текущее можно будет вернуть кнопкой «Вернуть как было».`}
          yes="Заменить"
          onNo={() => setPending(null)}
          onYes={() => {
            const a = pending.archive
            setPending(null)
            // сначала копия текущего, потом замена
            void keepBeforeRestore().then(() => {
              importData(a)
              go({ name: 'home' })
            })
          }}
        />
      )}
      {pending?.mode === 'merge' && (
        <Confirm
          text={`Добавить из файла ${nProjects(pending.archive.projects.length)}, ${nTasks(pending.archive.tasks.length)} и ${nEntries(pending.archive.entries.length)} времени? Текущее останется, одинаковые проекты и дела объединятся.`}
          yes="Добавить"
          onNo={() => setPending(null)}
          onYes={() => {
            const n = mergeData(pending.archive)
            setPending(null)
            setMsg({ ok: true, text: `Добавлено: проектов ${n.projects}, дел ${n.tasks}, отрезков ${n.entries}` })
          }}
        />
      )}
      {undoAsk && undo && (
        <Confirm
          text={`Вернуть данные, какие были до восстановления: ${nProjects(undo.projects.length)}, ${nTasks(undo.tasks.length)}? Нынешние пропадут.`}
          yes="Вернуть"
          onNo={() => setUndoAsk(false)}
          onYes={() => {
            setUndoAsk(false)
            importData(undo)
            go({ name: 'home' })
          }}
        />
      )}
    </>
  )
}

const SECTIONS: { id: SettingsSection; title: string; icon: typeof Palette; Body: () => ReactNode }[] = [
  { id: 'look', title: 'Оформление', icon: Palette, Body: LookSettings },
  { id: 'timer', title: 'Таймер и напоминания', icon: Bell, Body: TimerSettings },
  { id: 'money', title: 'Валюта', icon: Coins, Body: MoneySettings },
  { id: 'data', title: 'Данные', icon: Database, Body: DataSettings },
]

/** Профиль: аватар и имя */
function ProfileCard() {
  const { profile, setProfile } = useStore()
  const [pickAvatar, setPickAvatar] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  if (!profile) return null
  return (
    <section className="widget mb-3 p-5">
      <div className="flex items-center gap-4">
        <button onClick={() => setPickAvatar(true)} className="shrink-0" aria-label="Аватар">
          <Pic kind="user" src={profile.photo} fallback={profile.avatar} size={64} />
        </button>
        <div className="min-w-0 flex-1">
          <input className="field py-2 text-lg font-semibold" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} onBlur={() => !profile.name.trim() && setProfile({ ...profile, name: 'Я' })} maxLength={40} aria-label="Имя" />
        </div>
      </div>
      {pickAvatar && (
        <Sheet onClose={() => setPickAvatar(false)} title="Аватар">
          <button
            onClick={() => {
              setPickAvatar(false)
              setPhotoOpen(true)
            }}
            className="mb-5 flex w-full items-center justify-center gap-2 rounded-full bg-sel py-3 font-semibold text-on-sel"
          >
            <ImagePlus size={18} /> Выбрать фото
          </button>
          <div className="label mb-2 text-muted">или эмодзи</div>
          <div className="grid grid-cols-6 gap-2">
            {AVATARS.map((a) => (
              <button
                key={a}
                onClick={() => {
                  setProfile({ ...profile, avatar: a })
                  setPickAvatar(false)
                }}
                className={`flex aspect-square items-center justify-center rounded-full text-2xl ${profile.avatar === a && !profile.photo ? 'bg-sel' : 'bg-card-2'}`}
              >
                {a}
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {photoOpen && <PhotoSheet title="Фото профиля" src={profile.photo} onChange={(photo) => setProfile({ ...profile, photo })} onClose={() => setPhotoOpen(false)} />}
    </section>
  )
}

export function Settings() {
  const { screen, go, look, prefs, projects, entries } = useStore()
  const section = screen.name === 'settings' ? screen.section : undefined
  const current = SECTIONS.find((s) => s.id === section)

  // раздел — отдельной страницей: стрелка «назад» и название, ниже только его настройки
  if (current)
    return (
      <div className="view-in mx-auto max-w-xl px-2 pb-48 pt-4">
        <header className="mb-5 flex items-center gap-3">
          <button onClick={() => go({ name: 'settings' })} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card-3" aria-label="Назад">
            <ArrowLeft size={20} />
          </button>
          <div className="min-w-0">
            <div className="label text-ink-muted">Настройки</div>
            <h1 className="truncate text-xl font-bold">{current.title}</h1>
          </div>
        </header>
        <div key={current.id} className="rise">
          <current.Body />
        </div>
      </div>
    )

  const sub: Record<SettingsSection, string> = {
    look: `${PALETTE_NAMES[look.palette] ?? look.palette} · ${MODES.find((m) => m.id === look.mode)?.name.toLowerCase()} · ${Math.round(look.scale * 100)}%`,
    timer: `Помодоро ${prefs.pomoWork}/${prefs.pomoRest} мин · напоминания ${prefs.longRunH || prefs.dailyAt ? 'вкл' : 'выкл'}`,
    money: `${prefs.currency} — для ставки в час`,
    data: `${projects.length} проектов · ${entries.length} отрезков`,
  }

  return (
    <div className="view-in mx-auto max-w-xl px-2 pb-48 pt-4">
      <header className="mb-5 flex items-center gap-2">
        <h1 className="px-2 text-2xl font-bold">Настройки</h1>
      </header>

      {/* вышла новая версия на GitHub — плашка с «что нового» и ссылкой на скачивание */}
      <UpdateBanner />

      <ProfileCard />

      <nav className="widget flex flex-col p-2">
        {SECTIONS.map(({ id, title, icon: Icon }) => (
          <button key={id} onClick={() => go({ name: 'settings', section: id })} className="flex items-center gap-3.5 rounded-2xl px-3.5 py-3.5 text-left transition-colors active:bg-card-2">
            <Icon size={20} strokeWidth={1.6} className="shrink-0 text-muted" />
            <span className="min-w-0 flex-1">
              <span className="block text-base">{title}</span>
              <span className="block truncate text-xs text-muted">{sub[id]}</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-muted" />
          </button>
        ))}
      </nav>

      <AppFooter />
    </div>
  )
}

// «Поддержать TRACKICH» — адреса страниц доната, как в MUSICH. Пустой адрес — кнопки нет; все пустые — нет и пункта внизу
const SUPPORT: { label: string; url: string }[] = [
  { label: 'Boosty', url: 'https://boosty.to/andropov_ai' },
  { label: 'CloudTips', url: '' },
].filter((l) => l.url && false) // в этой версии доната нет

/** «TRACKICH 0.1.0 · Поддержать» — одной строкой внизу настроек; «Поддержать» — шторка со ссылками на донат */
function AppFooter() {
  const [support, setSupport] = useState(false)
  return (
    <>
      <div className="label mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-ink-muted">
        <span>TRACKICH {__APP_VERSION__} · pugov</span>
        {SUPPORT.length > 0 && (
          <>
            <span>·</span>
            <button onClick={() => setSupport(true)} className="underline-offset-4 hover:text-ink hover:underline">
              Поддержать
            </button>
          </>
        )}
      </div>
      {support && (
        <Sheet title="Поддержать TRACKICH" onClose={() => setSupport(false)}>
          <p className="mb-5 text-sm text-fg/85">TRACKICH бесплатный, его делает один человек. Если он тебе нравится — закинь на чай: это оплачивает время на разработку.</p>
          <div className="flex flex-col gap-2">
            {SUPPORT.map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-full bg-card-3 py-3 text-sm font-medium transition-colors hover:bg-sel hover:text-on-sel"
              >
                <Heart size={15} /> {l.label}
              </a>
            ))}
          </div>
        </Sheet>
      )}
    </>
  )
}
