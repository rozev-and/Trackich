import { useState, type CSSProperties, type ReactNode } from 'react'
import { Sheet, SheetActions } from './ui'
import { DIGIT_FONTS, DEFAULT_DIGIT_FONT, TEXT_FONTS, digitFamily, textFamily } from '../lib/fonts'
import { AVATAR_RADIUS } from './Photo'
import type { AvatarShape } from '../store'
import { GROUP_NAMES, PALETTE_GROUPS, PALETTE_NAMES, RADIUS_PRESETS, effectiveTheme, paletteById, previewBackground, themeAccent } from '../lib/themes'

/** Плитка темы: фон страницы, карточка и акцент выбранного режима */
export function ThemeTile({ id, mode, active = false, className = '' }: { id: string; mode: 'light' | 'dark'; active?: boolean; className?: string }) {
  const p = paletteById(id)
  const t = effectiveTheme(p, mode)
  const m = p[t]
  return (
    <div className={`relative overflow-hidden rounded-2xl p-2 ${className}`} style={{ ...previewBackground(m), boxShadow: active ? '0 0 0 2px var(--red)' : 'inset 0 0 0 1px var(--line)' }}>
      <div className="flex h-full flex-col justify-end gap-1 rounded-xl p-1.5" style={{ background: m.card, boxShadow: `inset 0 0 0 1px ${m.border}` }}>
        <div className="h-1.5 w-2/3 rounded-full" style={{ background: m.fg ?? (t === 'dark' ? '#f4f4f4' : '#0a0a0a'), opacity: 0.8 }} />
        <div className="h-1.5 w-1/3 rounded-full" style={{ background: themeAccent(p, t) }} />
      </div>
      {active && <span className="absolute right-1.5 top-1.5 h-3 w-3 rounded-full bg-red" />}
    </div>
  )
}

/**
 * Попап как в MUSICH: стрелка «назад» и заголовок с описанием, сверху превью, внизу «Отмена» и «Применить».
 * Изменения до «Применить» живут только в попапе
 */
export function PopupSheet({ title, desc, preview, onClose, onApply, children }: { title: string; desc?: string; preview?: ReactNode; onClose: () => void; onApply: () => void; children: ReactNode }) {
  return (
    <Sheet
      onClose={onClose}
      onBack={onClose}
      title={
        <div>
          <div>{title}</div>
          {desc && <div className="mt-0.5 text-sm font-normal text-muted">{desc}</div>}
        </div>
      }
      footer={<SheetActions onCancel={onClose} onApply={onApply} />}
    >
      {preview && <div className="mb-5">{preview}</div>}
      {children}
    </Sheet>
  )
}

/** Карточка-превью: то, как выглядит интерфейс с выбранным значением */
function PreviewCard({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="widget p-4" style={style}>
      {children}
    </div>
  )
}

