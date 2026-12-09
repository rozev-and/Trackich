import { useState } from 'react'
import { BookOpen, Briefcase, CheckSquare, ChevronLeft } from 'lucide-react'
import { useStore } from '../store'
import { Sheet } from '../components/ui'
import { UnitChips } from '../components/UnitChips'
import { unitOf } from '../lib/units'

export type Kind = 'task' | 'book' | 'work'

const KINDS: { id: Kind; name: string; hint: string; icon: typeof BookOpen }[] = [
  { id: 'task', name: 'Дело', hint: 'Обычное дело: таймер и время', icon: CheckSquare },
  { id: 'book', name: 'Материал', hint: 'Книга, курс, сериал — сколько пройдено и процент', icon: BookOpen },
  { id: 'work', name: 'Работа', hint: 'Ставка в час — сразу видно заработок', icon: Briefcase },
]

const digits = (v: string) => v.replace(/\D/g, '').slice(0, 5)

/** Плюс внизу проекта: сначала выбираем тип (материал, дело, работа), потом поля этого типа */
export function NewTaskSheet({ projectId, kind: initial, onClose }: { projectId: string; kind?: Kind; onClose: () => void }) {
  const { addTask, updateTask, openTask, projects, prefs } = useStore()
  // из вкладки «Материалы» — сразу форма материала, без выбора типа
  const [kind, setKind] = useState<Kind | null>(initial ?? null)
  const [name, setName] = useState('')
  const [pages, setPages] = useState('')
  const [unit, setUnit] = useState('pages') // материал: в чём считать
  const [rate, setRate] = useState('')
  const project = projects.find((p) => p.id === projectId)

  const valid = name.trim().length > 0 && (kind !== 'book' || Number(pages) > 0)

  const create = () => {
    if (!kind || !valid) return
    const id = addTask(projectId, name.trim())
    if (kind === 'book') updateTask(id, { pages: Number(pages), unit })
    if (kind === 'work' && Number(rate) > 0) updateTask(id, { rate: Number(rate) })
    onClose()
    openTask(id)
  }

  // шаг 1 — выбор типа
  if (!kind)
    return (
      <Sheet onClose={onClose} title="Что добавить?">
        <div className="flex flex-col gap-2">
          {KINDS.map(({ id, name: label, hint, icon: Icon }) => (
            <button key={id} onClick={() => setKind(id)} className="flex items-center gap-4 rounded-3xl bg-card-2 p-4 text-left">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-card-3">
                <Icon size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="mt-0.5 block text-sm text-muted">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    )

  // шаг 2 — поля выбранного типа
  const title = KINDS.find((k) => k.id === kind)?.name ?? ''
  return (
    <Sheet
      onClose={onClose}
      title={
        <button className="flex items-center gap-1" onClick={() => setKind(null)}>
          <ChevronLeft size={18} /> {title}
        </button>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          create()
        }}
      >
        <div className="label mb-2 text-muted">{kind === 'book' ? 'Название материала' : kind === 'work' ? 'Название работы' : 'Название дела'}</div>
        <input className="field mb-4" placeholder={kind === 'book' ? 'Например, Анна Каренина или курс Python' : 'Например, Эскиз обложки'} value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={80} />

        {kind === 'book' && (
          <>
            <div className="label mb-2 text-muted">В чём считать</div>
            <UnitChips value={unit} onChange={setUnit} />
            <div className="label mb-2 text-muted">Всего · {unitOf(unit).many}</div>
            <input className="field mb-4 font-dot text-2xl font-bold" inputMode="numeric" placeholder="0" value={pages} onChange={(e) => setPages(digits(e.target.value))} />
          </>
        )}

        {kind === 'work' && (
          <>
            <div className="label mb-2 text-muted">Ставка в час</div>
            <label className="mb-1 flex items-center gap-2">
              <input className="field" inputMode="decimal" placeholder={project?.rate ? String(project.rate) : '0'} value={rate} onChange={(e) => setRate(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))} />
              <span className="label text-muted">{prefs.currency}/ч</span>
            </label>
            <div className="mb-4 text-sm text-muted">Пусто — возьмётся ставка проекта{project?.rate ? ` (${project.rate} ${prefs.currency}/ч)` : ''}</div>
          </>
        )}

        <button type="submit" disabled={!valid} className="w-full rounded-full bg-sel py-3.5 font-semibold text-on-sel disabled:opacity-30">
          Создать
        </button>
      </form>
    </Sheet>
  )
}
