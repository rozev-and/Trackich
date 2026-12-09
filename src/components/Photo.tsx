import { useEffect, useRef, useState } from 'react'
import { Crop, ImagePlus, RotateCw, Trash2, ZoomIn, ZoomOut } from 'lucide-react'
import { ColorPicker, Sheet } from './ui'
import { PROJECT_COLORS, useStore, type AvatarShape } from '../store'
import { IconPicker, flagByKey, iconByKey } from './Icons'

const OUT = 384 // сторона сохранённой картинки: хватает и для иконки, и чтобы потом поправить обрезку
const VIEW = 272 // сторона окна обрезки на экране

/**
 * Круглая иконка: своё фото, значок из набора или заглушка — эмодзи (профиль) или первая буква на цвете (проект)
 */
/** Скругление по форме аватарки */
export const AVATAR_RADIUS: Record<AvatarShape, string> = { circle: '50%', squircle: '28%', soft: '14%', square: '0' }

export function Pic({ src, icon, iconColor, fallback, color, size = 48, className = '', kind = 'project' }: { src?: string; icon?: string; iconColor?: string; fallback: string; color?: string; size?: number; className?: string; kind?: 'user' | 'project' | 'task' }) {
  const shape = useStore((s) => (kind === 'user' ? s.look.avatarUser : kind === 'task' ? s.look.avatarTask : s.look.avatarProject))
  const radius = AVATAR_RADIUS[shape ?? 'circle']
  const letter = /\p{Extended_Pictographic}/u.test(fallback) ? fallback : (fallback.trim()[0] ?? '?').toUpperCase()
  const Icon = !src ? iconByKey(icon) : null
  // флаг страны (иконка «flag:IT») — квадратная картинка флага на всю аватарку, по её форме
  const flag = !src ? flagByKey(icon) : null
  if (flag)
    return (
      <span className={`inline-flex shrink-0 overflow-hidden bg-card-3 ${className}`} style={{ width: size, height: size, borderRadius: radius }}>
        <img src={flag.square} alt="" className="h-full w-full object-cover" draggable={false} />
      </span>
    )
  if (Icon)
    return (
      <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-card-3 ${className}`} style={{ width: size, height: size, borderRadius: radius }}>
        <Icon size={size * 0.5} strokeWidth={2} style={{ color: iconColor ?? color }} />
      </span>
    )
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-card-3 font-bold leading-none ${className}`}
      style={{ width: size, height: size, borderRadius: radius, fontSize: size * (letter === fallback && fallback.length > 1 ? 0.55 : 0.45), background: src ? undefined : color, color: color ? '#fff' : undefined }}
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" draggable={false} /> : letter}
    </span>
  )
}

/** Шторка фото: выбрать новое, поправить обрезку текущего, убрать */
export function PhotoSheet({
  title,
  src,
  onChange,
  onClose,
  icon,
  iconColor,
  color,
  onIcon,
  onColor,
}: {
  title: string
  src?: string
  onChange: (src: string | undefined) => void
  onClose: () => void
  /** значок вместо фото: если передан onIcon, в шторке есть выбор иконки и её цвета */
  icon?: string
  iconColor?: string
  color?: string
  onIcon?: (icon: string | undefined, iconColor?: string) => void
  /** цвет проекта: одна строка выбора, он же цвет иконки */
  onColor?: (c: string) => void
}) {
  const file = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState<string | null>(null) // что сейчас обрезаем (data-URL или blob-URL)

  const pick = (f: File) => setEditing(URL.createObjectURL(f))

  if (editing)
    return (
      <Cropper
        src={editing}
        onCancel={() => setEditing(null)}
        onDone={(out) => {
          if (editing.startsWith('blob:')) URL.revokeObjectURL(editing)
          onChange(out)
          onClose()
        }}
      />
    )

  return (
    <Sheet onClose={onClose} title={title}>
      <div className="flex flex-col gap-2">
        <button onClick={() => file.current?.click()} className="flex items-center justify-center gap-2 rounded-full bg-sel py-3 font-semibold text-on-sel">
          <ImagePlus size={18} /> {src ? 'Другое фото' : 'Выбрать фото'}
        </button>
        {src && (
          <>
            <button onClick={() => setEditing(src)} className="flex items-center justify-center gap-2 rounded-full bg-card-2 py-3 font-medium">
              <Crop size={18} /> Поправить обрезку
            </button>
            <button
              onClick={() => {
                onChange(undefined)
                onClose()
              }}
              className="flex items-center justify-center gap-2 rounded-full bg-card-2 py-3 font-medium text-red"
            >
              <Trash2 size={18} /> Убрать фото
            </button>
          </>
        )}
      </div>
      {onColor && (
        <>
          <div className="label mb-2 mt-5 text-muted">Цвет</div>
          <ColorPicker colors={PROJECT_COLORS} value={color ?? PROJECT_COLORS[0]} onChange={onColor} />
        </>
      )}
      {onIcon && (
        <>
          <div className="label mb-2 mt-5 text-muted">Или иконка</div>
          <IconPicker icon={icon} iconColor={iconColor} color={color ?? '#8a8a8a'} onChange={(k, c) => onIcon(k, c)} />
          {icon && (
            <button type="button" onClick={() => onIcon(undefined, undefined)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-card-2 py-3 font-medium text-red">
              <Trash2 size={18} /> Убрать иконку
            </button>
          )}
        </>
      )}
      <input
        ref={file}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) pick(f)
          e.target.value = ''
        }}
      />
    </Sheet>
  )
}

/**
 * Обрезка в круг: тащить пальцем, щипок или ползунок — приблизить, кнопка — повернуть на 90°.
 * Результат — квадрат 384×384 JPEG (круг рисует уже сама иконка)
 */