/** Шрифт текста или цифр: превью и сетка плиток, каждая написана своим шрифтом */
export function FontPopup({ kind, value, onClose, onApply }: { kind: 'text' | 'digits'; value: string | null; onClose: () => void; onApply: (id: string) => void }) {
  const items = kind === 'text' ? TEXT_FONTS : DIGIT_FONTS
  const start = kind === 'text' ? value ?? 'theme' : value ?? DEFAULT_DIGIT_FONT
  const [d, setD] = useState(start)
  const textFam = kind === 'text' ? textFamily(d === 'theme' ? null : d) : undefined
  const digitFam = kind === 'digits' ? digitFamily(d) : undefined
  return (
    <PopupSheet
      title={kind === 'text' ? 'Шрифт текста' : 'Шрифт цифр'}
      desc={kind === 'text' ? 'Всё в приложении, кроме логотипа' : 'Таймеры, суммы и время. По умолчанию — точечный Doto'}
      onClose={onClose}
      onApply={() => onApply(d)}
      preview={
        <PreviewCard>
          <div className="font-logo text-lg font-black tracking-tight">
            TRACKICH<span className="text-red">.</span>
          </div>
          <div className="mt-3 text-lg font-semibold" style={{ fontFamily: textFam ?? undefined }}>
            Название дела
          </div>
          <div className="mt-1 flex items-baseline gap-3 text-muted">
            <span className="text-3xl font-bold tabular-nums text-fg" style={{ fontFamily: digitFam ?? '"Doto"' }}>
              12:34
            </span>
            <span className="text-sm">проект</span>
          </div>
        </PreviewCard>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {items.map((f) => {
          const on = d === f.id
          return (
            <button key={f.id} onClick={() => setD(f.id)} className={`rounded-2xl p-4 text-left transition-colors ${on ? 'bg-sel text-on-sel' : 'bg-card-2'}`}>
              <div className="text-lg" style={{ fontFamily: f.family ?? undefined, fontWeight: kind === 'digits' ? 700 : undefined }}>
                {kind === 'digits' ? '12:34' : 'Aa Bb 12'}
              </div>
              <div className={`mt-2 text-sm ${on ? 'opacity-80' : 'text-muted'}`}>{f.name}</div>
            </button>
          )
        })}
      </div>
    </PopupSheet>
  )
}

/** Углы: превью, плитки-пресеты и ползунок в процентах */
export function RadiusPopup({ value, onClose, onApply }: { value: number; onClose: () => void; onApply: (v: number) => void }) {
  const [d, setD] = useState(value)
  return (
    <PopupSheet
      title="Скругление углов"
      desc="Насколько скруглены углы"
      onClose={onClose}
      onApply={() => onApply(d)}
      preview={
        <PreviewCard style={{ ['--rk' as string]: String(d) } as CSSProperties}>
          <div className="widget solid flex items-center justify-between gap-3 p-3">
            <span className="font-semibold">Название дела</span>
            <span className="rounded-full bg-sel px-4 py-1.5 text-sm font-medium text-on-sel">Кнопка</span>
          </div>
        </PreviewCard>
      }
    >
      <div className="mb-5 flex items-center gap-2">
        {RADIUS_PRESETS.map((r) => {
          const on = Math.abs(d - r.value) < 0.01
          return (
            <button key={r.id} onClick={() => setD(r.value)} aria-label={r.name} className={`flex h-12 flex-1 items-center justify-center rounded-2xl transition-colors ${on ? 'bg-sel' : 'bg-card-2'}`}>
              <span className={`block h-6 w-6 border-l-2 border-t-2 ${on ? 'border-on-sel' : 'border-fg'}`} style={{ borderTopLeftRadius: 16 * r.value + 2 }} />
            </button>
          )
        })}
      </div>
      <div className="flex items-center gap-3">
        <input type="range" min={0} max={2} step={0.05} value={d} onChange={(e) => setD(Number(e.target.value))} className="flex-1 accent-[var(--red)]" aria-label="Скругление" />
        <span className="w-14 text-right font-mono text-sm text-muted">{Math.round(d * 100)}%</span>
      </div>
    </PopupSheet>
  )
}

/** Цвет карточек: обычный или оттенок акцента */
export function BlocksPopup({ value, onClose, onApply }: { value: string | null; onClose: () => void; onApply: (v: string | null) => void }) {
  const [d, setD] = useState<string | null>(value)
  const tint = d === 'accent' ? { background: 'color-mix(in srgb, var(--red) 16%, var(--card))' } : undefined
  const opts = [
    { id: null, name: 'Как в теме' },
    { id: 'accent', name: 'Оттенок акцента' },
  ]
  return (
    <PopupSheet
      title="Цвет карточек"
      desc="Виджеты, сайдбар и плеер; текст на них подстроится сам"
      onClose={onClose}
      onApply={() => onApply(d)}
      preview={
        <PreviewCard>
          <div className="widget solid p-4" style={tint}>
            <div className="font-semibold">Название дела</div>
            <div className="mt-1 text-sm text-muted">Проект · 12 мин</div>
          </div>
        </PreviewCard>
      }
    >
      <div className="flex flex-col gap-2">
        {opts.map((o) => (
          <button key={o.name} onClick={() => setD(o.id)} className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-left ${d === o.id ? 'bg-sel text-on-sel' : 'bg-card-2'}`}>
            <span className="font-medium">{o.name}</span>
            <span className={`h-5 w-5 rounded-full border-2 ${d === o.id ? 'border-on-sel bg-on-sel' : 'border-muted'}`} />
          </button>
        ))}
      </div>
    </PopupSheet>
  )
}

/** Тема: превью выбранной темы и сетка по группам */
export function ThemePopup({ value, mode, onClose, onApply }: { value: string; mode: 'light' | 'dark'; onClose: () => void; onApply: (id: string) => void }) {
  const [d, setD] = useState(value)
  return (
    <PopupSheet
      title="Тема"
      desc="Фон страницы и цвет виджетов"
      onClose={onClose}
      onApply={() => onApply(d)}
      preview={
        <PreviewCard>
          <ThemeTile id={d} mode={mode} className="h-28 w-full" />
          <div className="mt-2 truncate font-semibold">{PALETTE_NAMES[d] ?? d}</div>
        </PreviewCard>
      }
    >
      {PALETTE_GROUPS.map((g) => (
        <div key={g.id} className="mb-5 last:mb-0">
          <div className="label mb-2 text-muted">{GROUP_NAMES[g.id]}</div>
          <div className="grid grid-cols-3 gap-2">
            {g.ids.map((id) => (
              <button key={id} onClick={() => setD(id)} className="text-left">
                <ThemeTile id={id} mode={mode} active={d === id} className="h-20" />
                <div className="mt-1 truncate px-0.5 text-xs">{PALETTE_NAMES[id] ?? id}</div>
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="mt-4 text-xs text-muted">Темы «Сервисы» — только цвета в духе этих сервисов. TRACKICH с ними не связан; названия принадлежат их владельцам.</div>
    </PopupSheet>
  )
}

/** Попап сортировки: список вариантов, выбор применяется по «Применить» */
export function SortPopup({ title, desc, options, value, onClose, onApply }: { title: string; desc: string; options: { id: string; name: string }[]; value: string; onClose: () => void; onApply: (id: string) => void }) {
  const [d, setD] = useState(value)
  return (
    <PopupSheet title={title} desc={desc} onClose={onClose} onApply={() => onApply(d)}>
      <div className="flex flex-col gap-2">
        {options.map((o) => (
          <button key={o.id} onClick={() => setD(o.id)} className={`flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-left ${d === o.id ? 'bg-sel text-on-sel' : 'bg-card-2'}`}>
            <span className="font-medium">{o.name}</span>
            <span className={`h-5 w-5 shrink-0 rounded-full border-2 ${d === o.id ? 'border-on-sel bg-on-sel' : 'border-muted'}`} />
          </button>
        ))}
      </div>
    </PopupSheet>
  )
}

export const SHAPE_NAMES: Record<AvatarShape, string> = { circle: 'Круг', squircle: 'Скруглённый', soft: 'Мягкий', square: 'Квадрат' }

/** Форма аватарки: превью и плитки с каждой формой */
export function ShapePopup({ title, value, onClose, onApply }: { title: string; value: AvatarShape; onClose: () => void; onApply: (v: AvatarShape) => void }) {
  const [d, setD] = useState(value)
  const shapes = Object.keys(SHAPE_NAMES) as AvatarShape[]
  return (
    <PopupSheet
      title={title}
      desc="Как будет выглядеть аватарка"
      onClose={onClose}
      onApply={() => onApply(d)}
      preview={
        <PreviewCard>
          <div className="flex justify-center">
            <span className="flex h-24 w-24 items-center justify-center text-3xl font-bold text-white" style={{ borderRadius: AVATAR_RADIUS[d], background: 'var(--red)' }}>
              А
            </span>
          </div>
        </PreviewCard>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {shapes.map((k) => {
          const on = d === k
          return (
            <button key={k} onClick={() => setD(k)} className={`flex flex-col items-center gap-3 rounded-2xl p-4 transition-colors ${on ? 'bg-sel text-on-sel' : 'bg-card-2'}`}>
              <span className="flex h-14 w-14 items-center justify-center text-xl font-bold text-white" style={{ borderRadius: AVATAR_RADIUS[k], background: 'var(--red)' }}>
                А
              </span>
              <span className="text-sm">{SHAPE_NAMES[k]}</span>
            </button>
          )
        })}
      </div>
    </PopupSheet>
  )
}
