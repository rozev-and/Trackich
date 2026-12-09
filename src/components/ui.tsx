import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, Pause, Play, X } from 'lucide-react'
import { useStore, running } from '../store'
import { PERIODS, split } from '../lib/time'

/** «Сейчас» — тикает раз в секунду, пока идёт таймер (иначе раз в минуту: смена суток для «Сегодня») */
export function useNow() {
  const isRunning = useStore((s) => running(s) !== null || s.pomo !== null)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), isRunning ? 1000 : 60000)
    // вернулись в приложение — сразу обновить, не дожидаясь тика
    const vis = () => document.visibilityState === 'visible' && setNow(Date.now())
    document.addEventListener('visibilitychange', vis)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [isRunning])
  return now
}

/** Время крупно: цифры точечным шрифтом, «ч / мин / с» — мелкими подписями */
export function Dur({ ms, size = 'md', seconds = false }: { ms: number; size?: 'sm' | 'md' | 'lg' | 'xl'; seconds?: boolean }) {
  const { h, m, s } = split(ms)
  const num = { sm: 'text-xl', md: 'text-3xl', lg: 'text-5xl', xl: 'text-6xl' }[size]
  const unit = size === 'sm' ? 'text-[0.625rem]' : 'text-[0.6875rem]'
  const part = (v: number, u: string, padTo = 2) => (
    <span className="inline-flex items-baseline gap-0.5">
      <span className={`font-dot font-bold tabular-nums leading-none ${num}`}>{String(v).padStart(padTo, '0')}</span>
      <span className={`label opacity-60 ${unit}`}>{u}</span>
    </span>
  )
  return (
    <span className="inline-flex items-baseline gap-2">
      {h > 0 && part(h, 'ч', 1)}
      {part(m, 'мин', h > 0 ? 2 : 1)}
      {(seconds || (h === 0 && m === 0)) && part(s, 'с')}
    </span>
  )
}

/** Переключатель периода */
export function PeriodTabs() {
  const period = useStore((s) => s.period)
  const setPeriod = useStore((s) => s.setPeriod)
  return (
    <div className="flex gap-1">
      {PERIODS.map((p) => (
        <button
          key={p.id}
          onClick={() => setPeriod(p.id)}
          className={`label rounded-full px-3 py-2 transition-colors ${period === p.id ? 'bg-sel-page text-on-sel-page' : 'text-ink-muted'}`}
        >
          {p.name}
        </button>
      ))}
    </div>
  )
}

/** Круглая кнопка таймера: ▶ — запустить, ❚❚ — остановить */
export function PlayButton({ on, onClick, big = false }: { on: boolean; onClick: () => void; big?: boolean }) {
  const size = big ? 'h-20 w-20' : 'h-11 w-11'
  const icon = big ? 30 : 18
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        navigator.vibrate?.(15)
        onClick()
      }}
      aria-label={on ? 'Остановить' : 'Запустить'}
      className={`${size} flex shrink-0 items-center justify-center rounded-full transition-colors ${on ? 'pulse-ring bg-red text-on-red' : 'bg-card-3 text-fg'}`}
    >
      <span key={String(on)} className="pop flex">
        {on ? <Pause size={icon} fill="currentColor" strokeWidth={0} /> : <Play size={icon} fill="currentColor" strokeWidth={0} className="translate-x-[1px]" />}
      </span>
    </button>
  )
}

// открытые шторки по порядку: системная кнопка «назад» Android закрывает верхнюю (как «Отмена»)
const sheetStack: (() => void)[] = []

/** Закрыть верхнюю открытую шторку; false — шторок нет */
export function closeTopSheet() {
  const top = sheetStack[sheetStack.length - 1]
  if (!top) return false
  top()
  return true
}

/**
 * Шторка снизу поверх экрана.
 * footer — кнопки внизу, всегда видны (Отмена / Применить); с ними крестик в заголовке не нужен.
 * onBack — стрелка «назад» слева от заголовка (вложенная шторка)
 */
