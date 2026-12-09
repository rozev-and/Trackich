import { useEffect, useState, type ReactNode } from 'react'
import { ArrowDownToLine, ExternalLink } from 'lucide-react'
import { appUpdate, type Release } from '../lib/updates'
import { Sheet } from './ui'

/** Жирный **текст** внутри строки описания */
function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') && part.endsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part))
}

/** Описание релиза с GitHub (Markdown) — по-простому: заголовки, пункты списка, абзацы */
function Notes({ text, limit }: { text: string; limit?: number }) {
  let lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const cut = limit !== undefined && lines.length > limit
  if (limit !== undefined) lines = lines.slice(0, limit)
  return (
    <div className="flex flex-col gap-1.5 text-sm leading-snug">
      {lines.map((l, i) => {
        const h = l.match(/^#{1,6}\s+(.*)/)
        if (h) return <div key={i} className="label mt-2 text-muted first:mt-0">{h[1]}</div>
        const li = l.match(/^[-*•]\s+(.*)/)
        if (li)
          return (
            <div key={i} className="flex gap-2">
              <span className="text-red">•</span>
              <span className="min-w-0 flex-1">{inline(li[1])}</span>
            </div>
          )
        return <p key={i}>{inline(l)}</p>
      })}
      {cut && <div className="text-muted">…</div>}
    </div>
  )
}

/**
 * Плашка «Вышло обновление» вверху настроек: номер версии, начало «что нового» и кнопка на страницу релиза
 * на GitHub, где лежит APK. Висит, пока не обновишься
 */
export function UpdateBanner() {
  const [rel, setRel] = useState<Release | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let live = true
    void appUpdate().then((r) => live && setRel(r))
    return () => {
      live = false
    }
  }, [])

  if (!rel) return null
  const download = (
    <a href={rel.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-red px-4 py-2.5 text-sm font-medium text-on-red transition-transform active:scale-95">
      <ExternalLink size={15} /> Скачать на GitHub
    </a>
  )
  return (
    <section className="widget rise mb-3 p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red text-on-red">
          <ArrowDownToLine size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold">Вышло обновление {rel.v}</div>
          <div className="mt-0.5 text-xs text-muted">У тебя {__APP_VERSION__}. Новая версия — на GitHub, скачай APK и установи поверх: данные сохранятся.</div>
        </div>
      </div>
      {rel.notes && (
        <div className="mt-3 rounded-2xl bg-card-2 p-3">
          <Notes text={rel.notes} limit={4} />
        </div>
      )}
      <div className="mt-3 flex gap-2">
        {rel.notes && (
          <button onClick={() => setOpen(true)} className="flex-1 rounded-full bg-card-3 px-4 py-2.5 text-sm font-medium transition-transform active:scale-95">
            Что нового
          </button>
        )}
        <div className="flex-1 [&>a]:w-full">{download}</div>
      </div>
      {open && (
        <Sheet title={`Что нового в ${rel.v}`} onClose={() => setOpen(false)} footer={download}>
          <Notes text={rel.notes} />
        </Sheet>
      )}
    </section>
  )
}