function Cropper({ src, onCancel, onDone }: { src: string; onCancel: () => void; onDone: (dataUrl: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1) // 1 — картинка ровно закрывает круг
  const [rot, setRot] = useState(0)
  const [off, setOff] = useState({ x: 0, y: 0 }) // сдвиг центра картинки, в точках окна
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ dist: number; zoom: number } | null>(null)

  useEffect(() => {
    const i = new Image()
    i.onload = () => setImg(i)
    i.onerror = () => setFailed(true)
    i.src = src
  }, [src])

  // размер картинки в окне с учётом поворота и приближения
  const dims = (i: HTMLImageElement, z: number, r: number) => {
    const [w, h] = r % 180 ? [i.height, i.width] : [i.width, i.height]
    const cover = VIEW / Math.min(w, h)
    return { w: w * cover * z, h: h * cover * z, cover: cover * z }
  }
  // картинка всегда закрывает круг целиком — дальше края не утащить
  const clamp = (o: { x: number; y: number }, z = zoom, r = rot) => {
    if (!img) return o
    const d = dims(img, z, r)
    const mx = Math.max(0, (d.w - VIEW) / 2)
    const my = Math.max(0, (d.h - VIEW) / 2)
    return { x: Math.max(-mx, Math.min(mx, o.x)), y: Math.max(-my, Math.min(my, o.y)) }
  }

  const draw = (ctx: CanvasRenderingContext2D, size: number) => {
    if (!img) return
    const k = size / VIEW
    const d = dims(img, zoom, rot)
    ctx.clearRect(0, 0, size, size)
    ctx.save()
    ctx.translate(size / 2 + off.x * k, size / 2 + off.y * k)
    ctx.rotate((rot * Math.PI) / 180)
    ctx.scale(d.cover * k, d.cover * k)
    ctx.drawImage(img, -img.width / 2, -img.height / 2)
    ctx.restore()
  }

  useEffect(() => {
    const c = canvas.current
    if (!c || !img) return
    const dpr = window.devicePixelRatio || 1
    c.width = VIEW * dpr
    c.height = VIEW * dpr
    const ctx = c.getContext('2d')
    if (ctx) draw(ctx, VIEW * dpr)
  })

  const setZoomClamped = (z: number) => {
    const nz = Math.max(1, Math.min(5, z))
    setZoom(nz)
    setOff((o) => clamp(o, nz))
  }

  const save = () => {
    const c = document.createElement('canvas')
    c.width = OUT
    c.height = OUT
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingQuality = 'high'
    draw(ctx, OUT)
    onDone(c.toDataURL('image/jpeg', 0.86))
  }

  return (
    <Sheet onClose={onCancel} title="Фото">
      {failed ? (
        <div className="py-6 text-center text-sm text-muted">Не получилось открыть картинку. Попробуй другую.</div>
      ) : (
        <>
          <div className="mx-auto mb-4 select-none" style={{ width: VIEW, height: VIEW }}>
            <div
              className="relative h-full w-full touch-none overflow-hidden rounded-3xl bg-card-3"
              onPointerDown={(e) => {
                ;(e.target as Element).setPointerCapture(e.pointerId)
                pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
                if (pointers.current.size === 2) {
                  const [a, b] = [...pointers.current.values()]
                  pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom }
                }
              }}
              onPointerMove={(e) => {
                const prev = pointers.current.get(e.pointerId)
                if (!prev) return
                pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
                if (pointers.current.size === 2 && pinch.current) {
                  const [a, b] = [...pointers.current.values()]
                  setZoomClamped((pinch.current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.dist)
                } else if (pointers.current.size === 1) {
                  setOff((o) => clamp({ x: o.x + e.clientX - prev.x, y: o.y + e.clientY - prev.y }))
                }
              }}
              onPointerUp={(e) => {
                pointers.current.delete(e.pointerId)
                if (pointers.current.size < 2) pinch.current = null
              }}
              onPointerCancel={(e) => {
                pointers.current.delete(e.pointerId)
                pinch.current = null
              }}
              onWheel={(e) => setZoomClamped(zoom * (e.deltaY < 0 ? 1.1 : 0.9))}
            >
              <canvas ref={canvas} style={{ width: VIEW, height: VIEW }} className="pointer-events-none block" />
              {/* всё, что за кругом, — затемнено: так видно, что попадёт в иконку */}
              <div className="pointer-events-none absolute inset-0 rounded-full" style={{ boxShadow: '0 0 0 999px rgb(0 0 0 / .55)', outline: '2px solid rgb(255 255 255 / .8)', outlineOffset: -1 }} />
              {!img && <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">Открываю…</div>}
            </div>
          </div>

          <div className="mb-5 flex items-center gap-3">
            <ZoomOut size={18} className="shrink-0 text-muted" />
            <input type="range" min={1} max={5} step={0.01} value={zoom} onChange={(e) => setZoomClamped(Number(e.target.value))} className="flex-1 accent-[var(--red)]" aria-label="Приближение" />
            <ZoomIn size={18} className="shrink-0 text-muted" />
            <button
              onClick={() => {
                const r = (rot + 90) % 360
                setRot(r)
                setOff((o) => clamp(o, zoom, r))
              }}
              className="ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card-2"
              aria-label="Повернуть"
            >
              <RotateCw size={18} />
            </button>
          </div>

          <div className="flex gap-2">
            <button onClick={onCancel} className="flex-1 rounded-full bg-card-2 py-3 font-medium">
              Отмена
            </button>
            <button disabled={!img} onClick={save} className="flex-1 rounded-full bg-sel py-3 font-semibold text-on-sel disabled:opacity-40">
              Готово
            </button>
          </div>
        </>
      )}
    </Sheet>
  )
}