export function Sheet({ onClose, onBack, title, footer, headerActions, children }: { onClose: () => void; onBack?: () => void; title?: ReactNode; footer?: ReactNode; headerActions?: ReactNode; children: ReactNode }) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const close = () => closeRef.current()
    sheetStack.push(close)
    return () => {
      const i = sheetStack.lastIndexOf(close)
      if (i >= 0) sheetStack.splice(i, 1)
    }
  }, [])

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <div className="fade-in absolute inset-0 bg-black/55" onClick={onClose} />
      <div className="widget solid sheet-up relative flex max-h-[88vh] w-full max-w-xl flex-col" style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-3" style={{ paddingBottom: footer ? 16 : 'calc(var(--safe-bottom) + 20px)' }}>
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-card-3" />
          {title !== undefined && (
            <div className="mb-4 flex items-center gap-2">
              {onBack && (
                <button onClick={onBack} className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card-2" aria-label="Назад">
                  <ArrowLeft size={18} />
                </button>
              )}
              <div className="min-w-0 flex-1 text-lg font-semibold">{title}</div>
              {headerActions}
              {!footer && (
                <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-muted" aria-label="Закрыть">
                  <X size={18} />
                </button>
              )}
            </div>
          )}
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-line px-5 pt-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 14px)' }}>
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

/** Низ шторки: «Отмена» и «Применить» (или одна кнопка, если отменять нечего) */
export function SheetActions({ onCancel, onApply, apply = 'Применить' }: { onCancel?: () => void; onApply: () => void; apply?: string }) {
  return (
    <div className="flex gap-2">
      {onCancel && (
        <button onClick={onCancel} className="flex-1 rounded-full bg-card-2 py-3 font-medium">
          Отмена
        </button>
      )}
      <button onClick={onApply} className="flex-1 rounded-full bg-sel py-3 font-semibold text-on-sel">
        {apply}
      </button>
    </div>
  )
}

/** Подтверждение опасного действия — внутри шторки */
export function Confirm({ text, yes, onYes, onNo }: { text: string; yes: string; onYes: () => void; onNo: () => void }) {
  return (
    <Sheet onClose={onNo} title={text}>
      <div className="flex gap-2">
        <button onClick={onNo} className="flex-1 rounded-full bg-card-2 py-3 font-medium">
          Отмена
        </button>
        <button onClick={onYes} className="flex-1 rounded-full bg-red py-3 font-medium text-on-red">
          {yes}
        </button>
      </div>
    </Sheet>
  )
}

/** Выбор цвета проекта */
export function ColorPicker({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {colors.map((c) => (
        <button
          key={c}
          onClick={() => onChange(c)}
          className="h-9 w-9 rounded-full transition-transform"
          style={{ background: c, boxShadow: value === c ? `0 0 0 3px var(--card), 0 0 0 5px ${c}` : undefined, transform: value === c ? 'scale(.9)' : undefined }}
          aria-label={c}
        />
      ))}
    </div>
  )
}

/** Часы и минуты двумя полями */
export function HmInput({ h, m, onH, onM, autoFocus }: { h: string; m: string; onH: (v: string) => void; onM: (v: string) => void; autoFocus?: boolean }) {
  const clean = (v: string) => v.replace(/\D/g, '').slice(0, 4)
  return (
    <div className="flex items-center gap-2">
      <label className="flex flex-1 items-center gap-2">
        <input className="field font-dot text-2xl font-bold" inputMode="numeric" placeholder="0" value={h} onChange={(e) => onH(clean(e.target.value))} autoFocus={autoFocus} />
        <span className="label text-muted">ч</span>
      </label>
      <label className="flex flex-1 items-center gap-2">
        <input className="field font-dot text-2xl font-bold" inputMode="numeric" placeholder="0" value={m} onChange={(e) => onM(clean(e.target.value))} />
        <span className="label text-muted">мин</span>
      </label>
    </div>
  )
}

/** Слайдер-переключатель: ползунок встаёт под выбранный пункт */
export function Slider<T extends string>({ items, value, onChange }: { items: { id: T; name: string }[]; value: T; onChange: (v: T) => void }) {
  const i = Math.max(0, items.findIndex((x) => x.id === value))
  const n = items.length
  return (
    <div className="relative rounded-full bg-card-2 p-1">
      <div className="absolute bottom-1 top-1 rounded-full bg-sel transition-transform duration-300 ease-out" style={{ left: '0.25rem', width: `calc((100% - 0.5rem) / ${n})`, transform: `translateX(${i * 100}%)` }} />
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {items.map((it) => (
          <button key={it.id} onClick={() => onChange(it.id)} className={`truncate px-1 py-2.5 text-sm font-medium outline-none transition-colors ${value === it.id ? 'text-on-sel' : 'text-muted'}`}>
            {it.name}
          </button>
        ))}
      </div>
    </div>
  )
}
